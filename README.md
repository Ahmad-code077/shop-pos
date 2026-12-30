# Shop POS

Offline point of sale and inventory for a small shop: bills, stock, udhaar (customer credit), suppliers and backups. Built for a plumbing shop in Pakistan. It runs on one PC, keeps all data in one local file and needs no internet.

**Main features:** quick billing by name, rack or barcode · Cash, JazzCash, Easypaisa, Bank and Udhaar payments · stock with racks, groups and low-stock warnings · supplier accounts (what you owe) · Excel import and stock-list export · staff logins with limited rights · automatic daily backups · an in-app guide in English and Roman Urdu.

**Built with:** Next.js, Express, Prisma and SQLite (Node.js 22 or newer).

**Status and what is left to do:** see [docs/PROJECT-STATUS.md](docs/PROJECT-STATUS.md).


## First time (and after every code update)

1. Install **Node.js 22 or newer** from nodejs.org (the LTS installer).
2. Double-click **`Setup Shop.cmd`** (on Linux: `node scripts/shop.mjs setup`). It installs the parts, builds the app, prepares the database and puts a **Shop POS** shortcut on the desktop. It needs the internet once, for the downloads.

## Every day

- Double-click **Shop POS** on the desktop (or **`Start Shop.cmd`**). A black window opens and the browser shows the app at http://localhost:1994.
- Keep that window open while the shop is working. Close it at closing time to stop the app; everything is saved first.
- The first time, the app asks you to create the owner account and the shop details.

## Your data

- Everything (items, bills, customers, udhaar, suppliers) is in `backend/data/pos.db`. Product photos are next to it.
- **Settings → Backup → Download backup** saves everything into one `.zip`. Keep a copy on a USB stick or in Google Drive.
- A backup is also made automatically at every start and once a day; the last 14 are in `backend/data/backups`.
- To also copy each automatic backup to a USB stick or Drive folder, add `BACKUP_DIR=D:/ShopBackups` to `backend/.env` and restart.
- **Settings → Backup → Restore** replaces all data with a backup. A safety copy of the current data is saved first, and the app restarts by itself.
- Updates to the app upgrade the database on start and take a backup before doing so.

## Settings file (`backend/.env`)

| Setting | Meaning |
| --- | --- |
| `DATABASE_URL` | Where the database file is (full path). |
| `HOST=127.0.0.1` | The app is reachable from this PC only. |
| `TZ=Asia/Karachi` | Time used on bills and daily totals. |
| `BACKUP_DIR` | Optional extra folder for the daily backups. |
| `ALLOW_INTERNET=1` | Optional: allows update checks and online product search. Off by default. |

## What is different from NodeDR POS

- Cash bills with an empty "Amount received" count as paid in full; an **Udhaar** button records credit sales against a customer.
- Payments: Cash, JazzCash, Easypaisa, Bank. UPI, card terminals, online orders, branches, customer display and the Spain/India-only settings are hidden (`frontend/lib/shopProfile.ts` brings any of them back).
- Enter in the bill search adds the top item; arrow keys choose another.
- Low stock follows each item's own reorder level.
- Items have a rack/shelf number; the inventory list filters by category and low stock, and prints or exports a stock list.
- The product form starts with the name; barcodes are made automatically when left empty; units include feet and litres.
- Supplier accounts: received purchase orders are billed automatically; record payments and other bills; see what you owe.
- Excel import accepts plain headings (Item, Cost price, Sale price, Qty…) and unit words (pcs, feet…).
- Backup and restore in Settings; receipts in Pakistani date format; WhatsApp links for 03XX numbers; no internet calls.
- Own name and logo (`frontend/public/logo.png`, `frontend/lib/brand.ts`).
- Plain-word menu and labels (Make a Bill, Items & Stock, Customers & Udhaar…) and a How to use guide page with an English / Roman Urdu switch.
- No tax or GST anywhere: the tax settings, tax exports and invoice tax columns are removed (`tax: true` in `frontend/lib/shopProfile.ts` brings them back).

## Credits and license

Shop POS is based on [NodeDR POS](https://github.com/Raktim94/nodedr-pos) by Raktim Ranjit, and like it is licensed under the [GNU AGPL-3.0](LICENSE). If you run a modified version for other people over a network, you must offer them its source code. “NodeDR” is the original project's name; this project is not affiliated with it.
