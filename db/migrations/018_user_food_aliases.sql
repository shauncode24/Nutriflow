-- Wording a person typed for a food is theirs until a second person produces the same one.
CREATE TABLE user_food_aliases (
  food_id integer NOT NULL REFERENCES foods(id) ON DELETE CASCADE,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  alias text NOT NULL,
  PRIMARY KEY (food_id, alias, user_id)
);

CREATE INDEX user_food_aliases_user_idx ON user_food_aliases (user_id);

-- Shared wording gathered so far came from single users, so it cannot be trusted.
UPDATE foods SET user_aliases = '{}' WHERE user_aliases <> '{}';
