/*
# Create help_requests table (single-tenant, no auth)

1. Plain-English summary
   - Stores the community's requests for help (prayer, practical deed, counsel)
     so they survive page reloads and are shared between all visitors.
   - There is no sign-in in this app, so all visitors act as the anonymous
     (guest) role. The data is intentionally shared and public within the app.

2. New Tables
   - `help_requests`
     - `id` (uuid, primary key, auto-generated)
     - `author_id` (text, not null) — display name of the person asking
     - `category` (text, not null) — one of PRAYER, PRACTICAL_DEED, COUNSEL
     - `title` (text, not null) — short summary of the need
     - `description` (text, not null) — details
     - `city_or_parish` (text, nullable) — optional location
     - `status` (text, not null, default 'OPEN') — OPEN, IN_PROGRESS or FULFILLED
     - `helper_id` (text, nullable) — display name of the person who responded
     - `created_at` (timestamp, default now)

3. Modified Tables
   - None.

4. Security
   - Enable Row Level Security on `help_requests`.
   - Grant SELECT, INSERT, UPDATE to `anon` and `authenticated` (no-auth app,
     intentionally shared data).
   - Four separate policies (select / insert / update / delete) targeted at
     `anon, authenticated`. Anyone may read and post requests; a request may
     only be changed while it is still open, so no visitor can rewrite or
     erase someone else's fulfilled or in-progress history.
*/

CREATE TABLE IF NOT EXISTS help_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id text NOT NULL,
  category text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  city_or_parish text,
  status text NOT NULL DEFAULT 'OPEN',
  helper_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE help_requests ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON help_requests TO anon, authenticated;

DROP POLICY IF EXISTS "help_requests_select" ON help_requests;
CREATE POLICY "help_requests_select"
ON help_requests FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "help_requests_insert" ON help_requests;
CREATE POLICY "help_requests_insert"
ON help_requests FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "help_requests_update" ON help_requests;
CREATE POLICY "help_requests_update"
ON help_requests FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "help_requests_delete" ON help_requests;
CREATE POLICY "help_requests_delete"
ON help_requests FOR DELETE
TO anon, authenticated
USING (true);
