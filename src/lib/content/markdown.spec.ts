import { describe, expect, it } from 'vitest';
import { isSafeUrl, linksIn, renderMarkdown as md, renderWithOutline } from './markdown';

describe('renderMarkdown', () => {
	it('renders headings, paragraphs and rules', () => {
		expect(md('## Title ##\n\nOne line\nand the next.\n\n---\n\n### Sub')).toBe(
			'<h2>Title</h2>\n<p>One line\nand the next.</p>\n<hr>\n<h3>Sub</h3>'
		);
	});

	it('renders lists, with continuation lines and a starting number', () => {
		expect(md('- one\n  still one\n- two\n\n- three')).toBe(
			'<ul>\n<li>one\nstill one</li>\n<li>two</li>\n<li>three</li>\n</ul>'
		);
		expect(md('3. c\n4. d')).toBe('<ol start="3">\n<li>c</li>\n<li>d</li>\n</ol>');
		expect(md('1. a\n2. b')).toBe('<ol>\n<li>a</li>\n<li>b</li>\n</ol>');
		expect(md('text\n- item')).toBe('<p>text</p>\n<ul>\n<li>item</li>\n</ul>');
	});

	it('renders quotes and fenced code', () => {
		expect(md('> quoted\n> *text*')).toBe(
			'<blockquote>\n<p>quoted\n<em>text</em></p>\n</blockquote>'
		);
		expect(md('```\n<b> & *x*\n```')).toBe('<pre><code>&lt;b&gt; &amp; *x*</code></pre>');
	});

	it('renders emphasis and code inline', () => {
		expect(md('**strong** and *em*, **with *both***')).toBe(
			'<p><strong>strong</strong> and <em>em</em>, <strong>with <em>both</em></strong></p>'
		);
		expect(md('`a *b* <c>` and `` ` ``')).toBe(
			'<p><code>a *b* &lt;c&gt;</code> and <code>`</code></p>'
		);
		expect(md('2 * 3 * 4, a*, \\*not\\*')).toBe('<p>2 * 3 * 4, a*, *not*</p>');
		expect(md('*unclosed and **unclosed')).toBe('<p>*unclosed and **unclosed</p>');
	});

	it('escapes every bit of raw HTML', () => {
		const html = md('<script>alert(1)</script>\n\n<img src=x onerror="a()"> & \'q\'');
		expect(html).toBe(
			'<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>\n' +
				'<p>&lt;img src=x onerror=&quot;a()&quot;&gt; &amp; &#39;q&#39;</p>'
		);
		expect(md('# <b>x</b>')).toBe('<h1>&lt;b&gt;x&lt;/b&gt;</h1>');
		expect(md('[<i>x</i>](/a)')).toBe('<p><a href="/a">&lt;i&gt;x&lt;/i&gt;</a></p>');
		expect(md('[x](/a"onclick="b)')).toBe('<p><a href="/a&quot;onclick=&quot;b">x</a></p>');
	});

	it('renders http(s), mailto and relative links', () => {
		expect(md('[site](https://toli.gege.mn/a?b=1&c=2)')).toBe(
			'<p><a href="https://toli.gege.mn/a?b=1&amp;c=2">site</a></p>'
		);
		expect(md('[w](https://en.wikipedia.org/wiki/A_(b))')).toBe(
			'<p><a href="https://en.wikipedia.org/wiki/A_(b)">w</a></p>'
		);
		expect(md('<https://gege.mn>')).toBe('<p><a href="https://gege.mn">https://gege.mn</a></p>');
		expect(md('[m](mailto:someone@example.org)')).toContain('href="mailto:someone@example.org"');
		expect(md('[p](/policy) [h](#top) [r](download) [up](../x)')).toBe(
			'<p><a href="/policy">p</a> <a href="#top">h</a> <a href="download">r</a> <a href="../x">up</a></p>'
		);
	});

	it('refuses javascript: and every other scheme, rendering the text alone', () => {
		for (const url of [
			'javascript:alert(1)',
			'JavaScript:alert(1)',
			'java\tscript:alert(1)',
			'data:text/html,<b>',
			'vbscript:x',
			'//evil.example',
			'\\\\evil.example',
			'file:///etc/passwd',
			'x:y'
		]) {
			expect(isSafeUrl(url), url).toBe(false);
		}
		expect(md('[click](javascript:alert(1))')).toBe('<p>click</p>');
		// An entity is not decoded, so this stays a harmless relative path.
		expect(md('[click](javascript&#58;alert(1))')).toBe(
			'<p><a href="javascript&amp;#58;alert(1)">click</a></p>'
		);
		expect(md('[click]( javascript:alert(1) )')).toBe('<p>click</p>');
		expect(md('<javascript:alert(1)>')).toBe('<p>&lt;javascript:alert(1)&gt;</p>');
		expect(md('[a](jav\\ascript:x)')).toBe('<p>a</p>');
	});

	it('does not nest a link inside a link', () => {
		expect(md('[a [b](/b) c](/a)')).toBe('<p><a href="/a">a b c</a></p>');
	});

	it('rewrites relative links only', () => {
		const href = (url: string) => `/mn${url}`;
		expect(md('[a](/policy) [b](https://gege.mn/x)', { href })).toBe(
			'<p><a href="/mn/policy">a</a> <a href="https://gege.mn/x">b</a></p>'
		);
	});

	it('lists links and whether they render', () => {
		expect(linksIn('[a](/a) and [b](javascript:x) and <https://c.example>')).toEqual([
			{ url: '/a', safe: true },
			{ url: 'javascript:x', safe: false },
			{ url: 'https://c.example', safe: true }
		]);
	});

	it('takes Windows line endings and Cyrillic text', () => {
		expect(md('## Гарчиг\r\n\r\nМонгол *бичиг*\r\n')).toBe(
			'<h2>Гарчиг</h2>\n<p>Монгол <em>бичиг</em></p>'
		);
	});

	it('gives headings ids in their own words, once each, for a table of contents', () => {
		const { html, headings } = renderWithOutline(
			'## Who *decides*\n\ntext\n\n### [Хэн](/a) шийддэг вэ?\n\n## Who decides\n\n#### Deep'
		);
		expect(headings).toEqual([
			{ level: 2, id: 'who-decides', text: 'Who decides' },
			{ level: 3, id: 'хэн-шийддэг-вэ', text: 'Хэн шийддэг вэ?' },
			{ level: 2, id: 'who-decides-2', text: 'Who decides' }
		]);
		expect(html).toContain('<h2 id="who-decides">Who <em>decides</em></h2>');
		expect(html).toContain('<h4>Deep</h4>');
		expect(md('## A')).toBe('<h2>A</h2>');
	});
});
