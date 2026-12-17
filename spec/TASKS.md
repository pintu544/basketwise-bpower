# Tasks
- [x] Scaffold Next.js TS app in ~/workspace/bpower-task/app
- [x] Domain core + tests: comparison, split, commission, RBAC
- [x] Adapter interface + mock adapter + permitted-source docs
- [x] API routes REST CRUD + auth/RBAC + validation/errors
- [x] UI pages all roles
- [x] db/schema.sql, README, .env.example
- [x] Verify: tests, typecheck, build, run + curl key flows
- [x] GitHub public repo + metadata verified
- [ ] Deploy Azure (or Netlify fallback), verify live 200
- [ ] Report; form submission pending owner approval

## Verification

- Comparison exercised in Chromium and via the REST endpoint, including stock/platform filters, price and discount sorting, and Amul Milk provenance.
- Customer checkout, vendor onboarding and fulfillment, and admin actions exercised in Chromium against a production build.
- Tests cover authorization, price and stock conflicts, split accounting, checkout retries and atomic stock mutation.
- The DDL ran in a PostgreSQL-compatible PGlite instance. It created all 13 tables and allowed deletion of a category that only an archived product referenced.
