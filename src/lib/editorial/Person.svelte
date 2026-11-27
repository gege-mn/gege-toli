<script lang="ts">
	// A person named on a page, linked to their contributions: by name in the page's script, or
	// by number. A bichig name stands in its column, with the Cyrillic for screen readers.
	import { localize } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import type { PersonView } from './types.ts';
	import { personWords } from './words.ts';

	type Props = { id: number; people: Record<number, PersonView>; link?: boolean };

	let { id, people, link = true }: Props = $props();

	const w = $derived(personWords(people[id], id));
</script>

{#snippet name()}
	{#if typeof w === 'string'}<span class="name">{w}</span>{:else}<Bichig
			text={w.text}
			twin={w.twin}
			size="1.0625rem"
		/>{/if}
{/snippet}

{#if link}<a class="person" href={localize(`/u/${id}`)}>{@render name()}</a>{:else}<span
		class="person">{@render name()}</span
	>{/if}

<style>
	.person {
		color: inherit;
		font-weight: 500;
	}

	a.person {
		text-decoration: none;
	}

	a.person:hover {
		color: var(--color-acc);
	}
</style>
