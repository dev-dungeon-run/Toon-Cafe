ALTER TABLE users
  ADD COLUMN username VARCHAR(30),
  ADD COLUMN bio VARCHAR(160) NOT NULL DEFAULT '',
  ADD COLUMN avatar_key VARCHAR(20) NOT NULL DEFAULT 'coffee';

WITH username_bases AS (
  SELECT
    id,
    COALESCE(
      NULLIF(trim(both '_' FROM lower(regexp_replace(display_name, '[^A-Za-z0-9]+', '_', 'g'))), ''),
      'toonfan'
    ) AS base
  FROM users
)
UPDATE users
SET username = left(username_bases.base, 21) || '_' || left(replace(users.id::text, '-', ''), 8)
FROM username_bases
WHERE users.id = username_bases.id;

ALTER TABLE users
  ALTER COLUMN username SET NOT NULL,
  ADD CONSTRAINT users_avatar_key_valid CHECK (avatar_key IN ('coffee', 'star', 'cat', 'ghost', 'alien', 'berry'));

CREATE UNIQUE INDEX users_username_lower_unique ON users (LOWER(username));
