import { Ray, RayError, type FetchLike } from '@gege-mn/ray';
import { m } from '../../paraglide/messages.js';
import { isDevelopment } from './origin.ts';

export const SIGNIN_MINUTES = 15;

export interface MailEnv {
	ORIGIN: string;
	RAY_API_KEY?: string;
	/** The Ray channel config (an SES or SMTP email channel) the link goes out through. */
	RAY_EMAIL_CHANNEL_ID?: string;
	MAIL_FROM?: string;
}

export type MailLocale = 'mn-MN' | 'en';

/** The language of the mail: Cyrillic for bichig visitors too, since mail clients cannot set bichig vertically. */
export const mailLocale = (locale: string): MailLocale => (locale === 'en' ? 'en' : 'mn-MN');

interface Text {
	site: string;
	subject: string;
	lead: string;
	button: string;
	once: string;
	ignore: string;
}

const text = (locale: MailLocale): Text => {
	const o = { locale };
	return {
		site: m.siteName({}, o),
		subject: m.mail_subject({}, o),
		lead: m.mail_lead({}, o),
		button: m.signIn({}, o),
		once: m.account_linkOnce({}, o),
		ignore: m.mail_ignore({}, o)
	};
};

const escapeHtml = (s: string) =>
	s
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');

interface Layout {
	locale: MailLocale;
	site: string;
	subject: string;
	lead: string;
	/** The button and the link under it, if the mail has one. */
	button?: { label: string; href: string };
	notes: string[];
	host: string;
}

function mailHtml({ locale, site, subject, lead, button, notes, host }: Layout): string {
	const font = "-apple-system,'Segoe UI',Roboto,Arial,sans-serif";
	const action = button
		? `<tr><td style="padding:0 28px 24px;"><a href="${escapeHtml(button.href)}" style="display:inline-block;padding:12px 24px;border-radius:6px;background:#1d1b18;color:#ffffff;font:600 16px/1 ${font};text-decoration:none;">${escapeHtml(button.label)}</a></td></tr>
`
		: '';
	const link = button
		? `<tr><td style="padding:0 28px 28px;font:12px/1.5 ${font};color:#78716c;word-break:break-all;">${escapeHtml(button.href)}</td></tr>
`
		: '';
	return `<!doctype html>
<html lang="${locale}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#f6f4ef;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f4ef;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:8px;">
<tr><td style="padding:28px 28px 8px;font:600 18px/1.3 ${font};color:#1d1b18;">${escapeHtml(site)}</td></tr>
<tr><td style="padding:8px 28px 20px;font:16px/1.5 ${font};color:#1d1b18;">${escapeHtml(lead)}</td></tr>
${action}<tr><td style="padding:0 28px 24px;font:14px/1.5 ${font};color:#57534e;">${notes.map(escapeHtml).join(' ')}</td></tr>
${link}</table>
<p style="margin:16px 0 0;font:12px/1.5 ${font};color:#78716c;">${escapeHtml(host)}</p>
</td></tr>
</table>
</body>
</html>`;
}

export function signInMail(link: string, locale: MailLocale, origin: string) {
	// Ray renders inline content as Mustache; the text has no braces, and the link must not bring any.
	if (/[{}]/.test(link)) throw new Error('a sign-in link has no braces');
	const t = text(locale);
	const host = new URL(origin).host;
	const bodyText = [t.lead, '', link, '', t.once, t.ignore, '', `${t.site} · ${host}`].join('\n');
	const bodyHtml = mailHtml({
		locale,
		site: t.site,
		subject: t.subject,
		lead: t.lead,
		button: { label: t.button, href: link },
		notes: [t.once, t.ignore],
		host
	});
	return { subject: t.subject, bodyText, bodyHtml };
}

export type Notice = 'passkey-added' | 'passkey-removed';

const NOTICE = {
	'passkey-added': { subject: m.mail_passkeyAddedSubject, lead: m.mail_passkeyAddedLead },
	'passkey-removed': { subject: m.mail_passkeyRemovedSubject, lead: m.mail_passkeyRemovedLead }
} satisfies Record<Notice, { subject: unknown; lead: unknown }>;

/** The mail that tells someone a passkey was added to or removed from their account. */
export function noticeMail(notice: Notice, locale: MailLocale, origin: string) {
	const o = { locale };
	const subject = NOTICE[notice].subject({}, o);
	const lead = NOTICE[notice].lead({}, o);
	const notMe = m.mail_notMe({}, o);
	const site = m.siteName({}, o);
	const host = new URL(origin).host;
	const bodyText = [lead, '', notMe, '', `${site} · ${host}`].join('\n');
	return {
		subject,
		bodyText,
		bodyHtml: mailHtml({ locale, site, subject, lead, notes: [notMe], host })
	};
}

/** A deployed site that cannot mail: it refuses rather than write working links into its logs. */
export class MailNotSetUp extends Error {
	constructor() {
		super('Mail is not set up: RAY_API_KEY and RAY_EMAIL_CHANNEL_ID are needed');
		this.name = 'MailNotSetUp';
	}
}

/**
 * What a failed send may say in the logs: Ray's status and code, never its
 * message, which can quote the recipient's address back.
 */
export function mailFailure(e: unknown): string {
	if (e instanceof RayError) {
		return `ray ${e.status} ${e.code}${e.requestId ? ` (request ${e.requestId})` : ''}`;
	}
	if (e instanceof MailNotSetUp) return e.message;
	return e instanceof Error ? e.name : 'unknown';
}

export type MailResult = { via: 'ray'; sendId: string } | { via: 'console' };

function ray(env: MailEnv, fetchFn?: FetchLike) {
	if (!env.RAY_API_KEY || !env.RAY_EMAIL_CHANNEL_ID) throw new MailNotSetUp();
	return {
		channel: env.RAY_EMAIL_CHANNEL_ID,
		ray: new Ray(env.RAY_API_KEY, {
			timeoutMs: 10_000,
			...(fetchFn ? { fetch: fetchFn } : { fetch: (url, init) => fetch(url, init) })
		})
	};
}

const from = (env: MailEnv) => ({
	name: 'Gege Toli',
	...(env.MAIL_FROM ? { email: env.MAIL_FROM } : {})
});

/**
 * Sends a sign-in link through Ray. In development the link is printed in the
 * terminal instead. A deployed site without a key or a channel refuses rather
 * than write working links into its logs.
 */
export async function sendSignInLink(
	env: MailEnv,
	input: { email: string; link: string; tokenHash: string; locale: string },
	fetchFn?: FetchLike
): Promise<MailResult> {
	if (isDevelopment(env.ORIGIN)) {
		console.log(`\n  Sign-in link for ${input.email}:\n  ${input.link}\n`);
		return { via: 'console' };
	}
	const { ray: client, channel } = ray(env, fetchFn);
	const content = signInMail(input.link, mailLocale(input.locale), env.ORIGIN);
	const { sendId } = await client.send(
		{
			channelConfigId: channel,
			content,
			recipient: { email: input.email, from: from(env) }
		},
		{ idempotencyKey: `toli-signin-${input.tokenHash}` }
	);
	return { via: 'ray', sendId };
}

/**
 * Tells the person a passkey was added to or removed from their account, so
 * that someone holding their session cannot do it unseen. In development it is
 * printed. `key` makes a retry the same send (the passkey and what was done).
 */
export async function sendNotice(
	env: MailEnv,
	input: { email: string; notice: Notice; locale: string; key: string },
	fetchFn?: FetchLike
): Promise<MailResult> {
	const content = noticeMail(input.notice, mailLocale(input.locale), env.ORIGIN);
	if (isDevelopment(env.ORIGIN)) {
		console.log(`\n  Notice for ${input.email}: ${content.subject}\n`);
		return { via: 'console' };
	}
	const { ray: client, channel } = ray(env, fetchFn);
	const { sendId } = await client.send(
		{ channelConfigId: channel, content, recipient: { email: input.email, from: from(env) } },
		{ idempotencyKey: `toli-notice-${input.key}` }
	);
	return { via: 'ray', sendId };
}
