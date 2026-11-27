import type { SessionUser } from '$lib/session';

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
