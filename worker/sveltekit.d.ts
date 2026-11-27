// The Worker that adapter-cloudflare writes at `vite build`. TypeScript reads this file instead of
// the built one, which does not exist before a build and is not ours to type-check.
declare const worker: { fetch: ExportedHandlerFetchHandler<Env> };
export default worker;
