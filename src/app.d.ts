import type { SessionUser } from './lib/session.ts';

declare global {
	namespace App {
		interface Locals {
			user: SessionUser | null;
		}
		interface Platform {
			env: Env;
			ctx: ExecutionContext;
		}
	}
}

export {};
