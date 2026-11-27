// How Paraglide compiles messages/ into src/lib/paraglide: shared by the Vite
// plugin (vite.config.ts) and `pnpm run messages`, which compiles once before
// svelte-check, so a fresh checkout can be checked without a dev server.

/** @type {import('@inlang/paraglide-js').CompilerOptions} */
export const PARAGLIDE = {
	project: './project.inlang',
	outdir: './src/lib/paraglide',
	emitTsDeclarations: true,
	// The language is the first part of the address (src/lib/shell/locale.ts).
	strategy: ['custom-prefix', 'baseLocale']
};
