const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const inquiryFile = process.env.PARTNERSHIP_INQUIRY_FILE || path.join(__dirname, '..', 'data', 'partnership-inquiries.jsonl');
const rateLimit = new Map();
const PARTNERSHIP_OBJECTIVES = new Set([
  'technology-integration',
  'scientific-collaboration',
  'strategic-partnership',
]);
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
  const windowMs = 60 * 60 * 1000;
  const current = (rateLimit.get(key) || []).filter((timestamp) => now - timestamp < windowMs);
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
  if (!APPLICATIONS.has(application) || !APPLICATION_REQUESTS.has(requestType)) {
    return { error: 'Select a valid application and request type.' };
  }
  return { value: { ...common, application, requestType, website: clean(payload.organizationWebsite, 300), details: payload.details || {} } };
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}

function formatEmail(inquiry) {
  const category = inquiry.kind === 'application' ? `${inquiry.application} · ${inquiry.requestType}` : inquiry.objective;
  const detailLines = Object.entries(inquiry.details || {})
    .filter(([, value]) => value)
    .map(([key, value]) => `<p><strong>${escapeHtml(key)}:</strong> ${escapeHtml(value)}</p>`)
    .join('');
  return {
    subject: `[NexiThera] ${category} inquiry from ${inquiry.organization}`,
    html: `<h2>${escapeHtml(category)}</h2><p><strong>From:</strong> ${escapeHtml(inquiry.firstName)} ${escapeHtml(inquiry.lastName)} (${escapeHtml(inquiry.email)})</p><p><strong>Organisation:</strong> ${escapeHtml(inquiry.organization)}</p><p><strong>Role:</strong> ${escapeHtml(inquiry.role || 'Not provided')}</p><p><strong>Website:</strong> ${escapeHtml(inquiry.website || 'Not provided')}</p>${detailLines}<p><strong>Message</strong></p><p>${escapeHtml(inquiry.message).replace(/\n/g, '<br />')}</p>`,
  };
}

async function deliver(inquiry) {
  const email = formatEmail(inquiry);
  const webhook = process.env.PARTNERSHIP_INQUIRY_WEBHOOK_URL;
  if (webhook) {
    const response = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(process.env.PARTNERSHIP_INQUIRY_WEBHOOK_SECRET ? { Authorization: `Bearer ${process.env.PARTNERSHIP_INQUIRY_WEBHOOK_SECRET}` } : {}) },
      body: JSON.stringify({ to: 'partnering@nexithera.com', inquiry, email }),
    });
    if (!response.ok) throw new Error(`Inquiry webhook returned ${response.status}`);
    return 'sent';
  }
  if (process.env.RESEND_API_KEY) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.PARTNERSHIP_FROM_EMAIL || 'NexiThera Website <website@nexithera.com>', to: ['partnering@nexithera.com'], reply_to: inquiry.email, subject: email.subject, html: email.html }),
    });
    if (!response.ok) throw new Error(`Email provider returned ${response.status}`);
    return 'sent';
  }
  return 'queued';
}

async function queueInquiry(inquiry) {
  await fs.promises.mkdir(path.dirname(inquiryFile), { recursive: true });
  await fs.promises.appendFile(inquiryFile, `${JSON.stringify(inquiry)}\n`, { encoding: 'utf8', mode: 0o600 });
  try { await fs.promises.chmod(inquiryFile, 0o600); } catch { /* best effort on non-POSIX filesystems */ }
}

async function handlePartnershipInquiry(req, res, payload) {
  if (!allowedByRateLimit(clientKey(req))) return sendJson(res, 429, { error: 'Too many inquiries. Please try again later.' });
  const result = validate(payload);
  if (result.error) return sendJson(res, 400, { error: result.error });
  const inquiry = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...result.value };
  await queueInquiry(inquiry);
  let delivery = 'queued';
  try { delivery = await deliver(inquiry); } catch (error) { console.error('Partnership inquiry delivery failed:', error.message); }
  return sendJson(res, 202, { accepted: true, inquiryId: inquiry.id, delivery, message: 'Your inquiry has been received. NexiThera will be in touch.' });
}

module.exports = { handlePartnershipInquiry };
