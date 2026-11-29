# Money Ledger

Desktop and web application for money lending, customer ledgers, bills, and reports, built with Next.js, Prisma (SQLite), and Electron.

## Prerequisites

- **Node.js** (v20 or later recommended) and **npm**
- **Git**
- **Windows** (required to build the Windows `.exe` NSIS installer)

## 1. Clone the Repository

```bash
git clone https://github.com/CHARUKESH22/Money-Ledger.git
cd Money-Ledger
```

## 2. Configure Environment Variables

`.env` is not tracked in Git. Create a `.env` file in the project root (`Money-Ledger/.env`) with:

```env
DATABASE_URL="file:./database.sqlite"
```

> Make sure `.env` exists **before** running the Electron build, because `fix-symlinks.js` copies `.env` into `.next/standalone/.env` for the packaged app.

## 3. Install Dependencies & Generate Prisma Client

```bash
npm install
npx prisma generate
```

If you ever need to sync schema changes to the SQLite database:

```bash
npx prisma db push
```

## 4. Run in Development Mode

- **Next.js web app only** (opens at `http://localhost:3000`):
  ```bash
  npm run dev
  ```
- **Electron desktop app (dev mode)**:
  ```bash
  npm run electron:dev
  ```

## 5. Build the Windows `.exe` Installer (`out-dist`)

Run either of the following commands from the project root:

```bash
npm run dist
```

*(or `npm run electron:build`, which runs `next build`, `node fix-symlinks.js`, and `electron-builder`)*

### Where to find the `.exe`

Once the build finishes, the Windows installer (`.exe`) and unpacked app files are generated in:

```text
out-dist/
```

Look for the NSIS setup executable (e.g., `Money Ledger Setup <version>.exe`) inside `out-dist/`.
