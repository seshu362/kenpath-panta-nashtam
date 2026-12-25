import express from 'express';
import { query, transaction } from './db.js';
import { findProblems, getSubsidy, getPriority, canWork, RETURN_TO, DAYS_LIMIT } from './rules.js';
import { getAiHelp, simpleLetter } from './ai.js';

const router = express.Router();
const MAX_TEXT = 3000;

function cleanText(value) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, MAX_TEXT);
}

function cleanAiUsed(value) {
  return ['same', 'edited'].includes(value) ? value : 'no';
}

function isPhoto(value) {
  return typeof value === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value);
}

function getHistory(id) {
  return query(
    `SELECT history.id, history.action, history.note, history.letter, history.ai_used, history.created_at,
            users.name_te, users.name_en, users.role
     FROM history LEFT JOIN users ON users.id = history.user_id
     WHERE application_id = $1 ORDER BY history.created_at, history.id`,
    [id]
  );
}

// Changes the application and adds the history row together.
// "AND step = ..." stops two officers from finishing the same step twice.
async function saveStep(app, user, changes, historyRow) {
  const names = Object.keys(changes);
  const setText = names.map((name, i) => `${name} = $${i + 3}`).join(', ');
  const values = names.map((name) => changes[name]);

  return transaction(async (run) => {
    const updated = await run(
      `UPDATE applications SET ${setText} WHERE id = $1 AND step = $2 RETURNING id`,
      [app.id, app.step, ...values]
    );
    if (updated.length === 0) return false;

    await run(
      'INSERT INTO history (application_id, user_id, action, note, letter, ai_used) VALUES ($1,$2,$3,$4,$5,$6)',
      [app.id, user.id, historyRow.action, historyRow.note || null, historyRow.letter || null, historyRow.ai_used || 'no']
    );
    return true;
  });
}

function sendResult(res, saved) {
  if (!saved) return res.status(409).json({ error: 'already_changed' });
  res.json({ ok: true });
}

// ---------- Dashboard ----------

router.get('/', async (req, res) => {
  // village assistant sees only their own village
  const village = req.user.role === 'vaa' ? req.user.village_en : null;
  const rows = await query(
    `SELECT id, step, result, sent_back, created_at, closed_at, farmer_te, farmer_en,
            village_te, village_en, crop, area
     FROM applications WHERE $1::text IS NULL OR village_en = $1`,
    [village]
  );

  const applications = rows.map((app) => ({
    ...app,
    priority: getPriority(app),
    my_work: canWork(req.user, app),
  }));
  applications.sort((a, b) => {
    return a.priority.order - b.priority.order || new Date(a.created_at) - new Date(b.created_at);
  });

  res.json({ applications, impact: await getImpact(rows, village) });
});

// Numbers that show if the tool is really helping
async function getImpact(rows, village) {
  const closed = rows.filter((app) => app.closed_at);
  let totalDays = 0;
  let closedOnTime = 0;
  for (const app of closed) {
    const days = (new Date(app.closed_at) - new Date(app.created_at)) / (24 * 60 * 60 * 1000);
    totalDays += days;
    if (days <= DAYS_LIMIT) closedOnTime++;
  }

  const historyRows = await query(
    `SELECT history.application_id, history.action, history.ai_used
     FROM history JOIN applications ON applications.id = history.application_id
     WHERE $1::text IS NULL OR applications.village_en = $1`,
    [village]
  );
  const returnedIds = new Set();
  for (const row of historyRows) {
    if (row.action.startsWith('returned')) returnedIds.add(row.application_id);
  }

  return {
    averageDays: closed.length ? Math.round((totalDays / closed.length) * 10) / 10 : null,
    onTimePercent: closed.length ? Math.round((closedOnTime / closed.length) * 100) : null,
    returnedPercent: rows.length ? Math.round((returnedIds.size / rows.length) * 100) : null,
    aiSame: historyRows.filter((row) => row.ai_used === 'same').length,
    aiEdited: historyRows.filter((row) => row.ai_used === 'edited').length,
  };
}

// ---------- One application ----------

// Finds the application for every URL that has an :id
router.param('id', async (req, res, next, id) => {
  if (!/^\d{1,9}$/.test(id)) return res.status(404).json({ error: 'not_found' });

  const rows = await query('SELECT * FROM applications WHERE id = $1', [id]);
  const app = rows[0];
  const wrongVillage = app && req.user.role === 'vaa' && app.village_en !== req.user.village_en;
  if (!app || wrongVillage) return res.status(404).json({ error: 'not_found' });

  req.application = app;
  next();
});

// Checks that the application is at this step and this user can work on it
function mustBeAt(step) {
  return (req, res, next) => {
    if (req.application.step !== step) return res.status(409).json({ error: 'already_changed' });
    if (!canWork(req.user, req.application)) return res.status(403).json({ error: 'not_allowed' });
    next();
  };
}

router.get('/:id', async (req, res) => {
  const app = req.application;
  res.json({
    application: app,
    problems: findProblems(app),
    subsidy: getSubsidy(app),
    priority: getPriority(app),
    can_work: canWork(req.user, app),
    return_to: RETURN_TO[app.step] || [],
    history: await getHistory(app.id),
  });
});

// Step 1: papers checked, send to field visit
router.post('/:id/documents', mustBeAt('documents'), async (req, res) => {
  const app = req.application;
  const papers = {
    has_land: req.body.has_land === true,
    has_bank: req.body.has_bank === true,
    has_aadhaar: req.body.has_aadhaar === true,
  };
  const note = cleanText(req.body.note);

  if (!papers.has_land || !papers.has_bank || !papers.has_aadhaar) {
    return res.status(400).json({ error: 'papers_missing' });
  }
  // records don't match, so the officer must write what they checked
  if (findProblems({ ...app, ...papers }).length > 0 && !note) {
    return res.status(400).json({ error: 'note_needed' });
  }

  const changes = { ...papers, step: 'visit', sent_back: false };
  sendResult(res, await saveStep(app, req.user, changes, { action: 'documents_ok', note }));
});

// Step 2: field visit finished, send to decision
router.post('/:id/visit', mustBeAt('visit'), async (req, res) => {
  const app = req.application;
  const { damage_percent, damaged_area, photo } = req.body;
  const notes = cleanText(req.body.notes);
  const report = cleanText(req.body.report);

  const percentOk = Number.isFinite(damage_percent) && damage_percent >= 0 && damage_percent <= 100;
  const areaOk = Number.isFinite(damaged_area) && damaged_area >= 0 && damaged_area <= app.area;
  if (!percentOk) return res.status(400).json({ error: 'wrong_percent' });
  if (!areaOk) return res.status(400).json({ error: 'wrong_area' });
  if (!report) return res.status(400).json({ error: 'report_needed' });
  if (photo && !isPhoto(photo)) return res.status(400).json({ error: 'wrong_photo' });

  const changes = {
    damage_percent,
    damaged_area,
    visit_notes: notes,
    visit_report: report,
    photo: photo || null,
    step: 'decision',
    sent_back: false,
  };
  const historyRow = { action: 'visit_done', note: report, ai_used: cleanAiUsed(req.body.ai_used) };
  sendResult(res, await saveStep(app, req.user, changes, historyRow));
});

// Step 3: approve or reject
router.post('/:id/decision', mustBeAt('decision'), async (req, res) => {
  const app = req.application;
  const { decision } = req.body;
  const reason = cleanText(req.body.reason);
  const letter = cleanText(req.body.letter);
  const subsidy = getSubsidy(app);

  if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ error: 'wrong_decision' });

  // The officer can go against the 33% rule, but must write why
  const againstRule = decision === 'approved' && !subsidy.eligible;
  if ((decision === 'rejected' || againstRule) && !reason) {
    return res.status(400).json({ error: 'reason_needed' });
  }
  if (!letter) return res.status(400).json({ error: 'letter_needed' });

  const changes = {
    step: 'done',
    result: decision,
    closed_at: new Date(),
    amount: decision === 'approved' ? subsidy.amount : null,
    sent_back: false,
  };
  const historyRow = { action: decision, note: reason, letter, ai_used: cleanAiUsed(req.body.ai_used) };
  sendResult(res, await saveStep(app, req.user, changes, historyRow));
});

// Return to the farmer or to an earlier step
router.post('/:id/return', async (req, res) => {
  const app = req.application;
  const { to } = req.body;
  const reason = cleanText(req.body.reason);
  const letter = cleanText(req.body.letter);

  if (!canWork(req.user, app)) return res.status(403).json({ error: 'not_allowed' });
  if (!RETURN_TO[app.step]?.includes(to)) return res.status(409).json({ error: 'already_changed' });
  if (!reason) return res.status(400).json({ error: 'reason_needed' });
  if (to === 'farmer' && !letter) return res.status(400).json({ error: 'letter_needed' });

  const historyRow = {
    action: 'returned_' + to,
    note: reason,
    letter: to === 'farmer' ? letter : null,
    ai_used: cleanAiUsed(req.body.ai_used),
  };
  sendResult(res, await saveStep(app, req.user, { step: to, sent_back: true }, historyRow));
});

// The farmer came back with corrected papers, so start again from step 1
router.post('/:id/resubmit', mustBeAt('farmer'), async (req, res) => {
  const changes = { step: 'documents', sent_back: true };
  const historyRow = { action: 'resubmitted', note: cleanText(req.body.note) };
  sendResult(res, await saveStep(req.application, req.user, changes, historyRow));
});

// ---------- AI help ----------

const TASKS_FOR_STEP = {
  documents: ['documents', 'letter'],
  visit: ['visit', 'letter'],
  decision: ['summary', 'letter'],
};

router.post('/:id/ai', async (req, res) => {
  const app = req.application;
  if (!canWork(req.user, app)) return res.status(403).json({ error: 'not_allowed' });
  if (!TASKS_FOR_STEP[app.step]?.includes(req.body.task)) return res.status(400).json({ error: 'wrong_task' });
  if (req.body.photo && !isPhoto(req.body.photo)) return res.status(400).json({ error: 'wrong_photo' });

  const body = { ...req.body, notes: cleanText(req.body.notes), reason: cleanText(req.body.reason) };
  if (body.task === 'visit' && !body.notes) return res.status(400).json({ error: 'notes_needed' });
  if (body.task === 'letter' && !['approved', 'rejected', 'returned'].includes(body.decision)) {
    return res.status(400).json({ error: 'wrong_decision' });
  }

  const answer = await getAiHelp(req.user, app, await getHistory(app.id), body);
  if (answer.error && body.task === 'letter') {
    // AI is not working: give a simple ready-made letter
    return res.json({ text: simpleLetter(app, body), from_ai: false });
  }
  if (answer.error) return res.status(503).json({ error: answer.error });
  res.json({ text: answer.text, from_ai: true });
});

export default router;
