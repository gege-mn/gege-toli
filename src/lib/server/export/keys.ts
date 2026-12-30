/** Where the nightly export lives in R2: `/data/<name>` serves `export/<name>`. */
export const EXPORT_PREFIX = 'export/';
export const HEAD_KEY = `${EXPORT_PREFIX}head.json`;
/** The one file of the export that is not of `data/`: its texts have licences of their own. */
export const CHANGES_NAME = 'definitions/changes.jsonl';

/** Where the monthly snapshots live: `/dl/<path>` serves `snapshots/<path>`. */
export const SNAPSHOT_PREFIX = 'snapshots/';
export const MANIFEST_KEY = `${SNAPSHOT_PREFIX}manifest.json`;
