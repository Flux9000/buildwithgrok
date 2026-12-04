/**
 * Cross-lesson 2.0.9 product facts (keyboard, memory, headless, git).
 * Complements slash-accuracy-unit.mjs (inventory/encyclopedia).
 * Run: node tests/module-accuracy-unit.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

let failed = 0;
function assert(cond, msg) {
  if (!cond) {
    console.error("FAIL:", msg);
    failed++;
  } else {
    console.log("OK:", msg);
  }
}

function readPage(name) {
  return fs.readFileSync(path.join(ROOT, "pages", name), "utf8");
}

const keys = readPage("04-keyboard.html");
const cheat = readPage("cheatsheet.html");
const sessions = readPage("07-sessions-memory.html");
const auto = readPage("15-automation.html");
const start = readPage("01-getting-started.html");
const git = readPage("24-day2-git.html");
const tui = readPage("03-tui-mastery.html");
const dash = readPage("23-dashboard-multisession.html");
const cfg = readPage("09-configuration.html");
const mcp = readPage("14-mcp.html");
const safety = readPage("08-permissions-safety.html");
const first = readPage("02-first-session.html");
const slash = readPage("05-slash-commands.html");
const wf = readPage("16-workflows-goals.html");
const inv = JSON.parse(fs.readFileSync(path.join(ROOT, "data/slash-commands-inventory.json"), "utf8"));
const curriculum = fs.readFileSync(path.join(ROOT, "js/curriculum.js"), "utf8");
const pin = String(inv.source.grokVersion);
const captured = String(inv.source.captured || "");

assert(!/Ctrl\+S[\s\S]{0,80}session picker/i.test(keys), "keyboard does not teach Ctrl+S as session picker");
assert(/stash/i.test(keys) && /Ctrl\+S/.test(keys), "keyboard teaches Ctrl+S as draft stash");
assert(/Ctrl\+R/.test(keys) && /\/resume/.test(keys), "keyboard teaches Ctrl+R /resume as session picker");
assert(/stash/i.test(cheat) && /Ctrl\+S/.test(cheat), "cheatsheet Ctrl+S is stash");
assert(/Ctrl\+R/.test(cheat), "cheatsheet mentions Ctrl+R");

assert(!/--experimental-memory/.test(sessions), "sessions does not teach --experimental-memory");
assert(/GROK_MEMORY=1/.test(sessions), "sessions teaches GROK_MEMORY=1");
assert(/\[memory\] enabled/.test(sessions), "sessions teaches [memory] enabled");

assert(!/--no-auto-update/.test(auto), "headless lesson does not teach removed --no-auto-update");
assert(/-p/.test(auto) && /--single/.test(auto), "headless still teaches -p / --single");
assert(/--permission-mode/.test(auto), "headless mentions --permission-mode");
const skipRow = auto.match(/<tr><td>Skip prompts[\s\S]*?<\/tr>/i);
assert(!!skipRow, "headless table has Skip prompts row");
assert(/bypassPermissions/.test(skipRow[0]), "skip-prompts row teaches --permission-mode bypassPermissions");
assert(
  !/or <code>--permission-mode auto<\/code>(?! is not skip-all)/i.test(skipRow[0]),
  "skip-prompts row does not list auto as a skip-all-prompts alternative"
);
assert(
  /--permission-mode auto[\s\S]{0,40}is not skip-all/i.test(skipRow[0]),
  "if auto is named in skip-prompts row, it is framed as not skip-all"
);

assert(start.includes(`bash -s ${pin}`), `getting started pin example is ${pin}`);
assert(!/bash -s 0\.1\.42/.test(start), "getting started does not recommend 0.1.42");

assert(/Auto<\/strong>\s*\(default in Terminal UI\)/.test(safety), "safety teaches Auto as TUI default");
assert(/Never allow/.test(safety), "safety teaches Never allow");
assert(/Auto mode \(default in the Terminal UI\)/.test(first), "first session teaches Auto as TUI default");
assert(/Never allow/.test(first), "first session teaches Never allow");
assert(/either render mode|in either/i.test(slash), "encyclopedia: /edit-prompt either mode");
assert(/catalog/i.test(wf) && /\/workflow runs/.test(wf), "workflows lesson: catalog vs /workflow runs");
assert(!/\/workflows<\/code> is the (live )?\*\*run\*\*|\/workflows<\/code> is the run dashboard/i.test(wf), "workflows lesson does not call /workflows the run dashboard");

const flagHeavy = ["safety", "commands", "mcp", "auto", "workflows", "dashboard"];
assert(/^\d{4}-\d{2}-\d{2}$/.test(captured), `inventory captured ISO (${captured})`);
for (const id of flagHeavy) {
  const re = new RegExp(`id:\\s*"${id}"[\\s\\S]*?verified:\\s*"(\\d{4}-\\d{2}-\\d{2})"`, "m");
  const m = curriculum.match(re);
  assert(!!m, `curriculum ${id} has verified stamp`);
  assert(m[1] === captured, `curriculum ${id} verified ${m[1]} equals inventory captured ${captured}`);
}

let installed = null;
try {
  const out = execFileSync("grok", ["--version"], { encoding: "utf8" }).trim();
  const m = out.match(/grok\s+(\d+\.\d+\.\d+)/i);
  installed = m ? m[1] : null;
} catch {
  installed = null;
}
if (installed) {
  assert(pin === installed, `inventory pin ${pin} equals grok --version ${installed}`);
} else {
  console.log("OK: grok binary not on PATH — skip installed-version match (CI)");
}

assert(/grok clone/.test(git), "day-2 git mentions grok clone");
assert(/in place/i.test(tui) && /\/minimal/.test(tui), "TUI lesson: /minimal switches in place");
assert(/Ctrl\+R/.test(dash) || /session picker/.test(dash), "dashboard distinguishes resume picker");
assert(/status_line/.test(cfg), "config mentions optional status line");
assert(/https:\/\//.test(mcp) && /HTTP/.test(mcp), "MCP lesson: http(s) URL is HTTP server");

if (failed) {
  console.error(`\n${failed} failure(s)`);
  process.exit(1);
}
console.log("\nALL MODULE ACCURACY UNIT TESTS PASSED");
process.exit(0);
