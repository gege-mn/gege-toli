import { Ray, type FetchLike } from '@gege-mn/ray';
import { isLocalOrigin } from './origin.ts';

export const SIGNIN_MINUTES = 15;

export interface MailEnv {
	ORIGIN: string;
	RAY_API_KEY?: string;
	/** The Ray channel config (an SES or SMTP email channel) the link goes out through. */
	RAY_EMAIL_CHANNEL?: string;
	MAIL_FROM?: string;
}

export type MailLocale = 'mn-MN' | 'en';

/** The language of the mail: Cyrillic for bichig visitors too, since mail clients cannot set bichig vertically. */
export const mailLocale = (locale: string): MailLocale => (locale === 'en' ? 'en' : 'mn-MN');

interface Text {
	subject: string;
	lead: string;
	button: string;
	once: string;
	ignore: string;
}

const TEXT: Record<MailLocale, Text> = {
	'mn-MN': {
		subject: 'Gege Toli: нэвтрэх холбоос',
		lead: 'Доорх холбоосоор Gege Toli руу нэвтэрнэ үү.',
		button: 'Нэвтрэх',
		once: `Холбоос ${SIGNIN_MINUTES} минутын дотор ганц л удаа ажиллана.`,
		ignore: 'Нэвтрэхийг хүсээгүй бол юу ч хийх хэрэггүй.'
	},
	en: {
		subject: 'Your sign-in link for Gege Toli',
		lead: 'Open this link to sign in to Gege Toli.',
		button: 'Sign in',
		once: `It works once, within ${SIGNIN_MINUTES} minutes.`,
		ignore: 'If you did not ask to sign in, you need not do anything.'
	}
};

const escapeHtml = (s: string) =>
	s
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');

export function signInMail(link: string, locale: MailLocale, origin: string) {
	// Ray renders inline content as Mustache; the text has no braces, and the link must not bring any.
	if (/[{}]/.test(link)) throw new Error('a sign-in link has no braces');
	const t = TEXT[locale];
	const host = new URL(origin).host;
	const bodyText = [t.lead, '', link, '', t.once, t.ignore, '', `Gege Toli · ${host}`].join('\n');
	const href = escapeHtml(link);
	const bodyHtml = `<!doctype html>
<html lang="${locale}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><title>${escapeHtml(t.subject)}</title></head>
<body style="margin:0;padding:0;background:#f6f4ef;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f4ef;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:8px;">
<tr><td style="padding:28px 28px 8px;font:600 18px/1.3 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#1d1b18;">Gege Toli</td></tr>
<tr><td style="padding:8px 28px 20px;font:16px/1.5 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#1d1b18;">${escapeHtml(t.lead)}</td></tr>
<tr><td style="padding:0 28px 24px;"><a href="${href}" style="display:inline-block;padding:12px 24px;border-radius:6px;background:#1d1b18;color:#ffffff;font:600 16px/1 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;text-decoration:none;">${escapeHtml(t.button)}</a></td></tr>
<tr><td style="padding:0 28px 24px;font:14px/1.5 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#57534e;">${escapeHtml(t.once)} ${escapeHtml(t.ignore)}</td></tr>
<tr><td style="padding:0 28px 28px;font:12px/1.5 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#78716c;word-break:break-all;">${href}</td></tr>
</table>
<p style="margin:16px 0 0;font:12px/1.5 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#78716c;">${escapeHtml(host)}</p>
</td></tr>
</table>
</body>
</html>`;
	return { subject: t.subject, bodyText, bodyHtml };
}

export type MailResult = { via: 'ray'; sendId: string } | { via: 'console' };

/**
 * Sends a sign-in link through Ray. On this machine the link is printed in the
 * terminal instead. A deployed site without a key or a channel refuses rather
 * than write working links into its logs.
 */
export async function sendSignInLink(
	env: MailEnv,
	input: { email: string; link: string; tokenHash: string; locale: string },
	fetchFn?: FetchLike
): Promise<MailResult> {
	const local = isLocalOrigin(env.ORIGIN);
	if (local) {
		console.log(`\n  Sign-in link for ${input.email}:\n  ${input.link}\n`);
		return { via: 'console' };
	}
	if (!env.RAY_API_KEY || !env.RAY_EMAIL_CHANNEL) {
		throw new Error('Mail is not set up: RAY_API_KEY and RAY_EMAIL_CHANNEL are needed');
	}
	const ray = new Ray(env.RAY_API_KEY, {
		timeoutMs: 10_000,
		...(fetchFn ? { fetch: fetchFn } : { fetch: (url, init) => fetch(url, init) })
	});
	const content = signInMail(input.link, mailLocale(input.locale), env.ORIGIN);
	const { sendId } = await ray.send(
		{
			channelConfigId: env.RAY_EMAIL_CHANNEL,
			content,
			recipient: {
				email: input.email,
				from: { name: 'Gege Toli', ...(env.MAIL_FROM ? { email: env.MAIL_FROM } : {}) }
			}
		},
		{ idempotencyKey: `toli-signin-${input.tokenHash}` }
	);
	return { via: 'ray', sendId };
}
