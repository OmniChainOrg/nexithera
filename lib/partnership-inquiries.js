const { savePartnershipInquiry } = require('./partnership-db');

const rateLimit = new Map();
const PARTNERSHIP_OBJECTIVES = new Set(['technology-integration', 'scientific-collaboration', 'strategic-partnership']);
const APPLICATIONS = new Set(['Forge™', 'Forge Plus™', 'NanoForge™', 'ChronoThera™', 'NeuroForge™']);
const APPLICATION_REQUESTS = new Set(['application-access', 'technical-evaluation', 'implementation', 'technical-inquiry']);

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function clean(value, maxLength = 2000) {
  return String(value || '').trim().slice(0, maxLength);
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function clientKey(req) {
  return String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
}

function allowedByRateLimit(key) {
  const now = Date.now();
  const current = (rateLimit.get(key) || []).filter((timestamp) => now - timestamp < 60 * 60 * 1000);
  if (current.length >= 5) return false;
  current.push(now);
  rateLimit.set(key, current);
  return true;
}

function validate(payload) {
  if (!payload || payload.website) return { error: 'Unable to process this inquiry.' };
  const kind = payload.kind === 'application' ? 'application' : payload.kind === 'partnership' ? 'partnership' : '';
  const firstName = clean(payload.firstName, 100);
  const lastName = clean(payload.lastName, 100);
  const organization = clean(payload.organization, 200);
  const email = clean(payload.email, 254).toLowerCase();
  const role = clean(payload.role, 160);
  const message = clean(payload.message, 5000);
  if (!kind || !firstName || !lastName || !organization || !validEmail(email) || !message || payload.consent !== true) {
    return { error: 'Please complete all required fields and accept the privacy notice.' };
  }

  const common = { kind, firstName, lastName, organization, email, role, message };
  if (kind === 'partnership') {
    const objective = clean(payload.objective, 80);
    if (!PARTNERSHIP_OBJECTIVES.has(objective)) return { error: 'Select a valid partnership objective.' };
    return { value: { ...common, objective, website: clean(payload.organizationWebsite, 300), details: payload.details || {} } };
  }

  const application = clean(payload.application, 80);
  const requestType = clean(payload.requestType, 80);
  if (!APPLICATIONS.has(application) || !APPLICATION_REQUESTS.has(requestType)) return { error: 'Select a valid application and request type.' };
  return { value: { ...common, application, requestType, website: clean(payload.organizationWebsite, 300), details: payload.details || {} } };
}

async function handlePartnershipInquiry(req, res, payload) {
  if (!allowedByRateLimit(clientKey(req))) return sendJson(res, 429, { error: 'Too many inquiries. Please try again later.' });
  const result = validate(payload);
  if (result.error) return sendJson(res, 400, { error: result.error });

  let record;
  try {
    record = await savePartnershipInquiry(result.value, payload, {
      source: 'public-partnership-form',
      userAgent: clean(req.headers['user-agent'], 500),
      remoteAddress: clean(req.socket.remoteAddress, 100),
    });
  } catch (error) {
    console.error('Partnership inquiry database write failed:', error.message);
    return sendJson(res, 503, { error: 'The inquiry service is temporarily unavailable. Please try again shortly.' });
  }

  return sendJson(res, 202, {
    accepted: true,
    inquiryId: record.id,
    delivery: 'database',
    message: 'Your inquiry has been received. NexiThera will be in touch.',
  });
}

module.exports = { handlePartnershipInquiry };
