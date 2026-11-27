<script lang="ts">
	// How to check the chain from the repository's files, without trusting the
	// site: what is hashed, where the files are, and a few lines of Node that do
	// it. The code and the file names are the same in every language.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import { REPOSITORY } from '#lib/shell/site.ts';
	import Card from '#lib/ui/Card.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { FIELDS, VERIFY } from './verify.ts';

	const vertical = isVertical();
</script>

<Card
	as="section"
	class={['verify', vertical ? 'v' : 'h'].join(' ')}
	aria-labelledby="verify"
	pad="lg"
>
	<h2 id="verify"><Text of={m.log_verifyTitle} /></h2>
	<p><Text of={m.log_verifyFiles} /></p>
	<ul class="files" translate="no">
		<li><a href="{REPOSITORY}/tree/main/data/events"><code>data/events/YYYY-MM.jsonl</code></a></li>
		<li><a href="{REPOSITORY}/blob/main/data/head.json"><code>data/head.json</code></a></li>
	</ul>
	<p><Text of={m.log_verifyHow} /></p>
	<pre class="fields" translate="no"><code>{FIELDS}</code></pre>
	<p class="label"><Text of={m.log_example} /></p>
	<pre class="code" translate="no"><code>{VERIFY}</code></pre>
</Card>

<style>
	h2,
	p,
	ul,
	pre {
		margin: 0;
	}

	h2 {
		font-size: var(--text-lg);
		font-weight: 600;
	}

	p {
		color: var(--color-dim);
		max-width: 40rem;
	}

	.label {
		font-size: 0.875rem;
	}

	.files {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		padding: 0;
		list-style: none;
		writing-mode: horizontal-tb;
	}

	.files a {
		display: inline-block;
		padding: 0.25rem 0.5rem;
		border-radius: 0.375rem;
		background: var(--color-wash);
		color: var(--color-acc);
		text-decoration: none;
	}

	pre {
		writing-mode: horizontal-tb;
		padding: 0.875rem 1rem;
		border-radius: var(--radius-sm);
		background: var(--color-wash);
		font-family: var(--font-mono);
		font-size: 0.8125rem;
		line-height: 1.55;
		overflow-x: auto;
		tab-size: 2;
	}

	.fields {
		width: fit-content;
	}

	code {
		font-family: var(--font-mono);
	}

	/* In columns: the words stand as columns; the files and the code lie across,
	   as code is written. */
	:global(.verify.v) {
		height: 100%;
	}

	:global(.verify.v) h2 {
		font-size: 1.375rem;
		font-weight: 400;
	}

	:global(.verify.v) p {
		max-width: none;
		max-height: 100%;
		font-size: 1.0625rem;
	}

	:global(.verify.v) :global(.mongol) {
		--leading: 1.5;
		max-height: 100%;
	}

	:global(.verify.v) .files {
		flex-direction: column;
		align-self: flex-start;
	}

	:global(.verify.v) pre {
		align-self: flex-start;
		max-height: 100%;
		overflow: auto;
	}

	:global(.verify.v) .code {
		width: 38rem;
	}
</style>
