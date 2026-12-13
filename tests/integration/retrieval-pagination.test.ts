import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '@reviewflow/database';
import { retrieveCodeContext } from '@reviewflow/ai-review';

test('retrieval finds the best chunk on page three without crossing repository or path boundaries', async (t) => {
  const key = randomUUID();
  const org = await prisma.organization.create({ data: { name: 'Retrieval fixture', slug: key } });
  t.after(async () => { await prisma.organization.delete({ where: { id: org.id } }); });

  async function repository(name: string) {
    return prisma.repository.create({ data: {
      organizationId: org.id, githubRepoId: BigInt('0x' + randomUUID().replaceAll('-', '').slice(0, 15)),
      fullName: key + '/' + name, owner: key, name,
    } });
  }
  const primary = await repository('primary');
  const other = await repository('other');
  async function seed(repositoryId: string, filePath: string, count: number) {
    const file = await prisma.indexedFile.create({ data: {
      repositoryId, filePath, commitSha: 'test', language: 'ts', sizeBytes: count * 20,
      lineCount: count, contentHash: key,
    } });
    await prisma.codeChunk.createMany({ data: Array.from({ length: count }, (_, i) => ({
      id: key + filePath + String(i).padStart(4, '0'), repositoryId, fileId: file.id,
      filePath, commitSha: 'test', startLine: i + 1, endLine: i + 1, tokenCount: 1,
      content: i === count - 1 ? 'violet' : 'grey',
      embeddingJson: i === count - 1 ? '[1,0]' : '[0,1]',
    })) });
  }
  await seed(primary.id, 'src/catalog.ts', 641);
  await seed(primary.id, 'docs/violet.ts', 1);
  await seed(other.id, 'src/violet.ts', 1);

  let calls = 0;
  const result = await retrieveCodeContext({
    repositoryId: primary.id, query: 'violet', limit: 3, pathFilter: 'src/',
    embeddingProvider: { name: 'fixture', dimension: 2, async generateEmbeddings() { calls++; return [[1, 0]]; } },
  });
  assert.equal(calls, 1);
  assert.deepEqual(result.map(chunk => chunk.filePath), Array(3).fill('src/catalog.ts'));
  assert.deepEqual(result.map(chunk => chunk.startLine), [641, 1, 2]);
});
