-- "Alice" and "alice" are one username. Accounts that already differ only by case have to be
-- renamed by hand first: renaming them here would silently change how someone signs in.
DO $$
DECLARE clashes text;
BEGIN
  SELECT string_agg(names, '; ') INTO clashes FROM (
    SELECT string_agg(username || ' (id ' || id || ')', ', ' ORDER BY id) AS names
    FROM users GROUP BY lower(username) HAVING count(*) > 1
  ) AS duplicates;
  IF clashes IS NOT NULL THEN
    RAISE EXCEPTION 'Rename these usernames, which differ only by letter case, then migrate again: %', clashes;
  END IF;
END $$;

CREATE UNIQUE INDEX users_username_lower_idx ON users (lower(username));
