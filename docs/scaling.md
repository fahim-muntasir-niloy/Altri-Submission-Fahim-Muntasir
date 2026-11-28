# Supporting 1,000 companies

A design, not built. The app runs one seeded company today.

1,000 companies × ~20 teams × ~10 people is about 200,000 users and ~10 million score rows a year. One well-indexed Postgres handles that. The hard part isn't load: it's making sure no company ever sees another's data, even when the app code has a bug. That takes two things together: a multi-tenant data model, and row-level security (RLS) enforcing it in the database.

## 1. Tenancy model: shared database, shared schema, `company_id` on every row

| Option | At 1,000 tenants |
|---|---|
| A database per company | 1,000 databases to migrate, pool and back up. Strong isolation, heavy to run. |
| A schema per company | 1,000 copies of every table, every migration run 1,000 times, and a `search_path` per connection. |
| **Shared schema + `company_id` + RLS** | One schema, one migration. Isolation comes from RLS. **Chosen.** |

A single tenant key also keeps the door open: one very large company can later be moved to its own database by copying its `company_id` rows.

**`company_id` on every tenant table, not reached through joins.** Today `team` and `app_user` have it. Six tables (`issue`, `todo`, `rock`, `measurable`, `meeting`, `membership`) have only `team_id`, and five child tables (`score`, `milestone`, `meeting_attendee`, `meeting_rating`, `meeting_summary`) have no tenant key at all.

- **Why every table:** each RLS policy then becomes one equality check on an indexed column, with no joins.
- **Keeping it consistent:** composite FKs such as `(team_id, company_id) → team(id, company_id)` stop a row from claiming a different company than its parent. It's the same trick the schema already uses to keep links within one team.
- **Migration:** add the column as nullable, backfill it from the parent, then make it `NOT NULL` and add the FK.

## 2. Row-level security

On every table with `company_id`:

```sql
ALTER TABLE issue ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON issue
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));
```

- **Roles:** the app connects as `app_rw`, which is not a superuser, has `NOBYPASSRLS` and doesn't own the tables. Migrations run as the owner role. `FORCE` applies the policy to the owner as well.
- **Tenant context per request:** once the token is resolved to a user, the request's transaction runs `SELECT set_config('app.company_id', :company_id, true)`. The setting is local to the transaction, so it's safe with PgBouncer in transaction mode, and it can't leak to the next request on the same connection.
- **Fails closed:** with no context set, `current_setting(…, true)` is `NULL`, so every policy matches nothing. A forgotten setting gives empty results, not another company's data.
- **`WITH CHECK`** also blocks writes: an insert or update can't put a row into another company.

**Paths that need care:**
- **Sign-in** happens before the company is known. Look the user up through one narrow `SECURITY DEFINER` function (by id or email), not by giving the app role cross-company reads.
- **The meeting hub** loads state in its own session for each event. The event payload carries `company_id`, so the hub sets the context too. The `LISTEN` connection reads no tenant tables.
- **The seed, the rules report and other admin commands** run as a separate role that can bypass RLS, always with an explicit company filter. The rules report becomes one report per company.

## 3. What stays in the app

RLS draws the company line. Inside a company, `TeamAccess` keeps handling team membership and roles (Observers read only, Admins see every team). Two app changes are needed:

- **Limit Admins to their own company:** `resolve_team_access` currently lets an Admin open any team.
- **A time zone per company:** `company.timezone` exists, but `rules/weeks.py` uses one constant. Pass the company's zone into the rule functions.

Team-level RLS is possible too (a policy on team membership per user), but it puts role logic in SQL. One hard boundary in the database plus team rules in tested app code is the better split.

## 4. Proving it

- **Cross-company tests:** connect as `app_rw` with company A's context, and assert that every tenant table returns no rows from company B and refuses writes into B.
- **No context, no data:** assert that every tenant table returns nothing when no company is set.
- **A test that catches new tables:** read the catalog and fail if any table with `company_id` lacks RLS, `FORCE`, or a policy. A table added later can't skip isolation by accident.
- **Keep the existing API tests**, and add a cross-company version of each cross-team test.

## 5. Later, if traffic grows

- **Real-time fan-out:** one `team_events` channel sends every event to every backend process. That's fine for hundreds of live meetings. Past that, move to Redis pub/sub or route sockets by meeting.
- **Indexes lead with `company_id`**, then a read replica for the Scorecard grid and the reports.
- **Real sign-in:** SSO per company, tokens that expire, httpOnly cookies, rate limits per company.
- **Partition** `score` and `todo` by company only if indexes stop being enough.
