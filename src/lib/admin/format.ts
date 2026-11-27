// The site's numbers and days, and a time to the minute for the event log's
// moments, which are UTC and say so.

import { getLocale, isBichig, type Locale } from '#lib/shell/locale.ts';
import { formatDate, formatNumber, mongolianDigits } from '#lib/ui/format.ts';

export { formatDate, formatNumber, mongolianDigits };

export function formatTime(iso: string, locale: Locale = getLocale()): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return iso;
	const d = date.toISOString();
	if (isBichig(locale)) return `${formatDate(d, locale)} ${mongolianDigits(d.slice(11, 16))} UTC`;
	return (
		new Intl.DateTimeFormat(locale, {
			dateStyle: 'medium',
			timeStyle: 'short',
			hourCycle: 'h23',
			timeZone: 'UTC'
		}).format(date) + ' UTC'
	);
}
