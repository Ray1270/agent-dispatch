import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { buildWorkerPrompt, shouldApplyTuning } from '../src/prompt.mjs';

const config = JSON.parse(
  fs.readFileSync(new URL('../config/routing.json', import.meta.url), 'utf8')
);
const codexTuning = config.promptTuning.codex;

test('shouldApplyTuning applies codex anti-defensive rules only in writable modes when enabled', () => {
  assert.equal(shouldApplyTuning(codexTuning, 'inplace'), true);
  assert.equal(shouldApplyTuning(codexTuning, 'worktree'), true);
  assert.equal(shouldApplyTuning(codexTuning, 'readonly'), false);
  assert.equal(shouldApplyTuning({ ...codexTuning, enabled: false }, 'inplace'), false);
  assert.equal(shouldApplyTuning(null, 'inplace'), false);
});

test('buildWorkerPrompt injects tuning rules in inplace/worktree and omits them in readonly', () => {
  const inplacePrompt = buildWorkerPrompt({
    task: 'Refactor parser',
    mode: 'inplace',
    isGit: true,
    cwd: '/repo',
    tuning: codexTuning,
  });
  assert.ok(inplacePrompt.includes('## Implementation Discipline (Anti-Defensive Coding)'));
  assert.ok(inplacePrompt.includes('Fail fast — never swallow errors'));

  const readonlyPrompt = buildWorkerPrompt({
    task: 'Inspect parser',
    mode: 'readonly',
    isGit: true,
    cwd: '/repo',
    tuning: codexTuning,
  });
  assert.equal(readonlyPrompt.includes('Implementation Discipline (Anti-Defensive Coding)'), false);
});
