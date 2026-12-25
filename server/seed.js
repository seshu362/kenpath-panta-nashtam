import { pathToFileURL } from 'url';
import { query, transaction, createTables, closeDb } from './db.js';
import { hashPassword } from './auth.js';
import { getSubsidy } from './rules.js';

// All names and numbers here are made up.
const RAMAPURAM = { village_te: 'రామాపురం', village_en: 'Ramapuram' };
const SITAPURAM = { village_te: 'సీతాపురం', village_en: 'Sitapuram' };
const ALL_PAPERS = { has_land: true, has_bank: true, has_aadhaar: true };

const applications = [
  {
    ...RAMAPURAM, daysAgo: 17, step: 'documents',
    farmer_te: 'కొండా లక్ష్మి', farmer_en: 'Konda Lakshmi', ecrop_name: 'Konda Laxmi', bank_name: 'Konda Lakshmi',
    survey_no: '112/2', crop: 'paddy', area: 2.5, ecrop_crop: 'paddy', ecrop_area: 2.5,
    has_land: true, has_bank: true,
  },
  {
    ...RAMAPURAM, daysAgo: 13, step: 'documents', is_tenant: true,
    farmer_te: 'షేక్ బాషా', farmer_en: 'Shaik Basha', ecrop_name: 'Shaik Basha', bank_name: 'Shaik Basha',
    survey_no: '87/1', crop: 'paddy', area: 3, ecrop_crop: 'paddy', ecrop_area: 2,
    has_bank: true, has_aadhaar: true,
  },
  {
    ...RAMAPURAM, daysAgo: 2, step: 'documents',
    farmer_te: 'యర్రా వెంకటేష్', farmer_en: 'Yerra Venkatesh', ecrop_name: 'Yerra Venkatesh', bank_name: 'Yerra Venkatesh',
    survey_no: '45/3', crop: 'cotton', area: 4, ecrop_crop: 'cotton', ecrop_area: 4,
    ...ALL_PAPERS,
  },
  {
    ...RAMAPURAM, daysAgo: 6, step: 'visit',
    farmer_te: 'మేడా సుజాత', farmer_en: 'Meda Sujatha', ecrop_name: 'Meda Sujatha', bank_name: 'Meda Sujatha',
    survey_no: '23/1', crop: 'maize', area: 1.5, ecrop_crop: 'maize', ecrop_area: 1.5,
    ...ALL_PAPERS,
  },
  {
    ...RAMAPURAM, daysAgo: 9, step: 'visit', sent_back: true,
    farmer_te: 'బొల్లా రమేష్', farmer_en: 'Bolla Ramesh', ecrop_name: 'Bolla Ramesh', bank_name: 'Bolla Ramesh',
    survey_no: '61/4', crop: 'chilli', area: 2, ecrop_crop: 'chilli', ecrop_area: 2,
    ...ALL_PAPERS, damage_percent: 60, damaged_area: 2,
    visit_notes: 'మిరప తోట. నీళ్ళు నిలిచాయి. సగం మొక్కలు బాగున్నాయి.',
    visit_report: 'మిరప తోటలో నీళ్ళు నిలిచి మొక్కలు దెబ్బతిన్నాయి.',
    returnNote: 'నష్టం 60% అని రాశారు, కానీ నోట్స్‌లో సగం మొక్కలు బాగున్నాయని ఉంది. మళ్ళీ చూడండి.',
  },
  {
    ...SITAPURAM, daysAgo: 11, step: 'decision',
    farmer_te: 'గుంటూరు శ్రీనివాస్', farmer_en: 'Guntur Srinivas', ecrop_name: 'Guntur Srinivas', bank_name: 'Guntur Srinivas',
    survey_no: '140/2', crop: 'paddy', area: 3, ecrop_crop: 'paddy', ecrop_area: 3,
    ...ALL_PAPERS, damage_percent: 70, damaged_area: 2.5,
    visit_notes: 'వరి పడిపోయింది. 2.5 ఎకరాల్లో నీళ్ళు. గింజ మొలకెత్తింది.',
    visit_report: 'వరి పంట 2.5 ఎకరాల్లో పడిపోయి నీట మునిగింది. గింజలు మొలకెత్తాయి. నష్టం సుమారు 70%.',
  },
  {
    ...RAMAPURAM, daysAgo: 12, step: 'decision', is_tenant: true,
    farmer_te: 'పసుపులేటి అనిత', farmer_en: 'Pasupuleti Anitha', ecrop_name: 'Pasupuleti Anitha', bank_name: 'Pasupuleti Anitha',
    survey_no: '98/5', crop: 'groundnut', area: 2, ecrop_crop: 'groundnut', ecrop_area: 2,
    ...ALL_PAPERS, damage_percent: 25, damaged_area: 1,
    visit_notes: 'వేరుశనగ. ఒక పక్క మాత్రమే నీళ్ళు. ఎక్కువ పంట బాగుంది.',
    visit_report: 'వేరుశనగ పంటలో ఒక వైపు ఒక ఎకరంలో నీళ్ళు నిలిచాయి. నష్టం సుమారు 25%.',
  },
  {
    ...SITAPURAM, daysAgo: 8, step: 'farmer',
    farmer_te: 'దాసరి మరియమ్మ', farmer_en: 'Dasari Mariyamma', ecrop_name: 'Dasari Mariyamma', bank_name: 'Dasari Yesu',
    survey_no: '33/2', crop: 'paddy', area: 1, ecrop_crop: 'paddy', ecrop_area: 1,
    has_land: true, has_bank: true, has_aadhaar: true,
    returnNote: 'బ్యాంకు ఖాతా భర్త పేరు మీద ఉంది. మీ పేరు మీద ఉన్న ఖాతా వివరాలు తెండి.',
  },
  {
    ...RAMAPURAM, daysAgo: 20, closedDaysAgo: 9, step: 'done', result: 'approved',
    farmer_te: 'తోట నాగేశ్వరరావు', farmer_en: 'Thota Nageswara Rao', ecrop_name: 'Thota Nageswara Rao', bank_name: 'Thota Nageswara Rao',
    survey_no: '17/1', crop: 'paddy', area: 2, ecrop_crop: 'paddy', ecrop_area: 2,
    ...ALL_PAPERS, damage_percent: 80, damaged_area: 2,
    visit_notes: 'వరి మొత్తం మునిగింది.', visit_report: 'వరి పంట 2 ఎకరాల్లో పూర్తిగా నీట మునిగింది. నష్టం సుమారు 80%.',
    decisionNote: 'పత్రాలు, పొలం పరిశీలన సరిగ్గా ఉన్నాయి.',
  },
  {
    ...SITAPURAM, daysAgo: 18, closedDaysAgo: 5, step: 'done', result: 'rejected',
    farmer_te: 'కోటా ప్రసాద్', farmer_en: 'Kota Prasad', ecrop_name: 'Kota Prasad', bank_name: 'Kota Prasad',
    survey_no: '72/3', crop: 'cotton', area: 3, ecrop_crop: 'cotton', ecrop_area: 3,
    ...ALL_PAPERS, damage_percent: 15, damaged_area: 0.5,
    visit_notes: 'పత్తి. కొంచెం నష్టం.', visit_report: 'పత్తి పంటలో అర ఎకరంలో స్వల్ప నష్టం. సుమారు 15%.',
    decisionNote: 'నష్టం 33% కంటే తక్కువగా ఉంది.',
  },
];

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

// Makes the past history that matches the current step of a sample application
function makeHistory(app) {
  const rows = [{ action: 'created', by: null }];
  const documentsDone = app.step === 'visit' || app.step === 'decision' || app.step === 'done';
  if (documentsDone) rows.push({ action: 'documents_ok', by: 'vaa' });
  if (app.damage_percent !== undefined) rows.push({ action: 'visit_done', by: 'vaa', note: app.visit_report });
  if (app.step === 'farmer') rows.push({ action: 'returned_farmer', by: 'mao', note: app.returnNote });
  if (app.step === 'visit' && app.sent_back) rows.push({ action: 'returned_visit', by: 'mao', note: app.returnNote });
  if (app.result) rows.push({ action: app.result, by: 'mao', note: app.decisionNote });
  return rows;
}

export async function addSampleData() {
  const password = process.env.DEMO_PASSWORD;
  if (!password) throw new Error('Please set DEMO_PASSWORD in the .env file');

  await transaction(async (run) => {
    await run('DELETE FROM ai_logs');
    await run('DELETE FROM history');
    await run('DELETE FROM applications');
    await run('DELETE FROM users');

    const users = await run(
      `INSERT INTO users (username, password_hash, name_te, name_en, role, village_en) VALUES
       ('vaa', $1, 'రవి కుమార్', 'Ravi Kumar', 'vaa', 'Ramapuram'),
       ('mao', $2, 'పద్మ', 'Padma', 'mao', NULL)
       RETURNING id, username`,
      [hashPassword(password), hashPassword(password)]
    );
    const userIds = {};
    for (const user of users) userIds[user.username] = user.id;

    for (const app of applications) {
      const createdAt = daysAgo(app.daysAgo);
      const closedAt = app.result ? daysAgo(app.closedDaysAgo) : null;
      const amount = app.result === 'approved' ? getSubsidy(app).amount : null;

      const saved = await run(
        `INSERT INTO applications (
           step, result, sent_back, created_at, closed_at,
           farmer_te, farmer_en, phone, village_te, village_en, survey_no, crop, area, is_tenant,
           ecrop_name, ecrop_crop, ecrop_area, bank_name,
           has_land, has_bank, has_aadhaar,
           damage_percent, damaged_area, visit_notes, visit_report, amount)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26)
         RETURNING id`,
        [
          app.step, app.result || null, app.sent_back || false, createdAt, closedAt,
          app.farmer_te, app.farmer_en, '00000 00000', app.village_te, app.village_en, app.survey_no,
          app.crop, app.area, app.is_tenant || false,
          app.ecrop_name, app.ecrop_crop, app.ecrop_area, app.bank_name,
          app.has_land || false, app.has_bank || false, app.has_aadhaar || false,
          app.damage_percent ?? null, app.damaged_area ?? null, app.visit_notes || null, app.visit_report || null, amount,
        ]
      );

      const rows = makeHistory(app);
      const lastDay = app.result ? app.closedDaysAgo : 1;
      for (let i = 0; i < rows.length; i++) {
        // spread the history rows between the first day and the last day
        const gap = rows.length > 1 ? (app.daysAgo - lastDay) / (rows.length - 1) : 0;
        await run(
          'INSERT INTO history (application_id, user_id, action, note, created_at) VALUES ($1,$2,$3,$4,$5)',
          [saved[0].id, userIds[rows[i].by] || null, rows[i].action, rows[i].note || null, daysAgo(app.daysAgo - gap * i)]
        );
      }
    }
  });
}

export async function addSampleDataIfEmpty() {
  const rows = await query('SELECT COUNT(*)::int AS total FROM users');
  if (rows[0].total === 0) {
    await addSampleData();
    console.log('Sample data added');
  }
}

// "npm run seed" runs this file directly and resets everything
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // two programs must not open the local data folder at the same time
  const port = process.env.PORT || 3000;
  const running = await fetch(`http://localhost:${port}/api/me`).then(() => true).catch(() => false);
  if (running && !process.env.DATABASE_URL) {
    console.log('Please stop the server first (Ctrl + C), then run this again.');
    process.exit(1);
  }

  await createTables();
  await addSampleData();
  await closeDb();
  console.log('Old data deleted and sample data added again');
}
