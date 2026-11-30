// The dictionary's days and times of day are Ulaanbaatar's, where its readers
// are. Moments are kept in UTC, so a day is never the start of an ISO time.

const PARTS = new Intl.DateTimeFormat('en-GB', {
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
	hour: '2-digit',
	minute: '2-digit',
	hourCycle: 'h23',
	timeZone: 'Asia/Ulaanbaatar'
});

/** A moment's day, `2026-11-28`, and time of day, `01:30`, in Ulaanbaatar. */
export function partsOf(at: string | Date): { day: string; time: string } {
	const parts = Object.fromEntries(
		PARTS.formatToParts(new Date(at)).map((part) => [part.type, part.value])
	);
	return {
		day: `${parts.year}-${parts.month}-${parts.day}`,
		time: `${parts.hour}:${parts.minute}`
	};
}

/** The day a moment falls on in Ulaanbaatar; a `YYYY-MM-DD` day as it is. */
export const dayOf = (at: string | Date): string =>
	typeof at === 'string' && at.length <= 10 ? at : partsOf(at).day;
