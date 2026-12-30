<script lang="ts">
	// The ways to put a meaning right and to add one, for whoever reads the word: one to each
	// definition it has, named by what that says first where there are several.
	import type { Definition } from '#lib/definitions.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { localize } from '#lib/shell/locale.ts';
	import Text from '#lib/ui/Text.svelte';
	import { nameOf } from './senses.ts';

	type Props = { id: number; definitions: readonly Pick<Definition, 'n' | 'senses'>[] };

	let { id, definitions }: Props = $props();

	const first = ({ senses }: Props['definitions'][number]) =>
		nameOf(senses.find(({ text }) => text !== '')?.text ?? senses[0]?.phrases?.[0].text ?? '');
</script>

{#each definitions as definition (definition.n)}
	<a href={localize(`/w/${id}/meaning?n=${definition.n}`)}>
		<Text of={m.entry_changeMeaning} />{#if definitions.length > 1}<span lang="mn-Cyrl">
				{first(definition)}
			</span>{/if}
	</a>
{/each}
<a href={localize(`/w/${id}/meaning`)}><Text of={m.entry_addMeaning} /></a>
