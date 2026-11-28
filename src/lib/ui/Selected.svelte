<script lang="ts">
	// A spelling as a design tool shows the object it has selected (titem's
	// look, the family's mark): a frame with four handles, its name on a tab
	// above it, and what is `beside` it (a toolbar). With `narrowTag` the tab
	// asks for no width of its own: it takes the width of the frame and what is
	// beside it, and its name, one line always, is set smaller until it fits
	// (`--tag-em`, the width of the name in em, says how wide it is). Put it on
	// a `.dotted` canvas. A spelling only: never a person's name.
	import type { Snippet } from 'svelte';

	type Props = {
		/** The name on the tab. */
		tag: Snippet;
		/** What stands beside the frame, level with it. */
		beside?: Snippet;
		/** The example, before anything is asked: dashed and faint. */
		faint?: boolean;
		/** The tab never widens the object: a long name breaks into lines. */
		narrowTag?: boolean;
		children: Snippet;
	};

	let { tag, beside, faint = false, narrowTag = false, children }: Props = $props();
</script>

<figure class={['selected', faint && 'faint', narrowTag && 'narrow']}>
	<figcaption class="caption"><span class="tag">{@render tag()}</span></figcaption>
	<div class="row">
		<div class="frame">
			{@render children()}
			<span class="handle tl"></span><span class="handle tr"></span><span class="handle bl"
			></span><span class="handle br"></span>
		</div>
		{@render beside?.()}
	</div>
</figure>

<style>
	.selected {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 0.5rem;
		margin: 0;
	}

	.narrow .caption {
		container-type: inline-size;
	}

	.tag {
		display: inline-block;
		max-width: 100%;
		padding: 0.1875rem 0.5rem;
		border-radius: 0.375rem;
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
		font-family: var(--font-sans);
		font-size: 0.8125rem;
		font-weight: 600;
		line-height: 1.25rem;
		white-space: nowrap;
		vertical-align: top;
	}

	/* One line, made smaller until it fits; past the smallest that can be
	   read it is cut, never broken. */
	.narrow .tag {
		overflow: hidden;
		font-size: max(0.625rem, min(0.8125rem, (100cqi - 1rem) / var(--tag-em, 1)));
		text-overflow: ellipsis;
	}

	.row {
		display: flex;
		align-items: var(--beside-align, flex-end);
		gap: 1rem;
	}

	.frame {
		position: relative;
		display: flex;
		flex: none;
		padding: 0.5rem 0.375rem;
		outline: 1.5px solid var(--color-acc);
		color: var(--color-ink);
	}

	.handle {
		position: absolute;
		width: 0.5625rem;
		height: 0.5625rem;
		border: 1.5px solid var(--color-acc);
		background: var(--color-paper);
	}

	.tl {
		top: -0.3125rem;
		left: -0.3125rem;
	}

	.tr {
		top: -0.3125rem;
		right: -0.3125rem;
	}

	.bl {
		bottom: -0.3125rem;
		left: -0.3125rem;
	}

	.br {
		right: -0.3125rem;
		bottom: -0.3125rem;
	}

	.faint .frame {
		outline-style: dashed;
		outline-color: color-mix(in srgb, var(--color-acc) 45%, transparent);
		/* Opaque: where the strokes of a letter overlap, a see-through ink
		   would show darker. */
		color: color-mix(in srgb, var(--color-ink) 22%, var(--color-paper));
	}

	.faint .tag {
		background: color-mix(in srgb, var(--color-acc) 45%, transparent);
	}

	.faint .handle {
		display: none;
	}
</style>
