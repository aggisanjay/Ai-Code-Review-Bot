import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreCase, summarize, type BenchmarkCase } from '../benchmarks/scoring';

const label: BenchmarkCase = {
  id: 'one', title: 'single change', targetFile: 'a.ts', expectedCategory: 'CORRECTNESS',
  expectedSeverity: 'HIGH', expectedLineRange: [11, 12], isDefective: true,
  diff: 'diff --git a/a.ts b/a.ts\n@@ -10,1 +10,4 @@\n kept\n+one\n+two\n+three',
};
const finding = {
  filePath: 'a.ts', startLine: 11, endLine: 11, category: 'CORRECTNESS', severity: 'HIGH',
} as const;

test('critical severity cannot substitute for the labeled category or exact severity', () => {
  const critical = { ...finding, severity: 'CRITICAL' } as const;
  assert.equal(scoreCase(label, [{ ...critical, category: 'PERFORMANCE' }]).hit, false);
  const score = scoreCase(label, [critical]);
  assert.equal(score.hit, true);
  assert.equal(score.correctSeverity, false);
});

test('evidence must start on an added line and stay inside the label and hunk', () => {
  for (const [startLine, endLine] of [[10, 10], [12, 11], [11, 13], [13, 13], [11, 999], [11.5, 12]]) {
    assert.equal(scoreCase(label, [{ ...finding, startLine, endLine }]).missed, true);
  }
  assert.equal(scoreCase(label, [{ ...finding, filePath: 'b.ts' }]).validLocations, 0);
  assert.equal(scoreCase(label, [{ ...finding, endLine: 12 }]).hit, true);
});

test('duplicate predictions reduce precision, while false alarms count once per clean case', () => {
  const benign = { ...label, isDefective: false };
  const scores = summarize([
    scoreCase(label, [finding, finding]), scoreCase(label, []),
    scoreCase(benign, [finding, finding]), scoreCase(benign, []),
  ]);
  assert.equal(scores.precision, 0.25);
  assert.equal(scores.recall, 0.5);
  assert.equal(scores.falsePositiveRate, 0.5);
  assert.equal(scores.severityAccuracy, 1);
});

test('no predictions cannot produce perfect severity or location scores', () => {
  const scores = summarize([scoreCase(label, [])]);
  assert.equal(scores.evidenceLocationAccuracy, 0);
  assert.equal(scores.severityAccuracy, 0);
  assert.equal(scores.invalidLocationRate, 0);
});
