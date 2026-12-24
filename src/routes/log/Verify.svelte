<script lang="ts">
	// The check of the chain. The browser does it from the files the site publishes, so what the
	// site says of itself is not taken on trust: a button, how far it has come, and what came of
	// it. For whoever would rather check with their own hands, the files, what is hashed and a few
	// lines of Node are folded under it.
	import { onMount } from 'svelte';
	import Fold from '#lib/ui/Fold.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered } from '#lib/people.ts';
	import { isBichig, isVertical, localize, SPOKEN } from '#lib/shell/locale.ts';
	import { REPOSITORY } from '#lib/shell/site.ts';
	import Button from '#lib/ui/Button.svelte';
	import Copy from '#lib/ui/Copy.svelte';
	import { formatBytes, formatNumber, sayFormatted } from '#lib/ui/format.ts';
	import Part from '#lib/ui/Part.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { say, spoken } from '#lib/ui/words.ts';
	import { checkLog } from './check.ts';
	import { FIELDS, VERIFY } from './verify.ts';

	type Props = {
		/** The last event of the log. */
		head: { id: number; hash: string };
		/** How much there is to download, or 0 before anything is published. */
		bytes: number;
	};

	let { head, bytes }: Props = $props();

	type Outcome =
		| { is: 'checking'; checked: number; last: number }
		| { is: 'intact'; events: number }
		| { is: 'broken'; event: number }
		| { is: 'failed' };

	const vertical = isVertical();
	let ready = $state(false);
	let outcome = $state<Outcome>();
	let stop: AbortController | undefined;

	onMount(() => {
		ready = true;
		return () => stop?.abort();
	});

	async function check() {
		const mine = (stop = new AbortController());
		outcome = { is: 'checking', checked: 0, last: head.id };
		try {
			const { broken, events } = await checkLog({
				signal: mine.signal,
				onprogress: (checked, last) => (outcome = { is: 'checking', checked, last })
			});
			outcome = broken === null ? { is: 'intact', events } : { is: 'broken', event: broken };
		} catch {
			outcome = mine.signal.aborted ? undefined : { is: 'failed' };
		}
	}

	const size = $derived(formatBytes(bytes));
	const hint = $derived(
		isBichig()
			? {
					text: m.log_checkHint({ size }),
					twin: m.log_checkHint({ size: formatBytes(bytes, SPOKEN) }, { locale: SPOKEN })
				}
			: m.log_checkHint({ size })
	);
</script>

<section class={['verify', vertical ? 'v' : 'h']} aria-label={spoken(m.log_check)}>
	<div class="check">
		<Button
			label={m.log_check}
			variant="primary"
			disabled={!ready || bytes === 0}
			busy={outcome?.is === 'checking'}
			onclick={check}
		/>
		<div class="said" aria-live="polite">
			{#if bytes === 0}
				<p><Text of={m.log_checkNone} /></p>
			{:else if !outcome}
				<p><Text of={hint} /></p>
			{:else if outcome.is === 'checking'}
				<p class="now">
					<Text of={m.log_checking} />
					<span class="count" aria-hidden="true">
						{formatNumber(outcome.checked)} / {formatNumber(outcome.last)}
					</span>
				</p>
				<progress max={outcome.last} value={outcome.checked} aria-label={spoken(m.log_checking)}
				></progress>
				<button type="button" onclick={() => stop?.abort()}><Text of={m.log_stop} /></button>
			{:else if outcome.is === 'intact'}
				<p class="intact">
					<Text of={sayFormatted(m.log_checkOk, { count: { number: outcome.events } })} />
				</p>
			{:else if outcome.is === 'broken'}
				<p class="broken">
					<a href={localize(`/log/${outcome.event}`)}>
						<Text of={say(m.log_checkBroken, { n: numbered(outcome.event) })} />
					</a>
				</p>
			{:else}
				<p class="broken"><Text of={m.log_checkFailed} /></p>
			{/if}
		</div>
	</div>

	<Fold title={m.log_verifyTitle}>
		<div class="by-hand">
			{#if head.id > 0}
				<Part title={m.log_head} small>
					{#snippet aside()}<Copy text={head.hash} />{/snippet}
					<code>{head.hash}</code>
				</Part>
			{/if}
			<div class="step">
				<p><Text of={m.log_verifyFiles} /></p>
				<ul translate="no">
					<li><a href="{REPOSITORY}/tree/main/data/events">data/events</a></li>
					<li><a href="{REPOSITORY}/blob/main/data/head.json">data/head.json</a></li>
				</ul>
			</div>
			<div class="step">
				<p><Text of={m.log_verifyHow} /></p>
				<code>{FIELDS.join(', ')}</code>
			</div>
			<Part title={m.log_example} small>
				{#snippet aside()}<Copy text={VERIFY} />{/snippet}
				<pre translate="no"><code>{VERIFY}</code></pre>
			</Part>
		</div>
	</Fold>
</section>

<style>
	.verify {
		display: grid;
		gap: 0.75rem;
		justify-items: start;
	}

	p,
	ul,
	pre {
		margin: 0;
	}

	.check {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
	}

	/* As tall as the check's own lines, so that nothing under it moves while it runs. */
	.said {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 1rem;
		min-height: 2.75rem;
		color: var(--color-dim);
	}

	.now {
		display: flex;
		gap: 0.75rem;
	}

	.count {
		font-family: var(--font-mono);
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
		line-height: 1.7;
	}

	progress {
		width: 14rem;
		height: 3px;
		border: 0;
		background: var(--color-hairline);
		appearance: none;
		accent-color: var(--color-acc);
	}

	progress::-webkit-progress-bar {
		background: var(--color-hairline);
	}

	progress::-webkit-progress-value {
		background: var(--color-acc);
	}

	progress::-moz-progress-bar {
		background: var(--color-acc);
	}

	.said button {
		min-height: 2.75rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--color-acc);
		font: inherit;
		font-weight: 550;
		cursor: pointer;
	}

	.intact {
		color: var(--color-ok);
	}

	.broken,
	.broken a {
		color: var(--color-danger);
	}

	.by-hand {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2rem;
		max-width: 46rem;
	}

	.step {
		display: grid;
		gap: 0.75rem;
	}

	.step ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.5rem;
		padding: 0;
		list-style: none;
	}

	ul,
	code {
		font-family: var(--font-mono);
		font-size: 0.875rem;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}

	pre {
		font-size: 0.8125rem;
		white-space: pre-wrap;
		tab-size: 2;
	}

	.step a {
		color: var(--color-acc);
		text-decoration: none;
	}

	.step a:hover {
		text-decoration: underline;
	}

	.v .check,
	.v .said {
		align-items: flex-start;
	}

	.v .check {
		flex-wrap: nowrap;
	}

	.v .said {
		min-width: 0;
	}

	/* Under what is said, which stands no taller than the button for it. */
	.v progress {
		order: 1;
	}

	.v .said :global(.mongol),
	.v .step :global(.mongol) {
		--leading: 1.45;
		max-height: 12rem;
		font-size: 1.1875rem;
	}

	.v .step {
		grid-template-columns: auto minmax(0, 1fr);
		gap: 1.25rem;
		align-items: start;
	}

	/* The check keeps one width, whatever it has to say, so that what is beside it stays. */
	@media (width >= 64rem) {
		.verify.v {
			grid-template-columns: 20rem minmax(0, 1fr);
			gap: 2rem;
			align-items: start;
		}
	}
</style>
