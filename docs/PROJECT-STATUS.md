# Project status and hand-over notes

Last updated: 2026-12-30. Read this before working on the project again. It says what is done, how the pieces fit, the traps already found, and what is left.

## What this is

Shop POS is NodeDR POS (AGPL-3.0) adapted for one plumbing shop in Pakistan: about 200 items (pipes, fittings, taps), 2–5 staff, one Windows PC at the counter, no internet, all data in one local SQLite file. The owner wants it simple enough to run without help.

Stack: Next.js 16 frontend (`frontend/`), Express + Prisma 7 + SQLite backend (`backend/`), Node.js 22 or newer. The launcher `scripts/shop.mjs` runs both on the shop PC.

## Done and tested

Every item below was checked in a browser (Playwright with the system Chrome) and covered by tests where it has logic.

| Area | What it does now |
| --- | --- |
| Billing | Empty "Amount received" on a cash bill = paid in full. Enter adds the top search result, ↑/↓ choose, Esc clears. Search matches name, barcode, category and rack. |
| Payments | Cash, JazzCash, Easypaisa, Bank, plus **Udhaar** (needs customer name + phone; "Paid now" optional). Labels on receipts and PDFs. |
| Stock | Low stock uses each item's own reorder level (shop-wide value only for items without one). Rack/shelf field. Inventory filters by group and "Running low only"; prints a counting sheet and exports CSV. |
| Items | Form starts with the name; barcode optional (in-store EAN-13 made automatically); short unit list with feet and litres; plumbing groups suggested. |
| Suppliers | Supplier account (`SupplierEntry`): receiving a purchase order adds a bill automatically; "Pay supplier" and "Add bill"; statement with running balance; dashboard shows the total owed. |
| Import | Excel/CSV import accepts plain headings (Item, Cost price, Sale price, Qty, Reorder level, Shelf) and unit words (pcs, feet, roll). Re-importing the same list adds nothing. A file without a barcode column no longer crashes (bug in the original). |
| Backup | Settings → Backup (save data): download, automatic backup at start and daily (14 kept, optional `BACKUP_DIR` copy), restore that applies on the next start with a safety copy. |
| Offline | No outside calls unless `ALLOW_INTERNET=1` (update check, online product search, exchange rates). Next.js telemetry off in the launcher. |
| Pakistan | Receipts dated `24/12/2026, 9:50 pm` in `Asia/Karachi`; PKR default; WhatsApp links turn `03XXXXXXXXX` into `923XXXXXXXXX`. |
| Tax | Removed from every screen and the A4 invoice (GST off; `tax: true` in `frontend/lib/shopProfile.ts` brings it back). Supplier GSTIN field removed. |
| Plain words | Menu and labels renamed (Home, Make a Bill, Items & Stock, Suppliers & Buying, Customers & Udhaar, Old Bills, Sales Reports, Staff Logins, Shop Settings). |
| Guide | "How to use" page (`frontend/app/(app)/help/`) with first-day steps, daily routine, one card per page, word list, questions, keyboard tips, and an **English / Roman Urdu** switch (English by default, choice remembered per PC). |
| Branding | Name "Shop POS", neutral water-drop logo, `/` goes to login. NodeDR is credited only in a small AGPL line and the README. |
| Launcher | `Setup Shop.cmd` / `Start Shop.cmd` (Windows) and `start-shop.sh`. Database check with backup before upgrades, restart after a restore, listens on 127.0.0.1 only, clean stop when the window closes. |
| Hidden | Online orders, customer display, UPI, card terminals, foreign currency, branches/sync, India reference data, integrations, VERI*FACTU, NodeDR updates. One switch each in `frontend/lib/shopProfile.ts`. |

Last full check: backend tests 118/118, frontend tests 51/51, `next build` OK, plumbing-day scenario 19/19 on a fresh database.

## Left to do

### Needs input from the shop owner

1. **Shop details** for the bill: name, address, phone; and a **logo** (PNG/JPG) to replace `frontend/public/logo.png` and the icons in `frontend/app/` (`icon.png`, `apple-icon.png`, `favicon.ico`).
2. **Item list** (~200 items): name, group, unit, buying price, selling price, quantity, rack. Turn it into the import template and import it through Items & Stock → Add many from Excel.
3. **Money owed today**: customers' existing udhaar, and what the shop owes each supplier. Supplier amounts can be entered now with "Add bill".
4. **Staff**: names and what each may do (permissions: discount, returns, reports, inventory, customers, orders, purchasing).
5. **Shop PC**: Windows 10 or 11; receipt printer model and paper width (58/80 mm); barcode scanner or not.
6. **Backup place**: USB drive letter or Google Drive folder → `BACKUP_DIR` in `backend/.env`.
7. **Go-live**: back up the test database, then start with an empty one (first start asks for the owner account and shop details).

### Development work

- **Customer opening balance**: there is no way to enter udhaar a customer already owes; dues only come from bills. Needs a small endpoint and a button on Customers & Udhaar (and ideally an import column). Waiting for the owner's OK.
- **Windows test**: the launcher, `.cmd` files and the desktop-shortcut step have only run on Linux. Run `Setup Shop.cmd` then `Start Shop.cmd` on the shop PC.
- **Thermal printer test**: receipts were checked on screen and as PDF, never on a real printer.
- **Optional**: a "What I built" section in the README; Roman Urdu on more screens than the guide.

## How to run and work on it

```bash
# one time, and after pulling changes (installs, builds, prepares the database, makes a shortcut)
node scripts/shop.mjs setup
# start (add --no-browser when testing)
node scripts/shop.mjs
```

Development without the launcher (two terminals, `backend/.env` must exist; see the README for its settings):

```bash
cd backend && node --env-file=.env src/server.js
cd frontend && NEXT_TELEMETRY_DISABLED=1 npm run dev      # http://localhost:1994
```

After changing frontend code for the launcher, rebuild: `npx next build` in `frontend/`, then copy `.next/static` and `public` into `.next/standalone/` (as `setup` does), or just run `setup` again.

Checks to run before committing:

```bash
cd backend && node --test --test-concurrency=1 "test/*.test.js"
cd frontend && npm test && npx tsc --noEmit -p . && npx next build
```

`npx eslint` in `frontend/` crashes before linting (a typescript-eslint version clash in the original project); it is not part of CI.

## Where things are

| File | Purpose |
| --- | --- |
| `frontend/lib/shopProfile.ts` | Switches for hidden features, payment buttons, hidden menu items and settings tabs. |
| `frontend/lib/locales/en.ts` | All screen text (plain-word labels). `es.ts` must have the same keys or the type check fails. |
| `frontend/app/(app)/help/content.ts` | Guide text in English and Roman Urdu. |
| `backend/src/lib/backup.js`, `routes/backup.js` | Backup, auto backup, parked restore. |
| `backend/src/lib/supplierAccount.js` | Supplier balances and statements. |
| `backend/src/lib/internet.js` | The `ALLOW_INTERNET` switch. |
| `backend/src/lib/paymentMethods.js` | Allowed payment methods and their receipt labels. |
| `backend/src/lib/bulkImport.js` | Import, header and unit aliases, template. |
| `backend/prisma/migrations/2026122800*` | Added `Product.rack` and the `SupplierEntry` table. |
| `scripts/shop.mjs` | Launcher and setup. |

## Traps already found

- **Two SQLite libraries.** Prisma's adapter loads its own `better-sqlite3` (v12) and the app has another (v13). Never open the live `pos.db` with the app's copy inside the running server: closing it deletes Prisma's WAL and later writes are lost. Backups therefore use `VACUUM INTO` on Prisma's connection (`backend/src/lib/backup.js`); restores run at start-up before Prisma opens the file. A test in `backend/test/backup.test.js` fails if this regresses.
- **Migrations need the server stopped.** `prisma migrate deploy` on a running app fails with "database is locked". The launcher migrates (with a backup) before starting.
- **Generate migrations with Prisma**, not by hand: migrate a fresh temp database, then `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script`.
- **Login rate limit**: 10 attempts per 15 minutes per account. Long browser test runs hit it; restarting the app clears it.
- **Dialog focus**: `components/ui/Modal.tsx` focuses `[data-autofocus]` first; React's `autoFocus` alone does not work inside dialogs.
- **Cookies are per host**: log in and test on `localhost`, not a mix of `localhost` and `127.0.0.1`.
- **Next.js 16** differs from older versions; read `frontend/node_modules/next/dist/docs/` before using Next APIs (`frontend/AGENTS.md`). `next dev` rewrites `frontend/AGENTS.md` by itself.
- **The original importer and tests assumed India** (INR default, GST, +91). Tests that describe an Indian shop now set `currencyCode: 'INR'` explicitly.

## License

The code is based on NodeDR POS and must stay under AGPL-3.0 with the `LICENSE` file and the credit kept. It cannot be relicensed (for example to MIT) without the original author's permission.
