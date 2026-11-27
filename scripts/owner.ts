// Gives contributor 1, the owner, the email address in TOLI_OWNER_EMAIL, taken from the
// environment or from .dev.vars. Local by default; `node scripts/owner.ts --remote` for production.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const remote = process.argv.includes('--remote');

function fromDevVars(name: string) {
	const path = join(root, '.dev.vars');
	if (!existsSync(path)) return undefined;
	for (const line of readFileSync(path, 'utf8').split('\n')) {
		const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
		if (m?.[1] === name) return m[2].replace(/^(["'])(.*)\1$/, '$2');
	}
	return undefined;
}

const email = (process.env.TOLI_OWNER_EMAIL || fromDevVars('TOLI_OWNER_EMAIL'))
	?.trim()
	.toLowerCase();
if (!email) {
	console.error('Set TOLI_OWNER_EMAIL in the environment or in .dev.vars.');
	process.exit(1);
}
if (!/^[^\s@'"\\]+@[^\s@'"\\]+\.[^\s@'"\\]+$/.test(email)) {
	console.error('TOLI_OWNER_EMAIL is not an email address.');
	process.exit(1);
}

execFileSync(
	'pnpm',
	[
		'wrangler',
		'd1',
		'execute',
		'DB',
		remote ? '--remote' : '--local',
		'--yes',
		'--command',
		// Clears the address from anyone else first, since it is unique.
		`UPDATE users SET email = NULL WHERE email = '${email}' AND id != 1; UPDATE users SET email = '${email}' WHERE id = 1`
	],
	{ cwd: root, stdio: ['ignore', 'ignore', 'inherit'] }
);
const check = execFileSync(
	'pnpm',
	[
		'wrangler',
		'd1',
		'execute',
		'DB',
		remote ? '--remote' : '--local',
		'--json',
		'--command',
		"SELECT COUNT(*) AS n FROM users WHERE id = 1 AND role = 'owner' AND email IS NOT NULL"
	],
	{ cwd: root, stdio: ['ignore', 'pipe', 'inherit'] }
).toString();
const [{ results }] = JSON.parse(check) as [{ results: { n: number }[] }];
if (results[0]?.n !== 1) {
	console.error('Contributor 1 is not in the database as the owner; run pnpm run db:reset first.');
	process.exit(1);
}
console.log(
	`Contributor 1 now signs in with the address from TOLI_OWNER_EMAIL (${remote ? 'remote' : 'local'}).`
);
