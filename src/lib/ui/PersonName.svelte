<script lang="ts">
	// A contributor's name, as they asked to be shown: their name in the
	// page's script (bichig on the bichig site; Cyrillic or Latin across, and
	// the bichig, standing, when that is all they gave), or their number.
	import { numbered, shownName, spokenName, type FullName } from '#lib/people.ts';
	import { getLocale, isBichig, localize } from '#lib/shell/locale.ts';
	import Bichig from './Bichig.svelte';

	type Props = {
		person: { id: number; name?: FullName | null };
		/** Links to their page. */
		link?: boolean;
		class?: string;
	};

	let { person, link = false, class: className }: Props = $props();

	const locale = getLocale();
	const shown = $derived(person.name && shownName(person.name, locale));
	const twin = $derived(person.name ? spokenName(person.name, person.id) : undefined);
	const LANG = { cyrillic: 'mn-Cyrl', latin: 'mn-Latn', bichig: 'mn-Mong' } as const;
</script>

{#snippet name()}
	{#if !shown}
		<span class={['number', isBichig() && 'upright-number']}>{numbered(person.id)}</span>
	{:else if shown.script === 'bichig'}
		<Bichig text={shown.text} {twin} size="1em" />
	{:else}
		<span lang={LANG[shown.script]}>{shown.text}</span>
	{/if}
{/snippet}

{#if link}
	<a class={['person', className]} href={localize(`/u/${person.id}`)}>{@render name()}</a>
{:else}
	<span class={['person', className]}>{@render name()}</span>
{/if}

<style>
	a.person {
		color: inherit;
		font-weight: 500;
		text-decoration: none;
	}

	a.person:hover {
		color: var(--color-acc);
	}

	.number {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
</style>
