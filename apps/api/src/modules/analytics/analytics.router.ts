import { Router, Response } from 'express';
import { prisma } from '@reviewflow/database';
import { authenticateToken, AuthenticatedRequest } from '../../common/auth.middleware';

export const analyticsRouter = Router();
analyticsRouter.use(authenticateToken);

const COST_PRICING_ASSUMPTIONS =
  'Estimated API costs: PR reviews use persisted job.estimatedCostUsd (blended $0.005/1K tokens); Codebase Q&A uses recorded telemetry.cost.estimatedCostUsd or $0.00015/1K tokens when token count is recorded.';

const TIME_SAVED_CALCULATION =
  'Estimated: (completedReviews * 25 min + criticalFindingsDetected * 45 min) / 60';

/**
 * Pure analytics computation helper exported for unit/regression testing.
 */
export function computeAnalyticsOverview(params: {
  reviewJobs: Array<{
    id: string;
    status: string;
    durationSeconds: number | null;
    tokensUsed: number | null;
    estimatedCostUsd: number | null;
    createdAt: Date;
    pullRequest?: {
      number?: number;
      title?: string;
      repository?: { fullName?: string };
    } | null;
  }>;
  findings: Array<{
    severity: string;
    category: string;
    createdAt: Date;
  }>;
  codebaseMessages: Array<{
    id: string;
    tokensUsed: number | null;
    citationsJson: string | null;
    createdAt: Date;
    conversation?: {
      title?: string | null;
      repository?: { fullName?: string } | null;
    } | null;
  }>;
  usageRecord?: {
    periodYear: number;
    periodMonth: number;
    reviewCount: number;
    tokenCount: number;
    estimatedCostUsd: number;
  } | null;
  referenceDate?: Date;
}) {
  const { reviewJobs, findings, codebaseMessages, usageRecord, referenceDate = new Date() } = params;

  // 1. Review Metrics
  const totalReviews = reviewJobs.length;
  const completedJobs = reviewJobs.filter((j) => j.status === 'COMPLETED');

  const jobsWithDuration = completedJobs.filter(
    (j): j is typeof j & { durationSeconds: number } => typeof j.durationSeconds === 'number'
  );
  const totalDuration = jobsWithDuration.reduce((acc, j) => acc + j.durationSeconds, 0);
  const averageReviewDurationSeconds =
    jobsWithDuration.length > 0 ? parseFloat((totalDuration / jobsWithDuration.length).toFixed(1)) : null;

  const jobsWithTokens = reviewJobs.filter(
    (j): j is typeof j & { tokensUsed: number } => typeof j.tokensUsed === 'number'
  );
  const reviewsTokensUsed = jobsWithTokens.reduce((acc, j) => acc + j.tokensUsed, 0);

  const jobsWithCost = reviewJobs.filter(
    (j): j is typeof j & { estimatedCostUsd: number } => typeof j.estimatedCostUsd === 'number'
  );
  const reviewsCostUsd = parseFloat(
    jobsWithCost.reduce((acc, j) => acc + j.estimatedCostUsd, 0).toFixed(5)
  );

  // 2. Codebase Q&A Observability & Telemetry Metrics (no fabricated defaults)
  const totalQnAQueries = codebaseMessages.length;
  const qnaWithTokens = codebaseMessages.filter(
    (m): m is typeof m & { tokensUsed: number } => typeof m.tokensUsed === 'number'
  );
  const qnATokensUsed = qnaWithTokens.reduce((acc, m) => acc + m.tokensUsed, 0);

  let totalCitationsCount = 0;
  let qnACostUsd = 0;
  let directExecutionCount = 0;
  let fallbackExecutionCount = 0;
  let unknownExecutionCount = 0;

  const validTotalLatencies: number[] = [];
  const validRetrievalLatencies: number[] = [];
  const validGenerationLatencies: number[] = [];
  const validGroundingScores: number[] = [];

  const modelBreakdown = {
    gemini: 0,
    openai: 0,
    mock: 0,
    unknown: 0,
  };

  const parsedQnAMessages = codebaseMessages.map((m) => {
    let telemetry: any = null;
    let citations: any[] = [];

    if (m.citationsJson) {
      try {
        const parsed = JSON.parse(m.citationsJson);
        if (Array.isArray(parsed)) {
          citations = parsed;
        } else if (parsed && typeof parsed === 'object') {
          citations = Array.isArray(parsed.citations) ? parsed.citations : [];
          telemetry = parsed.telemetry || null;
        }
      } catch {}
    }

    const measuredTokens = typeof m.tokensUsed === 'number' ? m.tokensUsed : null;
    const cost: number | null =
      typeof telemetry?.cost?.estimatedCostUsd === 'number'
        ? telemetry.cost.estimatedCostUsd
        : measuredTokens !== null
        ? (measuredTokens / 1000) * 0.00015
        : null;

    if (cost !== null) {
      qnACostUsd += cost;
    }

    const latTotal: number | null =
      typeof telemetry?.latency?.totalMs === 'number' ? telemetry.latency.totalMs : null;
    const latRetr: number | null =
      typeof telemetry?.latency?.retrievalMs === 'number' ? telemetry.latency.retrievalMs : null;
    const latGen: number | null =
      typeof telemetry?.latency?.generationMs === 'number' ? telemetry.latency.generationMs : null;

    if (latTotal !== null) validTotalLatencies.push(latTotal);
    if (latRetr !== null) validRetrievalLatencies.push(latRetr);
    if (latGen !== null) validGenerationLatencies.push(latGen);

    const citeCount =
      citations.length > 0
        ? citations.length
        : typeof telemetry?.evaluation?.citationsCount === 'number'
        ? telemetry.evaluation.citationsCount
        : 0;
    totalCitationsCount += citeCount;

    // Never default grounding evaluation to 100 or infer faithfulness solely from citation presence
    const groundScore: number | null =
      typeof telemetry?.evaluation?.groundedScore === 'number'
        ? telemetry.evaluation.groundedScore
        : null;
    if (groundScore !== null) {
      validGroundingScores.push(groundScore);
    }

    if (typeof telemetry?.fallback?.fallbackTriggered === 'boolean') {
      if (telemetry.fallback.fallbackTriggered) fallbackExecutionCount++;
      else directExecutionCount++;
    } else {
      unknownExecutionCount++;
    }

    const rawModel: string | null =
      typeof telemetry?.fallback?.model === 'string' && telemetry.fallback.model.trim() !== ''
        ? telemetry.fallback.model.trim()
        : null;

    if (!rawModel) {
      modelBreakdown.unknown++;
    } else {
      const normalized = rawModel.toLowerCase();
      if (normalized.includes('mock')) modelBreakdown.mock++;
      else if (normalized.includes('gemini')) modelBreakdown.gemini++;
      else if (normalized.includes('gpt') || normalized.includes('openai')) modelBreakdown.openai++;
      else modelBreakdown.unknown++;
    }

    return {
      message: m,
      telemetry,
      cost,
      latencyTotal: latTotal,
      citationsCount: citeCount,
      modelUsed: rawModel,
    };
  });

  const averageQnALatencyMs =
    validTotalLatencies.length > 0
      ? Math.round(validTotalLatencies.reduce((a, b) => a + b, 0) / validTotalLatencies.length)
      : null;
  const averageQnARetrievalLatencyMs =
    validRetrievalLatencies.length > 0
      ? Math.round(validRetrievalLatencies.reduce((a, b) => a + b, 0) / validRetrievalLatencies.length)
      : null;
  const averageQnAGenerationLatencyMs =
    validGenerationLatencies.length > 0
      ? Math.round(validGenerationLatencies.reduce((a, b) => a + b, 0) / validGenerationLatencies.length)
      : null;
  const averageGroundingScore =
    validGroundingScores.length > 0
      ? Math.round(validGroundingScores.reduce((a, b) => a + b, 0) / validGroundingScores.length)
      : null;

  // 3. Combined Observability Totals
  const totalTokensUsed = reviewsTokensUsed + qnATokensUsed;
  const totalEstimatedCostUsd = parseFloat((reviewsCostUsd + qnACostUsd).toFixed(5));

  // 4. Severity & Category Distribution for Code Reviews
  const severityDistribution = {
    CRITICAL: findings.filter((f) => f.severity === 'CRITICAL').length,
    HIGH: findings.filter((f) => f.severity === 'HIGH').length,
    MEDIUM: findings.filter((f) => f.severity === 'MEDIUM').length,
    LOW: findings.filter((f) => f.severity === 'LOW').length,
    INFO: findings.filter((f) => f.severity === 'INFO').length,
  };

  const categoryDistribution = {
    SECURITY: findings.filter((f) => f.category === 'SECURITY').length,
    CORRECTNESS: findings.filter((f) => f.category === 'CORRECTNESS').length,
    PERFORMANCE: findings.filter((f) => f.category === 'PERFORMANCE').length,
    MAINTAINABILITY: findings.filter((f) => f.category === 'MAINTAINABILITY').length,
    TESTING: findings.filter((f) => f.category === 'TESTING').length,
    ARCHITECTURE: findings.filter((f) => f.category === 'ARCHITECTURE').length,
  };

  // Estimated engineering time saved (based on completed reviews and critical findings detected)
  const timeSavedMinutes = completedJobs.length * 25 + severityDistribution.CRITICAL * 45;
  const timeSavedHours = parseFloat((timeSavedMinutes / 60).toFixed(1));

  // 5. Past 7 days review, Q&A & persisted findings activity trend using non-overlapping UTC day buckets
  const dayMs = 24 * 3600 * 1000;
  const refUtcMidnightMs = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
    0,
    0,
    0,
    0
  );

  const reviewsTrend = [6, 5, 4, 3, 2, 1, 0].map((daysAgo) => {
    const bucketStartMs = refUtcMidnightMs - daysAgo * dayMs;
    const bucketEndMs = bucketStartMs + dayMs;
    const bucketDate = new Date(bucketStartMs);
    const dateStr = bucketDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });

    const reviewsCount = reviewJobs.filter((j) => {
      const t = j.createdAt.getTime();
      return t >= bucketStartMs && t < bucketEndMs;
    }).length;

    const qnaCount = codebaseMessages.filter((m) => {
      const t = m.createdAt.getTime();
      return t >= bucketStartMs && t < bucketEndMs;
    }).length;

    const findingsCount = findings.filter((f) => {
      const t = f.createdAt.getTime();
      return t >= bucketStartMs && t < bucketEndMs;
    }).length;

    return {
      date: dateStr,
      isoDate: bucketDate.toISOString().slice(0, 10),
      reviewsCount,
      qnaCount,
      findingsCount,
    };
  });

  // 6. Recent AI Operations Feed (no fabricated fallback tokens, durations, or models)
  const recentReviewOps = reviewJobs.slice(0, 8).map((j) => {
    const measuredTokens = typeof j.tokensUsed === 'number' ? j.tokensUsed : null;
    const measuredCost = typeof j.estimatedCostUsd === 'number' ? j.estimatedCostUsd : null;
    const measuredDuration = typeof j.durationSeconds === 'number' ? j.durationSeconds : null;

    return {
      id: `rev-${j.id}`,
      reviewJobId: j.id,
      operationType: 'PULL_REQUEST_REVIEW' as const,
      label: `Review PR #${j.pullRequest?.number ?? '—'}: ${j.pullRequest?.title || 'Pull Request'}`,
      repoName: j.pullRequest?.repository?.fullName || 'Repository',
      tokensUsed: measuredTokens,
      costUsd: measuredCost !== null ? parseFloat(measuredCost.toFixed(5)) : null,
      durationText: measuredDuration !== null ? `${measuredDuration}s` : null,
      durationMs: measuredDuration !== null ? Math.round(measuredDuration * 1000) : null,
      modelUsed: null as string | null,
      fallbackTriggered: null as boolean | null,
      status: j.status,
      createdAt: j.createdAt,
    };
  });

  const recentQnaOps = parsedQnAMessages.slice(0, 8).map(({ message: m, telemetry, cost, latencyTotal, modelUsed }) => ({
    id: `qna-${m.id}`,
    operationType: 'CODEBASE_QNA' as const,
    label: `Q&A: ${m.conversation?.title || 'Architectural Query'}`,
    repoName: m.conversation?.repository?.fullName || 'Repository',
    tokensUsed: typeof m.tokensUsed === 'number' ? m.tokensUsed : null,
    costUsd: cost !== null ? parseFloat(cost.toFixed(5)) : null,
    durationText: latencyTotal !== null ? `${latencyTotal}ms` : null,
    durationMs: latencyTotal,
    modelUsed,
    fallbackTriggered:
      typeof telemetry?.fallback?.fallbackTriggered === 'boolean'
        ? telemetry.fallback.fallbackTriggered
        : null,
    status: 'COMPLETED',
    createdAt: m.createdAt,
  }));

  const recentOperations = [...recentReviewOps, ...recentQnaOps]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  return {
    totalReviews,
    completedReviews: completedJobs.length,
    totalFindings: findings.length,
    criticalIssuesPrevented: severityDistribution.CRITICAL,
    criticalFindingsDetected: severityDistribution.CRITICAL,
    averageReviewDurationSeconds,
    timeSavedHours,
    isTimeSavedEstimated: true,
    timeSavedCalculation: TIME_SAVED_CALCULATION,

    // Total Metered Usage & Observability
    totalTokensUsed,
    reviewsTokensUsed,
    qnATokensUsed,
    totalEstimatedCostUsd,
    reviewsCostUsd,
    qnACostUsd: parseFloat(qnACostUsd.toFixed(5)),
    costPricingAssumptions: COST_PRICING_ASSUMPTIONS,

    // Q&A Specific Latency & Grounding
    totalQnAQueries,
    averageQnALatencyMs,
    averageQnARetrievalLatencyMs,
    averageQnAGenerationLatencyMs,
    averageGroundingScore,
    totalCitationsCount,

    // Model & Fallback Transparency (Q&A telemetry)
    modelBreakdown,
    directExecutionCount,
    fallbackExecutionCount,
    unknownExecutionCount,

    // Telemetry coverage metadata
    telemetryCoverage: {
      reviewsWithDurationCount: jobsWithDuration.length,
      reviewsWithTokensCount: jobsWithTokens.length,
      qnaWithLatencyCount: validTotalLatencies.length,
      qnaWithGroundingCount: validGroundingScores.length,
    },

    // Distributions & Feeds
    severityDistribution,
    categoryDistribution,
    reviewsTrend,
    recentOperations,
    monthlyUsageRecord: usageRecord
      ? {
          periodYear: usageRecord.periodYear,
          periodMonth: usageRecord.periodMonth,
          reviewCount: usageRecord.reviewCount,
          tokenCount: usageRecord.tokenCount,
          estimatedCostUsd: usageRecord.estimatedCostUsd,
        }
      : null,
  };
}

// GET /api/v1/analytics/overview
analyticsRouter.get('/overview', async (req: AuthenticatedRequest, res: Response) => {
  const orgId = req.user!.organizationId;

  if (!orgId) {
    res.json({
      data: computeAnalyticsOverview({
        reviewJobs: [],
        findings: [],
        codebaseMessages: [],
        usageRecord: null,
      }),
    });
    return;
  }

  const [reviewJobs, findings, codebaseMessages, usageRecord] = await Promise.all([
    prisma.reviewJob.findMany({
      where: {
        pullRequest: { repository: { organizationId: orgId } },
      },
      include: {
        result: true,
        pullRequest: { include: { repository: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.finding.findMany({
      where: {
        reviewResult: {
          reviewJob: {
            pullRequest: { repository: { organizationId: orgId } },
          },
        },
      },
    }),
    prisma.codebaseMessage.findMany({
      where: {
        conversation: { repository: { organizationId: orgId } },
        role: 'ASSISTANT',
      },
      include: {
        conversation: { include: { repository: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.usageRecord.findFirst({
      where: { organizationId: orgId },
      orderBy: [{ periodYear: 'desc' }, { periodMonth: 'desc' }],
    }),
  ]);

  res.json({
    data: computeAnalyticsOverview({
      reviewJobs,
      findings,
      codebaseMessages,
      usageRecord,
    }),
  });
});
