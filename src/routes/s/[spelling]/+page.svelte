<script lang="ts">
	// A spelling that names several entries: words written alike, each an entry of its own.
	import { m } from '#lib/paraglide/messages.js';
	import Found from '#lib/shelf/Found.svelte';
	import { formatCount } from '#lib/shell/numbers.ts';
	import { nameText } from '#lib/ui/format.ts';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { say } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Seo
	title={`${data.spelling} · ${m.seoSpellingTitle()}`}
	bgTitle={[...new Set(data.hits.map((hit) => hit.bichig))].join(' ')}
	path={`/s/${encodeURIComponent(data.spelling)}`}
	index={false}
/>

<Page title={say(m.spelling_whichHint, { count: formatCount(data.hits.length) })} quiet>
	<Found
		words={data.hits.map((hit) => ({
			id: hit.id,
			bichig: hit.bichig,
			roman: hit.roman,
			caption: hit.cyrillic.join('; '),
			under: hit.gist ?? (hit.names && nameText(hit.names[0]))
		}))}
	/>
</Page>
