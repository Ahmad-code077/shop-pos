# AGENTS.md — Shop POS

Read [`docs/PROJECT-STATUS.md`](docs/PROJECT-STATUS.md) first: what is done, what is left (and what input the shop owner still has to give), how to run and test, and traps already found.

## Rules for working on this repo

- Default branch `main`. Keep changes small; run the checks in `docs/PROJECT-STATUS.md` before committing.
- The shop runs offline on one Windows PC. Do not add calls to outside services unless they sit behind `ALLOW_INTERNET`.
- Screen text goes in `frontend/lib/locales/en.ts` (with the same key in `es.ts`), in plain words a non-technical shopkeeper understands.
- Features this shop does not use are hidden with switches in `frontend/lib/shopProfile.ts`, not deleted.
- Never open the live `pos.db` with the app's own `better-sqlite3` inside the running server (see "Traps" in the status notes).
- Keep the AGPL-3.0 `LICENSE` and the NodeDR credit.
