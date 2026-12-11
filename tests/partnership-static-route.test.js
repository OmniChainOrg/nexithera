const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('partnership page keeps one application directory and one collaboration CTA section', () => {
  const html = fs.readFileSync(path.join(root, 'partnering', 'index.html'), 'utf8');
  assert.match(html, /An Ecosystem Built to Grow Together/);
  assert.match(html, /One Ecosystem\. Shared Opportunities\./);
  assert.match(html, /Great Science Begins with a Conversation\./);
  assert.match(html, /href="\/partnering\/inquiry\?objective=technology-integration"/);
  assert.match(html, /href="\/partnering\/inquiry\?objective=scientific-collaboration"/);
  assert.match(html, /href="\/partnering\/inquiry\?objective=strategic-partnership"/);
  assert.doesNotMatch(html, /action="mailto:/);
  assert.doesNotMatch(html, /id="partnership-form"/);
});

test('all five TherapeuticOS applications have preselected inquiry forms', () => {
  const pages = [
    ['forge', 'Forge™'],
    ['forge-plus', 'Forge Plus™'],
    ['nanoforge', 'NanoForge™'],
    ['chronothera', 'ChronoThera™'],
    ['neuroforge', 'NeuroForge™'],
  ];
  for (const [slug, application] of pages) {
    const html = fs.readFileSync(path.join(root, 'portal', slug, 'index.html'), 'utf8');
    assert.match(html, /data-form-kind="application"/);
    assert.match(html, new RegExp(`name="application" value="${application.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    assert.match(html, /action="\/api\/partnership-inquiries"/);
  }
});

test('partnership form requires a persisted inquiry id before showing success', () => {
  const script = fs.readFileSync(path.join(root, 'partnership-forms.js'), 'utf8');
  assert.match(script, /result\.accepted !== true/);
  assert.match(script, /!result\.inquiryId/);
});
