/**
 * `pnpm demo`: the app with fake data, no Postgres needed. The database lives in memory, so
 * everything resets when you stop it. Local only: the API listens on loopback.
 */
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runAdmin } from '../packages/api/src/admin-cli.ts';
import { createToken } from '../packages/api/src/auth.ts';
import { createTestDb } from '../packages/api/src/db/client.ts';
import { startServer } from '../packages/api/src/server.ts';

const db = await createTestDb();
const io = { out: () => undefined, err: (line: string) => process.stderr.write(`${line}\n`) };

for (const [id, name, kind] of [
  ['bank', 'Savings', 'bank'],
  ['card', 'Credit card', 'card'],
  ['cash', 'Cash', 'cash'],
] as const) {
  await runAdmin(db, ['add-account', '--id', id, '--name', name, '--kind', kind], randomUUID, io);
}
const { secret } = await createToken(db, { name: 'demo', scope: 'full' }, randomUUID);
await startServer({ db, host: '127.0.0.1', port: 3000, newId: randomUUID });

async function send(path: string, body: unknown): Promise<void> {
  const response = await fetch(`http://127.0.0.1:3000${path}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Demo data failed at ${path}: ${String(response.status)}`);
}

const csv = readFileSync(
  new URL('../fixtures/fakebank-savings-2026-10.csv', import.meta.url),
  'utf8',
);
await send('/imports/confirm', { accountId: 'bank', mappingId: 'fakebank-savings', csv });
for (const [accountId, amountPaise] of [
  ['bank', 4_200_000],
  ['card', -850_000],
  ['cash', 150_000],
] as const) {
  await send('/balances', { accountId, amountPaise });
}
await send('/pots', { name: 'Emergency savings', kind: 'buffer', targetPaise: 1_000_000 });
await send('/scheduled', { name: 'Rent', amountPaise: 1_200_000, monthlyDay: 1 });
await send('/scheduled', { name: 'Streaming', amountPaise: 64_900, monthlyDay: 28 });
for (const text of ['220 food upi', '80 chai upi', '450 fuel upi', '1299 shopping upi']) {
  await send('/capture', { text, accountId: 'bank' });
}

spawn('pnpm --filter @ledger/web start', { shell: true, stdio: 'inherit' });
process.stdout.write(
  `\nDemo token (paste it on the first screen):\n${secret}\n\nOpen http://localhost:4200 once the build below finishes.\n\n`,
);
