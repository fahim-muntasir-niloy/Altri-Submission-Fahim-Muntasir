# Supporting 1,000 companies

A sketch, not built. The app runs one seeded company today.

## The load is small; isolation is the real work

- **Sizing:** 1,000 companies × ~20 teams × ~10 people is about 200,000 users. With ~10 Measurables per team, that's ~10 million score rows a year, and only a few hundred meetings live at a weekly peak. One well-indexed Postgres primary handles this, so data volume isn't the problem.
- **The real risk is one company seeing another's data.** Each company also needs its own calendar.

## Must change

1. **Company boundary in authorization.** Teams and users already have `company_id`, but `resolve_team_access` lets an Admin open any team. Admins must be limited to their own company. Then `TeamAccess` carries `company_id`, every service filters by it, and API tests prove a cross-company read is refused, like the cross-team tests do now.
2. **Time zone per company.** `company.timezone` exists, but `rules/weeks.py` uses one constant. The rule functions should take the company's zone as a parameter, with the same DST and boundary tests run for a few zones. Because the rules are pure functions, this changes their signatures, not their logic.
3. **Row-level security as a second barrier.** Add policies keyed on `company_id`, using an app role that isn't a superuser and `SET LOCAL app.company_id` in each request's transaction. This was deferred for one company (`decisions.md` §2). With 1,000 companies, a single missed filter would leak data, so it becomes worth the cost.
4. **Indexes lead with the tenant:** `(company_id, …)` or `(team_id, …)` on every hot query. The partial unique indexes (one unsolved Issue per Measurable-week, one active meeting per team) already work for any number of companies.
5. **Real sign-in:** SSO or passwords per company, tokens that expire, httpOnly cookies, and rate limits per company.

## Already holds

- **Stateless backend processes** behind a load balancer. Sockets need no sticky sessions, because every process `LISTEN`s and pushes to its own sockets.
- **Concurrency is settled in the database** (conditional updates, `ON CONFLICT`, row locks), so it stays correct with any number of processes.
- **Summary snapshots** keep past meetings cheap to read, since nothing is recomputed.

## Later, if traffic grows

- **Fan-out:** one `team_events` channel sends every event to every process. That's fine for hundreds of live meetings. Past that, move to Redis pub/sub or route sockets by meeting, so each process only receives its own meetings' events.
- **Connections:** PgBouncer in transaction mode for requests, and a dedicated session connection for `LISTEN`.
- **Reads:** a read replica for the Scorecard's 13-week grid and the rules report. Partition `score` and `todo` by company only if one table grows past what indexes handle.
- **Operations:**
  - migrations that expand first and contract later, for zero-downtime deploys
  - a rules report per company
  - an audit trail per company (a bonus item)
