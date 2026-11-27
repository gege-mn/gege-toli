<script lang="ts">
	import TextPage from '#lib/info/TextPage.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<TextPage text={data.text} path="/policy" title={m.info_policyTitle} toc />
