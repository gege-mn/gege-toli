<script lang="ts">
	// A contributor, by name in the page's script, linked to their page. Someone
	// shown by their number, or whose name is not written in this script, is
	// shown by their number.
	import { fullName, type Contributor } from '#lib/contributors.ts';
	import { getLocale, isBichig, isVertical, localize } from '#lib/shell/locale.ts';
	import { numbered } from '#lib/shell/account.ts';
	import Bichig from './Bichig.svelte';

	type Props = {
		person: { id: number; name: Contributor['name'] | null };
		link?: boolean;
		class?: string;
	};

	let { person, link = true, class: className }: Props = $props();

	const locale = getLocale();
	const vertical = isVertical(locale);

	const across = $derived.by(() => {
		const name = person.name;
		if (!name) return undefined;
		const order = locale === 'en' ? [name.latin, name.cyrillic] : [name.cyrillic, name.latin];
		const found = order.find((n) => n !== undefined);
		return found && fullName(found);
	});
	const script = $derived(
		isBichig(locale) && person.name ? fullName(person.name.bichig) : undefined
	);
	const twin = $derived(across ?? numbered(person.id));
</script>

{#snippet shown()}
	{#if script}<Bichig text={script} {twin} size="1em" />{:else if across}<span
			lang={locale === 'en' && person.name?.latin ? 'en' : 'mn-Cyrl'}
		>
			{across}
		</span>{:else}<span class={['number', vertical && 'upright-number']}>
			{numbered(person.id)}
		</span>{/if}
{/snippet}

{#if link}
	<a class={['person', className]} href={localize(`/u/${person.id}`)}>{@render shown()}</a>
{:else}
	<span class={['person', className]}>{@render shown()}</span>
{/if}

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

	.number {
		font-variant-numeric: tabular-nums;
	}
</style>
