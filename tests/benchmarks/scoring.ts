import { isAddedLineRange, parseGitDiff } from '@reviewflow/github-client';
import type { ReviewFinding } from '@reviewflow/shared';

export interface BenchmarkCase {
  id: string;
  title: string;
  expectedCategory: string;
  expectedSeverity: string;
  targetFile: string;
  expectedLineRange: [number, number];
  isDefective: boolean;
  diff: string;
}

type Finding = Pick<ReviewFinding, 'filePath' | 'startLine' | 'endLine' | 'category' | 'severity'>;

export function scoreCase(label: BenchmarkCase, findings: Finding[]) {
  const files = parseGitDiff(label.diff);
  const [first, last] = label.expectedLineRange;
  const locations = findings.map(finding => isAddedLineRange(files, finding));

  // Each defective fixture labels one issue. An extra prediction cannot earn another hit.
  const match = label.isDefective ? findings.find((f, i) =>
    locations[i] && f.filePath === label.targetFile && f.category === label.expectedCategory &&
    f.startLine >= first && f.endLine <= last
  ) : undefined;

  return {
    id: label.id,
    hit: Boolean(match),
    missed: label.isDefective && !match,
    correctSeverity: match !== undefined && match.severity === label.expectedSeverity,
    falseAlarm: !label.isDefective && findings.length > 0,
    clean: !label.isDefective && findings.length === 0,
    unmatched: findings.length - Number(Boolean(match)),
    validLocations: locations.filter(Boolean).length,
    findings: findings.length,
  };
}

export function summarize(scores: ReturnType<typeof scoreCase>[]) {
  const truePositives = scores.filter(s => s.hit).length;
  const falseNegatives = scores.filter(s => s.missed).length;
  const trueNegatives = scores.filter(s => s.clean).length;
  const falseAlarms = scores.filter(s => s.falseAlarm).length;
  const falsePositives = scores.reduce((total, s) => total + s.unmatched, 0);
  const predictions = truePositives + falsePositives;
  const validLocations = scores.reduce((total, s) => total + s.validLocations, 0);
  const ratio = (n: number, d: number) => d ? Number((n / d).toFixed(4)) : 0;
  return {
    counts: { truePositives, falsePositives, falseNegatives, trueNegatives, falseAlarms, predictions, validLocations },
    precision: ratio(truePositives, predictions),
    recall: ratio(truePositives, truePositives + falseNegatives),
    falsePositiveRate: ratio(falseAlarms, falseAlarms + trueNegatives),
    severityAccuracy: ratio(scores.filter(s => s.correctSeverity).length, truePositives),
    evidenceLocationAccuracy: ratio(validLocations, predictions),
    invalidLocationRate: ratio(predictions - validLocations, predictions),
  };
}
