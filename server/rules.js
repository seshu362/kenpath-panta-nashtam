// All the fixed rules are in this file. AI is not used here.

export const MIN_DAMAGE = 33; // percent
export const MAX_ACRES = 5;
export const DAYS_LIMIT = 15; // days to finish one application

// Rupees for one acre. SAMPLE VALUES: change them to match the current government order.
export const RATES = {
  paddy: 10000,
  cotton: 10000,
  maize: 10000,
  chilli: 14000,
  groundnut: 7000,
};

const ONE_DAY = 24 * 60 * 60 * 1000;

function sameText(a, b) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

// Compares the form with the e-Crop and bank records
export function findProblems(app) {
  const problems = [];
  if (!app.has_land) problems.push('no_land');
  if (!app.has_bank) problems.push('no_bank');
  if (!app.has_aadhaar) problems.push('no_aadhaar');
  if (!sameText(app.farmer_en, app.ecrop_name)) problems.push('ecrop_name');
  if (!sameText(app.farmer_en, app.bank_name)) problems.push('bank_name');
  if (app.crop !== app.ecrop_crop) problems.push('crop');
  if (app.area > app.ecrop_area) problems.push('area');
  return problems;
}

export function getSubsidy(app) {
  if (app.damage_percent === null || app.damaged_area === null) return null;

  const eligible = app.damage_percent >= MIN_DAMAGE;
  const acres = Math.min(app.damaged_area, app.ecrop_area, MAX_ACRES);
  const rate = RATES[app.ecrop_crop] || 0;
  return {
    eligible,
    acres,
    rate,
    amount: Math.round(acres * rate),
    minDamage: MIN_DAMAGE,
    maxAcres: MAX_ACRES,
  };
}

export function getDaysLeft(app, now = new Date()) {
  const daysUsed = Math.floor((now - new Date(app.created_at)) / ONE_DAY);
  return DAYS_LIMIT - daysUsed;
}

// Smaller number = should be done first
export function getPriority(app, now = new Date()) {
  const daysLeft = getDaysLeft(app, now);
  if (app.step === 'done') return { order: 5, reason: 'done', daysLeft };
  if (app.step === 'farmer') return { order: 4, reason: 'farmer', daysLeft };
  if (daysLeft < 0) return { order: 0, reason: 'late', daysLeft };
  if (daysLeft <= 3) return { order: 1, reason: 'soon', daysLeft };
  if (app.sent_back) return { order: 2, reason: 'sent_back', daysLeft };
  return { order: 3, reason: 'normal', daysLeft };
}

// From each step, where can the application be returned?
export const RETURN_TO = {
  documents: ['farmer'],
  visit: ['farmer', 'documents'],
  decision: ['farmer', 'documents', 'visit'],
};

// The village assistant does step 1 and 2. The mandal officer can do every step.
export function canWork(user, app) {
  if (user.role === 'mao') return app.step !== 'done';
  return ['documents', 'visit', 'farmer'].includes(app.step);
}
