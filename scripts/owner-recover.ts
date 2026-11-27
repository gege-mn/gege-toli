// For when the owner has lost every passkey: clears contributor 1's passkeys, sessions and
// sign-in challenges, and logs it in passkey_resets, so the owner signs in again by email and
// adds a new passkey. Local by default; `node scripts/owner-recover.ts --remote` for production.
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { ownerRecoverySql } from '../src/lib/server/admin/recovery.ts';

const root = join(import.meta.dirname, '..');
const target = process.argv.includes('--remote') ? '--remote' : '--local';

const d1 = (args: string[], stdout: 'ignore' | 'pipe') =>
	execFileSync('pnpm', ['wrangler', 'd1', 'execute', 'DB', target, ...args], {
		cwd: root,
		stdio: ['ignore', stdout, 'inherit']
	});

const owner = JSON.parse(
	d1(
		['--json', '--command', "SELECT COUNT(*) AS n FROM users WHERE id = 1 AND role = 'owner'"],
		'pipe'
	).toString()
) as [{ results: { n: number }[] }];
if (owner[0].results[0]?.n !== 1) {
	console.error('Contributor 1 is not in the database as the owner; nothing was changed.');
	process.exit(1);
}

d1(['--yes', '--command', ownerRecoverySql(new Date().toISOString()).join('; ')], 'ignore');

const left = JSON.parse(
	d1(
		[
			'--json',
			'--command',
			'SELECT (SELECT COUNT(*) FROM passkeys WHERE user_id = 1) + (SELECT COUNT(*) FROM sessions WHERE user_id = 1) AS n'
		],
		'pipe'
	).toString()
) as [{ results: { n: number }[] }];
if (left[0].results[0]?.n !== 0) {
	console.error('Contributor 1 still has passkeys or sessions; look at the database.');
	process.exit(1);
}
console.log(
	`Contributor 1 has no passkeys and no sessions (${target.slice(2)}). Sign in by email and add a passkey.`
);
