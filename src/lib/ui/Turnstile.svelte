<script lang="ts" module>
	interface TurnstileApi {
		render: (el: HTMLElement, options: Record<string, unknown>) => string | undefined;
		reset: (id?: string) => void;
		remove: (id?: string) => void;
	}

	declare global {
		interface Window {
			turnstile?: TurnstileApi;
		}
	}

	const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
	/** How long one try may take, in milliseconds, before it counts as failed. */
	const WAIT = 15_000;

	let loading: Promise<TurnstileApi> | undefined;

	// One script for the page however many widgets, loaded only where a widget is.
	function load(): Promise<TurnstileApi> {
		if (window.turnstile) return Promise.resolve(window.turnstile);
		loading ??= new Promise((resolve, reject) => {
			const script = document.createElement('script');
			script.src = SCRIPT;
			script.async = true;
			script.onload = () =>
				window.turnstile ? resolve(window.turnstile) : reject(new Error('no turnstile'));
			script.onerror = () => {
				script.remove();
				reject(new Error('turnstile did not load'));
			};
			document.head.appendChild(script);
		});
		loading.catch(() => (loading = undefined));
		return loading;
	}

	// A blocked or stalled script calls neither back, and the form would wait
	// for good; the built-in browsers of apps and slow mobile networks do this
	// most. So each try has a time limit, and a failed try is made once more
	// before the visitor is told.
	function within(wait: number): Promise<TurnstileApi> {
		let timer: ReturnType<typeof setTimeout> | undefined;
		const late = new Promise<never>((_, reject) => {
			timer = setTimeout(() => reject(new Error('timeout')), wait);
		});
		return Promise.race([load(), late]).finally(() => clearTimeout(timer));
	}

	async function api(): Promise<TurnstileApi> {
		try {
			return await within(WAIT);
		} catch {
			loading = undefined;
			return await within(WAIT);
		}
	}
</script>

<script lang="ts">
	// Cloudflare's check that a visitor is a person, for a form that anyone can
	// send. It puts its token in the form as `cf-turnstile-response`. Its words
	// run across in both modes, in its nearly square shape on the bichig site,
	// where it stands beside columns, and on a phone too narrow for the other.
	// Without JavaScript it cannot run, and says so.
	import type { Attachment } from 'svelte/attachments';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Button from './Button.svelte';
	import Text from './Text.svelte';
	import { spoken, type Label } from './words.ts';

	type Props = {
		siteKey: string;
		/** What the box is called, for screen readers. */
		label: Label;
		/** What to say where JavaScript is off. */
		noScript: Label;
		/** The language of the widget's own words, as Turnstile names them. */
		language?: string;
		class?: string;
	};

	let { siteKey, label, noScript, language = 'auto', class: className }: Props = $props();

	const vertical = isVertical();
	let widget: string | undefined;
	let failed = $state(false);
	let tries = $state(0);

	const mount: Attachment<HTMLElement> = (el) => {
		let gone = false;
		void tries;
		void api()
			.then((turnstile) => {
				if (gone) return;
				widget = turnstile.render(el, {
					sitekey: siteKey,
					language,
					// The styles know which of its two sizes there is room for.
					size: el.clientWidth < 300 ? 'compact' : 'normal',
					theme: 'auto',
					'refresh-expired': 'auto',
					'error-callback': () => {
						failed = true;
						return true;
					}
				});
			})
			.catch(() => {
				if (!gone) failed = true;
			});
		return () => {
			gone = true;
			if (widget !== undefined) window.turnstile?.remove(widget);
			widget = undefined;
		};
	};

	/** A token is good once: after the form was sent, the box must be solved again. */
	export function reset() {
		if (widget !== undefined) window.turnstile?.reset(widget);
	}
</script>

<div
	class={['turnstile', vertical && 'upright', className]}
	role="group"
	aria-label={spoken(label)}
>
	{#key tries}<div class={['box', failed && 'gone']} {@attach mount}></div>{/key}
	{#if failed}
		<div class="failed" role="alert">
			<p class="off"><Text of={m.turnstile_failed} /></p>
			<Button
				label={m.turnstile_retry}
				variant="quiet"
				size="sm"
				onclick={() => {
					failed = false;
					tries += 1;
				}}
			/>
		</div>
	{/if}
	<noscript>
		<p class="off"><Text of={noScript} /></p>
	</noscript>
</div>

<style>
	.turnstile {
		display: grid;
		justify-items: start;
		gap: 0.5rem;
	}

	.turnstile:not(.upright) {
		container-type: inline-size;
		width: 100%;
	}

	/* Its iframe's own sizes: 300 by 65 across, 150 by 140 compact. */
	.box {
		min-width: 300px;
		min-height: 65px;
	}

	@container (width < 300px) {
		.box {
			min-width: 150px;
			min-height: 140px;
		}
	}

	.upright .box {
		min-width: 150px;
		min-height: 140px;
	}

	/* A box that will not come leaves no empty space above what says so. */
	.box.gone {
		display: none;
	}

	@media (scripting: none) {
		.box {
			display: none;
		}
	}

	.failed {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.5rem;
		max-width: 26rem;
	}

	.off {
		margin: 0;
		color: var(--color-danger);
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	.upright .failed {
		align-items: flex-start;
	}

	.upright .off {
		--down: 13rem;
		font-size: 1.0625rem;
	}

	.upright .off :global(.mongol) {
		--leading: 1.45;
	}
</style>
