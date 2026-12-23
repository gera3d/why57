const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repositoryRoot = path.resolve(__dirname, '..');
const cookbook = fs.readFileSync(path.join(repositoryRoot, 'ai-execution-cookbook.html'), 'utf8');
const voiceBreakdown = fs.readFileSync(path.join(repositoryRoot, 'put-your-actual-voice-back-into-ai-draft.html'), 'utf8');


test('CookBook offers one honest, ready-to-use skill', () => {
  const ready = cookbook.match(/<small>Ready now<\/small><\/button>/g) || [];
  assert.equal(ready.length, 1, 'only Voice Kit may be marked ready');
  assert.match(cookbook, /<b>Voice Kit<\/b><small>Ready now<\/small>/);
  assert.match(cookbook, /Proof Library/);
  assert.match(cookbook, /Secure Setup/);
  assert.match(cookbook, /https:\/\/github\.com\/gera3d\/ai-executive-cookbook/);
});

test('the prompt on the Voice Kit page never points at an old copy of the skill', () => {
  assert.doesNotMatch(voiceBreakdown, /raw\.githubusercontent\.com\/gera3d\/why57\/main\/skills\/voice-kit\/SKILL\.md/);
  assert.match(voiceBreakdown, /Copy the prompt/);
});

test('Voice Kit keeps its page anchors and locally loaded signup dependencies intact', () => {
  const ids = new Set([...voiceBreakdown.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  for (const target of [...voiceBreakdown.matchAll(/\bhref="#([^"]+)"/g)].map((match) => match[1])) {
    assert.equal(ids.has(target), true, `Missing Voice Kit anchor target: #${target}`);
  }
  for (const localFile of ['ai-execution-cookbook.html', 'privacy.html', 'site/signup-form.js']) {
    assert.equal(fs.existsSync(path.join(repositoryRoot, localFile)), true, `Missing Voice Kit dependency: ${localFile}`);
  }
});
