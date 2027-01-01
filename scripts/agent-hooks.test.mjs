// Agent log hooks: silent with no token; one POST with the repo name when configured.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOOK = path.join(root, "scripts/agent-hooks/agent-log.sh");

function sandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), "agent-hooks-"));
  const bin = path.join(dir, "bin");
  const project = path.join(dir, "project");
  mkdirSync(bin);
  mkdirSync(project);
  const calls = path.join(dir, "calls.log");
  const body = path.join(dir, "body.json");
  writeFileSync(path.join(bin, "curl"),
    `#!/usr/bin/env bash\necho "$*" >> "${calls}"\nprev=""\nfor a in "$@"; do [ "$prev" = "-d" ] && printf '%s' "$a" > "${body}"; prev="$a"; done\n`);
  chmodSync(path.join(bin, "curl"), 0o755);
  spawnSync("git", ["init", "-q", project]);
  spawnSync("git", ["-C", project, "remote", "add", "origin", "https://github.com/acme/site.git"]);
  return { dir, bin, project, calls, body };
}
const run = (sb, args, env) => spawnSync("bash", [HOOK, ...args], {
  cwd: sb.project,
  env: { PATH: `${sb.bin}:${process.env.PATH}`, HOME: sb.dir, CLAUDE_PROJECT_DIR: sb.project, ...env },
  input: JSON.stringify({ session_id: "s1", tool_name: "Bash" }),
  encoding: "utf8",
});

test("no token: no call, no output, exit 0", () => {
  for (const env of [{}, { COCKPIT_URL: "https://cockpit.example.com" }, { COCKPIT_INGEST_PAT: "t" }]) {
    const sb = sandbox();
    const r = run(sb, [], env);
    assert.equal(r.status, 0);
    assert.equal(r.stdout, "");
    assert.equal(existsSync(sb.calls), false);
  }
});

test("configured: one POST to the ingest endpoint with the repo and event type", () => {
  const sb = sandbox();
  const r = run(sb, [], { COCKPIT_URL: "https://cockpit.example.com", COCKPIT_INGEST_PAT: "t" });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, "");
  assert.equal(readFileSync(sb.calls, "utf8").trim().split("\n").length, 1);
  assert.match(readFileSync(sb.calls, "utf8"), /https:\/\/cockpit\.example\.com\/api\/v1\/ingest/);
  const body = JSON.parse(readFileSync(sb.body, "utf8"));
  assert.equal(body.event_type, "shell_execution");
  assert.equal(body.source_repo, "https://github.com/acme/site.git");
  assert.equal(body.conversation_id, "s1");
});

test("hook configs point at the script", () => {
  const claude = JSON.parse(readFileSync(path.join(root, ".claude/settings.json"), "utf8"));
  assert.match(JSON.stringify(claude.hooks.PostToolUse), /scripts\/agent-hooks\/agent-log\.sh/);
  const cursor = JSON.parse(readFileSync(path.join(root, ".cursor/hooks.json"), "utf8"));
  assert.match(JSON.stringify(cursor.hooks.afterMCPExecution), /scripts\/agent-hooks\/agent-log\.sh mcp_execution/);
});
