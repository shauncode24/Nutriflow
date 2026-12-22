-- Raised on sign-out and password change, which ends every cookie issued before.
ALTER TABLE users ADD COLUMN token_version integer NOT NULL DEFAULT 0;
