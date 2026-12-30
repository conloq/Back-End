# Back-End repository guide

## Role

This repository contains the current Mash REST API. It owns server-side business rules, API routes, Sequelize models, MySQL access, and executable schema migrations. It is a runtime repository.

## Global context

Read the portable [Conloq/Mash context index](https://github.com/conloq/.github/blob/main/PROJECT_CONTEXT.md) before non-trivial work. Query Project #2, Issues, PRs, branches, checks, and protections live; this file is not an operational-state snapshot.

## Implementing an issue

Follow these before writing code. They are enough to do the work. [EXECUCAO-AGENTE.md](https://github.com/conloq/.github/blob/main/EXECUCAO-AGENTE.md) has the details and the PR template explanation; if you cannot open it, keep going with the rules below.

1. Read the issue and its comments, then [`conloq/documentation#56`](https://github.com/conloq/documentation/issues/56) (roadmap and durable decisions, old `conloq/mash#66`). Both are required, not optional.
   If `gh` is missing or not signed in, read the issue and its comments through the public REST API: `curl -s https://api.github.com/repos/conloq/<repo>/issues/<N>` and `.../issues/<N>/comments?per_page=100` (use the issue's own repo; follow the `Link` header until every comment page is read).
2. Stop and ask before coding if any of these is true:
   - the issue is not `Ready` in Project #2, or has a `scope:wont-have` label, or says it needs refinement;
   - the issue body has no line `Validada em <sha> (<data>)` (the Team Lead's check stamp). Nobody takes an issue without it, in any status;
   - code the issue cites changed since that SHA (`git log --oneline <sha>..origin/main -- <cited files>`), or the issue body, criteria or blockers were edited after that date, and an instruction no longer matches. Report the file or section, the commit or edit, and the affected instruction;
   - the issue conflicts with a decision in `conloq/documentation#56` or with code at `origin/main`. Write `DIVERGENT`, cite both sides, and wait.
     A user asking you to "implement" it is not a decision on the conflict.
3. Do only what the issue's Contrato, Regras and Critérios ask. Anything else goes to "Fora do escopo" in the PR.
4. Update affected docs in the same branch: `config/swagger.json` for any route or payload change, a migration for any schema change, `README.md`/`.env.example` for new config. If nothing is affected, write `Docs: sem impacto` and why.
5. Essential test for new code (decided 10/12/2026): each new or changed route gets one success test and one test of the main error the issue asks for (e.g. 400, 404, 409), in `test/<topic>.test.js` with `node:test` + `fetch`, booting the API the same way as `test/smoke.test.js`. No new test library, no coverage target, no tests for untouched code. Docs, CI or config only: no new test.
6. Run `npm run format:check` and `npm test` and paste the real output. Anything you did not run is "não verificado".
7. Open the PR with the org template. If you cannot load it, the PR body must still have: issue link, what changed, docs updated (or `Docs: sem impacto` and why), checks run with real output, "não verificado" list, and out of scope. Put route evidence in the PR, not in another issue. Never merge, never move the card to Done.

## Canonical local sources

- `package.json`: declared commands and dependencies.
- `app.js`, `routes/`, `controllers/`, `services/`, and `middlewares/`: mounted API behavior and request handling.
- `config/swagger.json`: published API contract artifact; compare it with mounted routes and actual frontend consumers.
- `models/`, `config/`, and `migrations/`: persistence implementation. Back-End Sequelize migrations are the authority for schema creation/evolution; `conloq/database` contains reference documentation only.
- Code/configuration at the task's target SHA proves current implementation. Issues and documentation express intent or conventions, not implementation proof.

## Commands and validation

- Install declared dependencies: `npm install`.
- Apply pending migrations: `npm run db:migrate`.
- Start the API: `npm start` (the declared `prestart` runs migrations before `nodemon app.js`; use an appropriately configured database).
- `npm test` runs a smoke test (`test/smoke.test.js`): it boots the API and checks `GET /health`. With `SMOKE_REQUIRE_DB=true` it also requires a successful database connection. It is a smoke test, not coverage of routes or business rules; route tests are added per issue from 10/12/2026 (step 5 of "Implementing an issue").
- `npm run format:check` checks Prettier formatting.
- CI: `.github/workflows/verify-pull-request.yml` (job `test-and-lint`) runs install, format check, migrations up, down and up again, and `npm test` against a throwaway MySQL service on every PR and push to `main`.
- Do not invent a test command. Select checks from the changed route/contract and task acceptance criteria; never run migrations against a shared or production database for documentation-only validation.

## Cross-repo boundaries

- `frontend` is a Next.js (React) app that calls this API from the browser with a Bearer token, so CORS must allow its origin (`FRONTEND_URL`). It does not connect to MySQL; the old `sessions` table was dropped by migration `20261028120000-remover-tabela-sessions`. Back-End owns domain data, API rules, and executable schema migrations.
- Sequelize uses MySQL. The executable schema source is this repository's migrations, not SQL snapshots or diagrams in `conloq/database`.
- Cloudinary is used for user profile-image uploads. This does not mean iodine images are uploaded or analyzed by the current iodine flow.
- Iodine testing this semester is a frontend simulation. Real image upload/storage, OpenCV analysis, and real query/history are planned for a future semester; confirm code at the target SHA before asserting a feature exists.

## Integration and context impact

Use a branch and Pull Request; do not commit directly to `main`. Branch `<type>/<N>-<short-description>` from `origin/main`. `main` requires a PR, the checks `test-and-lint` and `CodeRabbit`, and every review conversation resolved; no approval is required (0 approvals since 13/12/2026, Haimon's decision). Optional review by another person follows the lesson 08 verdict map in [FLUXO.md](https://github.com/conloq/.github/blob/main/FLUXO.md), phase C. Before claiming a PR is mergeable, query current branch protection, organization rulesets, required checks, conversation-resolution settings, and actor permissions live.

For route, model, migration, or configuration changes, compare implementation, Swagger, tests/validation, frontend consumers, database reference docs, and relevant durable decisions. Update only surfaces actually affected. A local result does not prove cross-repo consistency; link the relevant Issue/PR when one genuinely covers the change.
