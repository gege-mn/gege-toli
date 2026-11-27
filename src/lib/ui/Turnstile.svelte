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

	let loading: Promise<TurnstileApi> | undefined;

	// One script for the page however many widgets, loaded only where a widget is.
	function api(): Promise<TurnstileApi> {
		if (window.turnstile) return Promise.resolve(window.turnstile);
		loading ??= new Promise((resolve, reject) => {
			const script = document.createElement('script');
			script.src = SCRIPT;
			script.async = true;
			script.onload = () =>
				window.turnstile ? resolve(window.turnstile) : reject(new Error('no turnstile'));
			script.onerror = () => {
				loading = undefined;
				script.remove();
				reject(new Error('turnstile did not load'));
			};
			document.head.appendChild(script);
		});
		return loading;
	}
</script>

<script lang="ts">
	// Cloudflare's check that a visitor is a person, for a form that anyone can
	// send. It puts its token in the form as `cf-turnstile-response`. Its box is
	// drawn across in both modes, in its compact, nearly square shape on the
	// bichig site, where it stands among columns. Without JavaScript it cannot
	// run, and says so.
	import type { Attachment } from 'svelte/attachments';
	import { isVertical } from '#lib/shell/locale.ts';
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

	const mount: Attachment<HTMLElement> = (el) => {
		let gone = false;
		void api()
			.then((turnstile) => {
				if (gone) return;
				widget = turnstile.render(el, {
					sitekey: siteKey,
					language,
					size: vertical ? 'compact' : 'normal',
					theme: 'auto',
					'refresh-expired': 'auto'
				});
			})
			.catch(() => {});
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
	<div class="box" {@attach mount}></div>
	<noscript>
		<p class="off"><Text of={noScript} /></p>
	</noscript>
</div>

<style>
	.turnstile {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	/* Its iframe's own sizes: 300 by 65 across, 150 by 140 compact. */
	.box {
		min-width: 300px;
		min-height: 65px;
	}

	.upright .box {
		min-width: 150px;
		min-height: 140px;
	}

	.off {
		margin: 0;
		color: var(--color-danger);
		font-size: 0.9375rem;
	}

	.upright {
		flex-direction: row;
		align-items: flex-start;
		max-height: 100%;
	}

	.upright :global(.mongol) {
		--leading: 1.5;
		max-height: 100%;
	}
</style>
