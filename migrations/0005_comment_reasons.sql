-- Why a reviewer hid a comment, or showed it again: shown to reviewers beside it.
ALTER TABLE comments ADD COLUMN hidden_reason TEXT;
