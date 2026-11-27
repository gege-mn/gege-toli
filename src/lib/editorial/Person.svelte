<script lang="ts">
	// A person a suggestion names, out of the people its page was given, linked to their page.
	import PersonName from '#lib/ui/PersonName.svelte';
	import type { PersonView } from './types.ts';

	type Props = { id: number; people: Record<number, PersonView> };

	let { id, people }: Props = $props();
</script>

<PersonName person={people[id] ?? { id, name: null }} link class="person" />

<style>
	:global(a.person) {
		color: inherit;
		font-weight: 500;
		text-decoration: none;
	}

	:global(a.person:hover) {
		color: var(--color-acc);
	}
</style>
