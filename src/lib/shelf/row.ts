/** A word to go to, as it stands beside others. */
export interface RowWord {
	id: number;
	bichig: string;
	caption: string;
	/** A line under it: a meaning, what a name names, how many bear it. */
	under?: string;
	/** A spelling found wrong. */
	wrong?: boolean;
}
