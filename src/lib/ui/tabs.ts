/** What a tab panel needs to belong to its tab in a `Tabs` set. */
export const panel = (id: string, value: string, current: string) => ({
	id: `${id}-panel-${value}`,
	role: 'tabpanel' as const,
	'aria-labelledby': `${id}-tab-${value}`,
	hidden: value !== current,
	tabindex: 0
});
