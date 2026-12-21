CREATE TABLE membership (
  account TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','approved','declined')),
  submitted TEXT NOT NULL,
  decided TEXT
);
--> statement-breakpoint
CREATE INDEX membership_queue ON membership(status,submitted);
