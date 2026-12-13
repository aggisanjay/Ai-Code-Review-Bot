import { prisma } from '@reviewflow/database';
import { IEmbeddingProvider, cosineSimilarity } from '../providers/provider-adapter';

export interface RetrievedChunk {
  chunkId: string;
  filePath: string;
  startLine: number;
  endLine: number;
  content: string;
  symbolContext?: string;
  similarity: number;
  commitSha: string;
}

export interface RetrieveContextParams {
  repositoryId: string;
  query: string;
  limit?: number;
  pathFilter?: string;
  embeddingProvider: IEmbeddingProvider;
}

export async function retrieveCodeContext(params: RetrieveContextParams): Promise<RetrievedChunk[]> {
  const { repositoryId, query, limit = 6, pathFilter, embeddingProvider } = params;

  if (!Number.isSafeInteger(limit) || limit < 1) return [];

  // Embed the query once, regardless of how many pages are scanned.
  const [queryEmbedding] = await embeddingProvider.generateEmbeddings([query]);

  const rawTerms = query
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const queryTerms = new Set<string>(rawTerms);
  for (const term of rawTerms) {
    if (term.startsWith('auth')) queryTerms.add('auth');
    if (term.startsWith('token')) queryTerms.add('token');
    if (term.startsWith('route')) queryTerms.add('route');
    if (term.startsWith('model')) queryTerms.add('model');
    if (term.startsWith('config')) queryTerms.add('config');
    if (term.startsWith('test')) queryTerms.add('test');
    if (term.endsWith('tion') && term.length > 5) queryTerms.add(term.slice(0, -4));
    if (term.endsWith('ing') && term.length > 5) queryTerms.add(term.slice(0, -3));
    if (term.endsWith('s') && term.length > 3) queryTerms.add(term.slice(0, -1));
  }
  const termList = Array.from(queryTerms);

  // Keyset pagination avoids a fixed candidate cutoff. Retain only one page plus the best k.
  const best: RetrievedChunk[] = [];
  const pageSize = 300;
  let after: string | undefined;
  while (true) {
    const chunks = await prisma.codeChunk.findMany({
      where: {
        repositoryId,
        ...(pathFilter ? { filePath: { contains: pathFilter } } : {}),
        ...(after ? { id: { gt: after } } : {}),
      },
      orderBy: { id: 'asc' },
      take: pageSize,
    });

    for (const chunk of chunks) {
      let vectorSim = 0;
      if (queryEmbedding && chunk.embeddingJson) {
        try {
          const chunkEmbedding = JSON.parse(chunk.embeddingJson) as number[];
          vectorSim = cosineSimilarity(queryEmbedding, chunkEmbedding);
        } catch {
          vectorSim = 0;
        }
      }

      // Keyword, Path & Symbol matching
      const contentLower = chunk.content.toLowerCase();
      const pathLower = chunk.filePath.toLowerCase();
      const symbolLower = (chunk.symbolContext || '').toLowerCase();

      let keywordHits = 0;
      let pathHits = 0;
      for (const term of termList) {
        if (contentLower.includes(term)) keywordHits += 1;
        if (pathLower.includes(term)) {
          keywordHits += 3;
          pathHits += 1;
        }
        if (symbolLower.includes(term)) keywordHits += 2;
      }

      const keywordScore = Math.min(1.0, keywordHits / (rawTerms.length * 2 || 1));
      const pathBoost = pathHits > 0 ? 0.25 : 0;

      // Hybrid score: 50% semantic vector, 50% lexical keywords + path boost
      const hybridScore = (vectorSim > 0 ? vectorSim * 0.5 : 0) + (keywordScore * 0.5) + pathBoost;

      best.push({
        chunkId: chunk.id,
        filePath: chunk.filePath,
        startLine: chunk.startLine,
        endLine: chunk.endLine,
        content: chunk.content,
        symbolContext: chunk.symbolContext || undefined,
        similarity: parseFloat(hybridScore.toFixed(4)),
        commitSha: chunk.commitSha,
      });
    }

    // Stable sorting preserves ascending database ID order for equal scores.
    best.sort((a, b) => b.similarity - a.similarity);
    if (best.length > limit) best.length = limit;
    if (chunks.length < pageSize) break;
    after = chunks[chunks.length - 1].id;
  }

  return best;
}
