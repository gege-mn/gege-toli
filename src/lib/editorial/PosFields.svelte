<script lang="ts">
	// A word's parts of speech: its main one, and once that is said a field for what else it is.
	// Each posts under a name of its own: radios of one name would be one choice.
	import { m } from '#lib/paraglide/messages.js';
	import { posLabel } from '#lib/ui/format.ts';
	import Select from '#lib/ui/Select.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import { MOST_POS, POS, type Pos } from '#lib/words.ts';
	import { posField } from './form.ts';

	type Props = { value: Pos[]; error?: Label };

	let { value = $bindable(), error }: Props = $props();

	const PLACES = Array.from({ length: MOST_POS }, (_, i) => i);
	const poses = POS.map((p) => ({ value: p, label: posLabel(p) }));
	const none = { value: '' as const, label: m.ed_posNone };

	function set(i: number, pos: Pos | '') {
		value = [...value.slice(0, i), ...(pos === '' ? [] : [pos]), ...value.slice(i + 1)];
	}
</script>

{#each PLACES as i (i)}
	<div class={[i > value.length && 'spare']}>
		<Select
			label={i === 0 ? m.ed_fieldPos : m.ed_fieldPosAlso}
			name={posField(i)}
			options={[none, ...poses.filter((p) => p.value === value[i] || !value.includes(p.value))]}
			value={value[i] ?? ''}
			onchange={(pos: Pos | '') => set(i, pos)}
			error={i === 0 ? error : undefined}
			optional
		/>
	</div>
{/each}

<style>
	/* Without JavaScript nothing opens the next field, so all of them are there. */
	@media (scripting: enabled) {
		.spare {
			display: none;
		}
	}
</style>
