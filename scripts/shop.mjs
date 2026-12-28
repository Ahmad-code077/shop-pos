#!/usr/bin/env node
// Shop launcher for the counter PC (Windows or Linux).
//   node scripts/shop.mjs setup   one time, and after every code update: install, build, shortcut
//   node scripts/shop.mjs         start: check the database, start the app, open the browser
// The app listens on this PC only. Closing this window stops it cleanly.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BACKEND = path.join(ROOT, "backend");
const FRONTEND = path.join(ROOT, "frontend");
const STANDALONE = path.join(FRONTEND, ".next", "standalone");
const ENV_FILE = path.join(BACKEND, ".env");
const APP_PORT = 1994;
const API_PORT = 4000;
const APP_URL = `http://localhost:${APP_PORT}`;
const RESTART_EXIT_CODE = 3; // backend asks for a restart after a restore
const WIN = process.platform === "win32";
const NO_BROWSER = process.argv.includes("--no-browser");

const say = (msg) => console.log(`[shop] ${msg}`);
const fail = (msg) => {
  console.error(`[shop] ${msg}`);
  if (WIN && !process.argv.includes("--no-pause")) spawnSync("cmd", ["/c", "pause"], { stdio: "inherit" });
  process.exit(1);
};

function run(cmd, args, cwd, extraEnv = {}) {
  say(`${path.basename(cwd)}: ${cmd} ${args.join(" ")}`);
  const r = spawnSync(cmd, args, { cwd, stdio: "inherit", shell: WIN, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", ...extraEnv } });
  if (r.status !== 0) fail(`"${cmd} ${args.join(" ")}" failed in ${cwd}`);
}

function defaultEnv() {
  const db = path.join(BACKEND, "data", "pos.db").replace(/\\/g, "/");
  return [
    "# Shop settings. Restart the app after changing them.",
    `DATABASE_URL="file:${db}"`,
    `PORT=${API_PORT}`,
    "HOST=127.0.0.1",
    `FRONTEND_ORIGIN="${APP_URL}"`,
    "COOKIE_SECURE=false",
    "TZ=Asia/Karachi",
    "# Extra copy of each daily backup, e.g. a USB stick or a Google Drive folder:",
    "# BACKUP_DIR=D:/ShopBackups",
    "# Let the app use the internet (update checks, online product search):",
    "# ALLOW_INTERNET=1",
    "",
  ].join(os.EOL);
}

function readEnv() {
  if (!fs.existsSync(ENV_FILE)) fail(`Settings file ${ENV_FILE} is missing. Run setup first.`);
  return parseEnv(fs.readFileSync(ENV_FILE, "utf8"));
}

const dataDirOf = (env) => path.dirname(path.resolve(BACKEND, String(env.DATABASE_URL || "file:./data/pos.db").replace(/^file:/, "")));

/** Create or upgrade the database, with a backup before any upgrade (the desktop edition's tool). */
function prepareDatabase(env) {
  const r = spawnSync(process.execPath, ["src/desktop/dbtool.js", "prepare", "--data", dataDirOf(env)], { cwd: BACKEND, encoding: "utf8" });
  const result = (r.stdout || "").trim().split(/\r?\n/).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((o) => o?.event === "result").pop();
  if (!result?.ok) fail(`The database could not be opened: ${result?.message ?? r.stderr}`);
  if (result.state === "created") say("Created a new, empty shop database.");
  if (result.state === "migrated") say(`Database updated (backup saved first: ${path.basename(result.backup)}).`);
}

async function isUp() {
  try {
    return (await fetch(`http://127.0.0.1:${APP_PORT}/api/health`, { signal: AbortSignal.timeout(1500) })).ok;
  } catch {
    return false;
  }
}

function openBrowser() {
  if (NO_BROWSER) return;
  const [cmd, args] = WIN ? ["cmd", ["/c", "start", "", APP_URL]] : process.platform === "darwin" ? ["open", [APP_URL]] : ["xdg-open", [APP_URL]];
  spawn(cmd, args, { detached: true, stdio: "ignore" }).on("error", () => say(`Open ${APP_URL} in your browser.`)).unref();
}

function setup() {
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 22) fail(`Node.js 22 or newer is needed (this PC has ${process.versions.node}).`);
  run("npm", ["ci", "--no-audit", "--no-fund"], BACKEND);
  run("npm", ["ci", "--no-audit", "--no-fund"], FRONTEND);
  if (!fs.existsSync(ENV_FILE)) {
    fs.writeFileSync(ENV_FILE, defaultEnv());
    say(`Wrote settings to ${ENV_FILE}`);
  }
  run("npx", ["prisma", "generate"], BACKEND);
  run("npx", ["next", "build"], FRONTEND, { BACKEND_URL: `http://127.0.0.1:${API_PORT}` });
  // The standalone server needs the static files next to it (as the Dockerfile does).
  fs.cpSync(path.join(FRONTEND, ".next", "static"), path.join(STANDALONE, ".next", "static"), { recursive: true });
  fs.cpSync(path.join(FRONTEND, "public"), path.join(STANDALONE, "public"), { recursive: true });
  prepareDatabase(readEnv());
  makeShortcut();
  say("Setup finished. Start the shop with the \"Shop POS\" shortcut on the desktop.");
}

function makeShortcut() {
  const icon = path.join(FRONTEND, "public", "logo.png");
  if (WIN) {
    const cmdFile = path.join(ROOT, "Start Shop.cmd");
    const ps = `$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop')+'\\Shop POS.lnk');$s.TargetPath='${cmdFile}';$s.WorkingDirectory='${ROOT}';$s.Save()`;
    const r = spawnSync("powershell", ["-NoProfile", "-Command", ps], { stdio: "inherit" });
    if (r.status !== 0) say(`Could not create a desktop shortcut; double-click "${cmdFile}" instead.`);
    return;
  }
  const entry = ["[Desktop Entry]", "Type=Application", "Name=Shop POS", `Exec="${process.execPath}" "${path.join(ROOT, "scripts", "shop.mjs")}"`, `Icon=${icon}`, "Terminal=true", ""].join("\n");
  for (const dir of [path.join(os.homedir(), ".local", "share", "applications"), path.join(os.homedir(), "Desktop")]) {
    if (!fs.existsSync(dir)) continue;
    const file = path.join(dir, "shop-pos.desktop");
    fs.writeFileSync(file, entry, { mode: 0o755 });
    say(`Shortcut: ${file}`);
  }
}

async function start() {
  if (!fs.existsSync(path.join(STANDALONE, "server.js"))) fail("The app is not built yet. Run setup first.");
  if (await isUp()) {
    say("The shop app is already running.");
    openBrowser();
    return;
  }
  const env = readEnv();
  prepareDatabase(env);
  const logDir = path.join(dataDirOf(env), "logs");
  fs.mkdirSync(logDir, { recursive: true });
  const log = fs.openSync(path.join(logDir, `app-${new Date().toISOString().slice(0, 10)}.log`), "a");
  const childEnv = { ...process.env, ...env, NODE_ENV: "production", NEXT_TELEMETRY_DISABLED: "1" };
  const watchdog = path.join(BACKEND, "src", "desktop", "watchdog.js");
  const children = new Set();
  let stopping = false;

  // stdin is a pipe: when this launcher goes away the children see EOF and stop cleanly.
  const launch = (name, args, cwd, extra = {}) => {
    const child = spawn(process.execPath, args, { cwd, env: { ...childEnv, ...extra }, stdio: ["pipe", log, log], windowsHide: true });
    children.add(child);
    child.on("exit", (code) => {
      children.delete(child);
      if (stopping) return;
      if (name === "server" && code === RESTART_EXIT_CODE) {
        say("Restarting after a restore…");
        prepareDatabase(env);
        startServer();
        return;
      }
      say(`The ${name} stopped unexpectedly (code ${code}). Details: ${logDir}`);
      shutdown(1);
    });
    return child;
  };
  const startServer = () => launch("server", ["src/desktop/entry.js"], BACKEND);
  const shutdown = (code = 0) => {
    if (stopping) return;
    stopping = true;
    say("Stopping…");
    for (const c of children) c.stdin.end("shutdown\n");
    const deadline = setTimeout(() => process.exit(code), 6000);
    const check = setInterval(() => {
      if (children.size === 0) {
        clearInterval(check);
        clearTimeout(deadline);
        process.exit(code);
      }
    }, 100);
  };
  process.on("SIGINT", () => shutdown(0));
  process.on("SIGTERM", () => shutdown(0));
  process.on("SIGHUP", () => shutdown(0));

  say("Starting the shop app…");
  startServer();
  launch("screens", ["--require", watchdog, "server.js"], STANDALONE, { PORT: String(APP_PORT), HOSTNAME: "127.0.0.1" });

  for (let i = 0; i < 120 && !stopping; i++) {
    if (await isUp()) {
      say(`Ready: ${APP_URL}  (keep this window open; close it to stop the app)`);
      openBrowser();
      return;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!stopping) {
    say(`The app did not start in time. Details: ${logDir}`);
    shutdown(1);
  }
}

if (process.argv[2] === "setup") setup();
else await start();
