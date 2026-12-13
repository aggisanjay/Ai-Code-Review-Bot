import fs from 'fs';
import path from 'path';
import { runReviewPipeline, MockLlmProvider, GeminiProvider, OpenAiProvider, ILlmProvider } from '@reviewflow/ai-review';
import { ReviewPolicySchema } from '@reviewflow/shared';
import { prisma } from '@reviewflow/database';

import { scoreCase, summarize, type BenchmarkCase } from './scoring';

interface BenchmarkDataset {
  version: string;
  datasetName: string;
  cases: BenchmarkCase[];
}

export async function runBenchmarkEvaluation(customProvider?: ILlmProvider) {
  const datasetPath = path.resolve(__dirname, 'benchmark-dataset.v1.json');
  const dataset: BenchmarkDataset = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));

  // Provider resolution
  let provider = customProvider;
  if (!provider) {
    const geminiKey = process.env.GEMINI_API_KEY;
    const openAiKey = process.env.OPENAI_API_KEY;
    if (geminiKey && geminiKey.trim() !== '') {
      provider = new GeminiProvider(geminiKey, process.env.AI_MODEL_GEMINI || 'gemini-3.5-flash');
    } else if (openAiKey && openAiKey.trim() !== '') {
      provider = new OpenAiProvider(openAiKey, process.env.AI_MODEL_OPENAI || 'gpt-4o');
    } else {
      provider = new MockLlmProvider();
    }
  }

  console.log(`================================================================`);
  console.log(`🔍 ReviewFlow AI Benchmark Evaluation Suite`);
  console.log(`   Dataset: ${dataset.datasetName} (v${dataset.version})`);
  console.log(`   Provider: ${provider.name}`);
  console.log(`   Total Benchmark Cases: ${dataset.cases.length}`);
  console.log(`================================================================\n`);

  const scores: ReturnType<typeof scoreCase>[] = [];
  let totalLatencyMs = 0;
  let totalTokens = 0;

  const defaultPolicy = ReviewPolicySchema.parse({});

  for (const testCase of dataset.cases) {
    const startTime = Date.now();
    const result = await runReviewPipeline({
      repoName: 'benchmark-org/test-repo',
      prNumber: 1,
      prTitle: testCase.title,
      diffText: testCase.diff,
      policy: defaultPolicy,
      llmProvider: provider,
    });
    const latency = Date.now() - startTime;
    totalLatencyMs += latency;
    totalTokens += result.tokensUsed;

    const score = scoreCase(testCase, result.summary.findings);
    scores.push(score);
    const outcome = score.hit ? 'HIT' : score.missed ? 'MISS' : score.clean ? 'CLEAN' : 'FALSE ALARM';
    console.log(`  [${outcome}] ${score.id} — ${score.unmatched} unmatched, ${latency} ms`);
  }

  const { counts, precision, recall, falsePositiveRate, severityAccuracy, evidenceLocationAccuracy, invalidLocationRate } = summarize(scores);
  // Preserve the existing numeric database column. This only measures invalid locations.
  const unsupportedClaimRate = invalidLocationRate;
  const avgLatencyMs = parseFloat((totalLatencyMs / dataset.cases.length).toFixed(1));

  console.log(`\n================================================================`);
  console.log(`📊 EVALUATION RESULTS SUMMARY:`);
  console.log(`----------------------------------------------------------------`);
  console.log(`   Matched predictions:        ${counts.truePositives}/${counts.predictions}`);
  console.log(`   Precision:                  ${(precision * 100).toFixed(1)}%`);
  console.log(`   Recall:                     ${(recall * 100).toFixed(1)}%`);
  console.log(`   False Positive Rate:        ${(falsePositiveRate * 100).toFixed(1)}%`);
  console.log(`   Severity Accuracy:          ${(severityAccuracy * 100).toFixed(1)}%`);
  console.log(`   Evidence Location Accuracy: ${(evidenceLocationAccuracy * 100).toFixed(1)}%`);
  console.log(`   Invalid Location Rate:      ${(unsupportedClaimRate * 100).toFixed(1)}%`);
  console.log(`   Average Latency:            ${avgLatencyMs} ms`);
  console.log(`   Total Tokens Used:          ${totalTokens}`);
  console.log(`================================================================\n`);

  // Persist run metrics to database if accessible
  try {
    await prisma.evaluationBenchmarkRun.create({
      data: {
        datasetVersion: dataset.version,
        provider: provider.name,
        model: (provider as any).model || 'default',
        totalCases: dataset.cases.length,
        precision,
        recall,
        falsePositiveRate,
        severityAccuracy,
        evidenceLocationAccuracy,
        unsupportedClaimRate,
        avgLatencyMs,
        totalTokensUsed: totalTokens,
        detailsJson: JSON.stringify({
          scoringVersion: 2,
          ...counts,
          cases: scores,
        }),
      },
    });
    console.log(`💾 Benchmark metrics successfully saved to database table "EvaluationBenchmarkRun".\n`);
  } catch (err: any) {
    console.warn(`[Evaluator] Notice saving benchmark run to DB: ${err.message}`);
  }

  return {
    precision,
    recall,
    falsePositiveRate,
    severityAccuracy,
    evidenceLocationAccuracy,
    unsupportedClaimRate,
    invalidLocationRate,
    counts,
    avgLatencyMs,
    totalTokens,
  };
}

if (require.main === module || process.argv[1]?.includes('run-evaluator')) {
  runBenchmarkEvaluation().catch((err) => {
    console.error('Fatal benchmark evaluation error:', err);
    process.exit(1);
  });
}
