<script lang="ts">
	// The face the script is set in, for the reader to choose: one word as each face writes it, its
	// name under it. The words are outlines (scripts/card-faces.ts), so that no page loads a face
	// only to show it. The choice is the browser's to keep, so there is none without scripts.
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { chooseFace } from '#lib/ui/spine.ts';
	import Text from '#lib/ui/Text.svelte';
	import { DEFAULT_FACE, faceInUse, FACES, type FaceId } from './faces.ts';
	import { isVertical } from './locale.ts';
	import samples from './samples.generated.json';

	const id = $props.id();
	let chosen = $state<FaceId>(DEFAULT_FACE);

	onMount(() => {
		chosen = faceInUse().id;
	});

	const across = Math.max(
		...FACES.flatMap(({ id }) => {
			const [left, , wide] = samples[id].box;
			return [-left, left + wide];
		})
	);
	const down = Math.max(...FACES.map(({ id }) => samples[id].box[3]));
</script>

<fieldset class={isVertical() ? 'v' : 'h'}>
	<legend><Text of={m.foot_face} /></legend>
	<div class="faces">
		{#each FACES as face (face.id)}
			<label>
				<input
					type="radio"
					name="{id}-face"
					value={face.id}
					bind:group={chosen}
					onchange={() => chooseFace(face.id)}
				/>
				<svg viewBox="{-across} 0 {2 * across} {down}" aria-hidden="true">
					<path d={samples[face.id].d} />
				</svg>
				<span class="name" lang="en">{face.name}</span>
			</label>
		{/each}
	</div>
</fieldset>

<style>
	/* A small shelf: the words hang from its edge, the chosen one under a bar, as on the shelf of
	   a word's neighbours. */
	fieldset {
		display: flex;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.faces {
		display: flex;
		flex: 1;
		flex-wrap: wrap;
		row-gap: 0.75rem;
		min-width: 0;
	}

	/* Beside the words, as the foot's other labels stand beside what they are of. */
	legend {
		float: left;
		width: var(--label);
		padding-right: 0.5rem;
		font-size: 0.875rem;
	}

	label {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		min-width: 4.25rem;
		padding: 0.75rem 0.5rem 0;
		border-top: 1px solid var(--color-hairline);
		color: var(--color-dim);
		cursor: pointer;
		transition: color 0.15s;
	}

	label::before {
		content: '';
		position: absolute;
		top: -2px;
		left: 50%;
		width: 2.25rem;
		height: 3px;
		background: var(--color-acc);
		translate: -50% 0;
		scale: 0 1;
		transition: scale 0.2s var(--ease-reveal);
	}

	label:hover,
	label:has(:checked) {
		color: var(--color-ink);
	}

	label:has(:checked)::before {
		scale: 1;
	}

	label:has(:checked) .name {
		color: var(--color-acc);
	}

	label:has(:focus-visible) {
		outline: 2px solid var(--color-acc);
		outline-offset: 3px;
	}

	input {
		position: absolute;
		opacity: 0;
	}

	svg {
		height: 4.5rem;
		fill: currentColor;
	}

	.name {
		font-size: 0.8125rem;
		line-height: 1.25;
		white-space: nowrap;
	}

	@media (width < 30rem) {
		.h {
			flex-direction: column;
			gap: 0.75rem;
		}

		.h legend {
			width: 100%;
		}
	}

	@media (scripting: none) {
		fieldset {
			display: none;
		}
	}
</style>
