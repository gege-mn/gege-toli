import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { renderIn, snippet } from '#lib/testing/render.ts';
import { STATUSES } from '#lib/words.ts';
import Badge from './Badge.svelte';
import Bichig from './Bichig.svelte';
import Button from './Button.svelte';
import Card from './Card.svelte';
import Checkbox from './Checkbox.svelte';
import Dialog from './Dialog.svelte';
import { statusLabel } from './format.ts';
import EmptyState from './EmptyState.svelte';
import Icon from './Icon.svelte';
import { ICONS, type IconName } from './icons.ts';
import Notice from './Notice.svelte';
import Pagination from './Pagination.svelte';
import { pageItems } from './pagination.ts';
import Select from './Select.svelte';
import StatusBadge from './StatusBadge.svelte';
import TextArea from './TextArea.svelte';
import TextField from './TextField.svelte';
import Text from './Text.svelte';
import { say, spoken } from './words.ts';

/** What the bichig site shows for a message, and what a screen reader is given. */
const bichig = (message: () => string) => message.call(null);

describe('words in each mode', () => {
	it('are bichig hidden from screen readers, with a Cyrillic twin, on the bichig site', () => {
		const { body } = renderIn('mn-Mong', Text, { of: m.close });
		expect(body).toContain(
			`aria-hidden="true">${bichig(() => m.close({}, { locale: 'mn-Mong' }))}</span>`
		);
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Хаах</span>');
		expect(body).toContain('mongol');
	});

	it('are plain text across', () => {
		expect(renderIn('en', Text, { of: m.close }).body).toBe('Close');
		expect(renderIn('mn-MN', Text, { of: m.close }).body).toBe('Хаах');
	});

	it('say messages with inputs, and data as it is', () => {
		renderIn('mn-Mong', Text, { of: 'x' });
		expect(say(m.pageNumber, { page: 3 })).toEqual({
			text: m.pageNumber({ page: 3 }, { locale: 'mn-Mong' }),
			twin: 'Хуудас 3'
		});
		expect(spoken('Батболд')).toBe('Батболд');
		renderIn('en', Text, { of: 'x' });
		expect(say(m.pageNumber, { page: 3 })).toBe('Page 3');
	});
});

describe('Bichig', () => {
	it('stands in its column in either mode, and gives screen readers its twin', () => {
		for (const locale of ['mn-Mong', 'en'] as const) {
			const { body } = renderIn(locale, Bichig, { text: '\u182A\u1820', twin: 'ба' });
			expect(body).toMatch(/class="mongol bichig[^"]*"/);
			expect(body).toContain('lang="mn-Mong"');
			expect(body).toContain('aria-hidden="true"');
			expect(body).toContain('<span class="vh" lang="mn-Cyrl">ба</span>');
		}
	});

	it('is read as it is without a twin, and draws a hyphen on the spine', () => {
		const { body } = renderIn('en', Bichig, { text: '\u182A\u1820-\u182A\u1820' });
		expect(body).not.toContain('aria-hidden');
		expect(body).toContain('<span class="hyphen');
		// What is copied is the spelling as stored.
		expect(body.replace(/<[^>]+>/g, '')).toBe('\u182A\u1820-\u182A\u1820');
	});
});

describe('Button', () => {
	it('stands upright on the bichig site and lies across elsewhere', () => {
		const v = renderIn('mn-Mong', Button, { label: m.signIn, variant: 'primary' }).body;
		expect(v).toMatch(/<button class="button primary md upright/);
		expect(v).toContain('type="button"');
		expect(v).toContain('Нэвтрэх');
		const h = renderIn('en', Button, { label: m.signIn }).body;
		expect(h).not.toContain('upright');
		expect(h).toContain('Sign in');
	});

	it('is a link with an href, and named by its label when only its icon shows', () => {
		const link = renderIn('en', Button, {
			label: m.close,
			href: '/en',
			icon: 'close',
			iconOnly: true
		});
		expect(link.body).toMatch(/^<a [^>]*href="\/en"/);
		expect(link.body).toContain('aria-label="Close"');
		expect(link.body).toContain('title="Close"');
		const v = renderIn('mn-Mong', Button, { label: m.close, icon: 'close', iconOnly: true });
		expect(v.body).toContain('aria-label="Хаах"');
		// No Cyrillic tooltip over the bichig site.
		expect(v.body).not.toContain('title=');
	});

	it('cannot be pressed while busy or disabled', () => {
		const busy = renderIn('en', Button, { label: m.close, busy: true, type: 'submit' }).body;
		expect(busy).toContain('disabled');
		expect(busy).toContain('aria-busy="true"');
		expect(busy).toContain('type="submit"');
		const off = renderIn('en', Button, { label: m.close, href: '/en', disabled: true }).body;
		expect(off).toMatch(/^<button/);
	});
});

describe('the form controls', () => {
	it('tie the label, the hint and the error to the control', () => {
		const { body } = renderIn('en', TextField, {
			label: 'Email',
			name: 'email',
			type: 'email',
			id: 'mail',
			hint: 'We send a link',
			error: 'Not an address',
			optional: true
		});
		expect(body).toContain('<label class="label');
		expect(body).toContain('for="mail"');
		expect(body).toContain('id="mail"');
		expect(body).toContain('aria-describedby="mail-hint mail-error"');
		expect(body).toContain('aria-invalid="true"');
		expect(body).toContain('type="email"');
		expect(body).toContain('optional');
		expect(renderIn('mn-Mong', TextField, { label: m.account }).body).toContain('field upright');
	});

	it('write bichig in columns in a text area, in either mode', () => {
		for (const locale of ['mn-Mong', 'en'] as const) {
			const { body } = renderIn(locale, TextArea, { label: m.scriptName, script: 'bichig' });
			expect(body).toMatch(/<textarea[^>]*class="area mongol/);
			expect(body).toContain('lang="mn-Mong"');
			expect(body).toContain('height: 14rem');
		}
		expect(renderIn('en', TextArea, { label: 'Note', rows: 6 }).body).toContain('rows="6"');
	});

	it('choose from a select across, and from radios standing as columns in bichig', () => {
		const options = [
			{ value: 'ruled', label: statusLabel('ruled') },
			{ value: 'proposed', label: statusLabel('proposed') }
		] as const;
		const h = renderIn('en', Select, {
			label: 'Status',
			options,
			value: 'proposed',
			name: 's'
		}).body;
		expect(h).toContain('<select');
		expect(h).toContain('name="s"');
		expect(h).toMatch(/<option value="proposed" selected[^>]*>\s*Proposed/);
		const v = renderIn('mn-Mong', Select, {
			label: m.navLabel,
			options,
			value: 'ruled',
			name: 's'
		}).body;
		expect(v).not.toContain('<select');
		expect(v).toContain('<fieldset');
		expect(v.match(/type="radio"/g)).toHaveLength(2);
		expect(v).toMatch(/value="ruled" checked/);
	});

	it('tick a checkbox', () => {
		const { body } = renderIn('en', Checkbox, { label: 'I agree', checked: true, name: 'terms' });
		expect(body).toContain('type="checkbox"');
		expect(body).toContain('checked');
		expect(body).toContain('name="terms"');
		expect(renderIn('mn-Mong', Checkbox, { label: m.account }).body).toContain('checkbox upright');
	});
});

describe('the status of an entry', () => {
	it('has a colour, a shape and a word of its own for each status', () => {
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const looks = STATUSES.map((status) => renderIn(locale, StatusBadge, { status }).body);
			expect(
				new Set(
					looks.map((b) =>
						b
							.match(/class="badge (\w+) (\w+)/)
							?.slice(1)
							.join()
					)
				)
			).toHaveProperty('size', 4);
			expect(new Set(looks.map((b) => b.match(/<svg[\s\S]*?<\/svg>/)?.[0]))).toHaveProperty(
				'size',
				4
			);
		}
		const en = STATUSES.map((status) => renderIn('en', StatusBadge, { status }).body);
		expect(en.map((b) => b.replace(/<[^>]+>/g, '').trim())).toEqual([
			'Ruled',
			'Proposed',
			'Unreviewed',
			'Rejected'
		]);
		const v = renderIn('mn-Mong', StatusBadge, { status: 'ruled' }).body;
		expect(v).toContain('Шийдсэн');
		expect(v).toContain('upright');
	});

	it('is a badge that can carry a count, upright in either mode', () => {
		const { body } = renderIn('mn-Mong', Badge, {
			label: m.navSuggestions,
			tone: 'accent',
			count: 12
		});
		expect(body).toContain('<span class="count figure');
		expect(body).toContain('>12</span>');
	});
});

describe('the surfaces', () => {
	it('make a card a link when it has an address', () => {
		const card = renderIn('en', Card, { href: '/en/w/5', children: snippet('<p>x</p>') }).body;
		expect(card).toMatch(/<a class="card plain pad-md link[^"]*" href="\/en\/w\/5"/);
		const plain = renderIn('mn-Mong', Card, { as: 'section', children: snippet('<p>x</p>') }).body;
		expect(plain).toMatch(/^<section class="card plain pad-md upright/);
	});

	it('name a dialog by its title, with a button that closes it', () => {
		const { body } = renderIn('en', Dialog, { title: 'Delete it?', children: snippet('<p>x</p>') });
		expect(body).toMatch(/<dialog [^>]*aria-labelledby="([^"]+)-title"/);
		expect(body).toMatch(/<h2 id="[^"]+-title"[^>]*>Delete it\?<\/h2>/);
		expect(body).toContain('aria-label="Close"');
		expect(
			renderIn('mn-Mong', Dialog, { title: m.close, children: snippet('<p>x</p>') }).body
		).toContain('upright');
	});

	it('announce an error as it appears, and other notices only when asked', () => {
		expect(renderIn('en', Notice, { tone: 'error', text: 'No' }).body).toContain('role="alert"');
		expect(renderIn('en', Notice, { tone: 'info', text: 'Hi' }).body).not.toContain('role=');
		expect(renderIn('en', Notice, { tone: 'success', text: 'Done', live: true }).body).toContain(
			'role="status"'
		);
		for (const tone of ['info', 'success', 'warning', 'error'] as const) {
			expect(renderIn('mn-Mong', Notice, { tone, title: m.pageError }).body).toContain(
				`notice ${tone} upright`
			);
		}
	});

	it('say what an empty list means and what to do', () => {
		const { body } = renderIn('en', EmptyState, {
			title: 'Nothing yet',
			text: 'Suggest the first word',
			action: snippet('<a href="/en/new">New</a>')
		});
		expect(body).toContain('Nothing yet');
		expect(body).toContain('Suggest the first word');
		expect(body).toContain('href="/en/new"');
	});

	it('are one quiet line when asked, with no frame', () => {
		const props = { title: m.close, text: m.footerData, icon: 'done' as const, quiet: true };
		const en = renderIn('en', EmptyState, props).body;
		expect(en).toMatch(/^<p class="quiet/);
		expect(en).not.toContain('class="empty');
		expect(en).toContain('Close');
		expect(en).toContain('Data');
		expect(renderIn('mn-Mong', EmptyState, props).body).toContain('quiet-v');
	});
});

describe('the pagination', () => {
	it('shows the first, the last and the pages around this one, never more than seven', () => {
		expect(pageItems(1, 1)).toEqual([1]);
		expect(pageItems(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
		expect(pageItems(1, 20)).toEqual([1, 2, 3, 4, 5, null, 20]);
		expect(pageItems(10, 20)).toEqual([1, null, 9, 10, 11, null, 20]);
		expect(pageItems(20, 20)).toEqual([1, null, 16, 17, 18, 19, 20]);
		for (let pages = 1; pages < 40; pages++) {
			for (let page = 1; page <= pages; page++) {
				const items = pageItems(page, pages);
				expect(items.length).toBeLessThanOrEqual(7);
				expect(items).toContain(page);
			}
		}
	});

	it('links each page, marks this one, and is not there for a single page', () => {
		const href = (n: number) => `/en/changes?page=${n}`;
		const { body } = renderIn('en', Pagination, { page: 2, pages: 9, href });
		expect(body).toContain('<nav class="pagination');
		expect(body).toContain('aria-label="Pages"');
		expect(body).toMatch(/href="\/en\/changes\?page=1" rel="prev"/);
		expect(body).toMatch(/href="\/en\/changes\?page=3" rel="next"/);
		expect(body).toMatch(/href="\/en\/changes\?page=2" aria-current="page" aria-label="Page 2"/);
		expect(renderIn('en', Pagination, { page: 1, pages: 1, href }).body).not.toContain('<nav');
		expect(renderIn('mn-Mong', Pagination, { page: 1, pages: 3, href }).body).toContain(
			'aria-label="Хуудас 1"'
		);
	});
});

describe('the icons', () => {
	it('draw every name, hidden from screen readers', () => {
		for (const name of Object.keys(ICONS) as IconName[]) {
			const { body } = renderIn('en', Icon, { name });
			expect(body, name).toContain('aria-hidden="true"');
			expect(body, name).toMatch(/<path d="[Mm]/);
		}
	});
});

describe('the quiet select', () => {
	const options = [
		{ value: 'a', label: m.close },
		{ value: 'b', label: m.footerData }
	] as const;

	it('sets its choices on no ground in the bichig site, and is the plain select across', () => {
		const v = renderIn('mn-Mong', Select, {
			label: m.close,
			options,
			value: 'a',
			quiet: true
		}).body;
		expect(v).toMatch(/class="choices[^"]* quiet/);
		expect(renderIn('mn-Mong', Select, { label: m.close, options, value: 'a' }).body).not.toMatch(
			/class="choices[^"]* quiet/
		);
		expect(
			renderIn('en', Select, { label: m.close, options, value: 'a', quiet: true }).body
		).toContain('<select');
	});
});
