import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeAnalyticsOverview } from '../../apps/api/src/modules/analytics/analytics.router';

describe('computeAnalyticsOverview data integrity', () => {
  it('does not fabricate tokens, durations, latencies, models, or grounding=100 when telemetry is missing', () => {
    const now = new Date('2026-12-07T12:00:00.000Z');
    const result = computeAnalyticsOverview({
      referenceDate: now,
      reviewJobs: [
        {
          id: 'job-1',
          status: 'QUEUED',
          durationSeconds: null,
          tokensUsed: null,
          estimatedCostUsd: null,
          createdAt: now,
          pullRequest: { number: 10, title: 'WIP PR', repository: { fullName: 'org/repo' } },
        },
      ],
      findings: [],
      codebaseMessages: [
        {
          id: 'msg-1',
          tokensUsed: null,
          citationsJson: JSON.stringify([{ filePath: 'src/app.ts', startLine: 1, endLine: 5 }]),
          createdAt: now,
          conversation: { title: 'Auth check', repository: { fullName: 'org/repo' } },
        },
      ],
    });

    assert.equal(result.averageReviewDurationSeconds, null);
    assert.equal(result.averageQnALatencyMs, null);
    assert.equal(result.averageQnARetrievalLatencyMs, null);
    assert.equal(result.averageQnAGenerationLatencyMs, null);
    // Citation presence alone must not default grounding score to 100
    assert.equal(result.averageGroundingScore, null);
    assert.equal(result.totalCitationsCount, 1);

    // Unknown model must not default to gemini-3.5-flash or mock
    assert.deepEqual(result.modelBreakdown, { gemini: 0, openai: 0, mock: 0, unknown: 1 });
    assert.equal(result.unknownExecutionCount, 1);

    const revOp = result.recentOperations.find((o) => o.operationType === 'PULL_REQUEST_REVIEW');
    assert.ok(revOp);
    assert.equal(revOp.tokensUsed, null);
    assert.equal(revOp.durationText, null);
    assert.equal(revOp.costUsd, null);
    assert.equal(revOp.modelUsed, null);

    const qnaOp = result.recentOperations.find((o) => o.operationType === 'CODEBASE_QNA');
    assert.ok(qnaOp);
    assert.equal(qnaOp.tokensUsed, null);
    assert.equal(qnaOp.durationText, null);
    assert.equal(qnaOp.modelUsed, null);
  });

  it('preserves legitimate zero values and averages only valid measurements', () => {
    const now = new Date('2026-12-07T12:00:00.000Z');
    const result = computeAnalyticsOverview({
      referenceDate: now,
      reviewJobs: [
        {
          id: 'job-zero',
          status: 'COMPLETED',
          durationSeconds: 0,
          tokensUsed: 0,
          estimatedCostUsd: 0,
          createdAt: now,
          pullRequest: { number: 11, title: 'Zero PR', repository: { fullName: 'org/repo' } },
        },
      ],
      findings: [],
      codebaseMessages: [
        {
          id: 'msg-zero',
          tokensUsed: 0,
          citationsJson: JSON.stringify({
            citations: [],
            telemetry: {
              evaluation: { groundedScore: 0 },
              latency: { totalMs: 0, retrievalMs: 0, generationMs: 0 },
              fallback: { model: 'mock-local-v1', fallbackTriggered: false },
            },
          }),
          createdAt: now,
          conversation: { title: 'Zero query', repository: { fullName: 'org/repo' } },
        },
        {
          id: 'msg-missing',
          tokensUsed: null,
          citationsJson: null,
          createdAt: now,
          conversation: { title: 'No telemetry', repository: { fullName: 'org/repo' } },
        },
      ],
    });

    assert.equal(result.averageReviewDurationSeconds, 0);
    assert.equal(result.averageQnALatencyMs, 0);
    assert.equal(result.averageQnARetrievalLatencyMs, 0);
    assert.equal(result.averageQnAGenerationLatencyMs, 0);
    assert.equal(result.averageGroundingScore, 0);
    assert.equal(result.modelBreakdown.mock, 1);
    assert.equal(result.modelBreakdown.unknown, 1);
    assert.equal(result.directExecutionCount, 1);
    assert.equal(result.unknownExecutionCount, 1);
  });

  it('uses non-overlapping UTC daily buckets and persisted finding counts', () => {
    const ref = new Date('2026-12-07T18:00:00.000Z');
    const day6 = new Date('2026-12-07T02:00:00.000Z'); // today UTC
    const day5 = new Date('2026-12-06T23:59:59.000Z'); // yesterday UTC

    const result = computeAnalyticsOverview({
      referenceDate: ref,
      reviewJobs: [
        {
          id: 'j1',
          status: 'COMPLETED',
          durationSeconds: 10,
          tokensUsed: 500,
          estimatedCostUsd: 0.0025,
          createdAt: day6,
        },
        {
          id: 'j2',
          status: 'COMPLETED',
          durationSeconds: 20,
          tokensUsed: 700,
          estimatedCostUsd: 0.0035,
          createdAt: day5,
        },
      ],
      findings: [
        { severity: 'CRITICAL', category: 'SECURITY', createdAt: day6 },
        { severity: 'HIGH', category: 'CORRECTNESS', createdAt: day6 },
        { severity: 'LOW', category: 'ARCHITECTURE', createdAt: day6 },
      ],
      codebaseMessages: [],
    });

    assert.equal(result.reviewsTrend.length, 7);
    const todayBucket = result.reviewsTrend[6];
    const yesterdayBucket = result.reviewsTrend[5];

    assert.equal(todayBucket.isoDate, '2026-12-07');
    assert.equal(todayBucket.reviewsCount, 1);
    assert.equal(todayBucket.findingsCount, 3); // actual persisted findings, not reviewCount * 2

    assert.equal(yesterdayBucket.isoDate, '2026-12-06');
    assert.equal(yesterdayBucket.reviewsCount, 1);
    assert.equal(yesterdayBucket.findingsCount, 0);
  });
});
