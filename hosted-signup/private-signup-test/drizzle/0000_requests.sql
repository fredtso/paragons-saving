CREATE TABLE signup_requests (
  scope TEXT NOT NULL,
  email TEXT NOT NULL,
  receipt TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK(status IN ('pending_approval','approved','declined')),
  PRIMARY KEY (scope,email)
);
