import { describe, expect, it } from "bun:test";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dir, "..");
const SCRIPT = path.join(REPO_ROOT, "scripts", "qa-e2e.sh");
const REAL_NODE = process.execPath;
const REAL_BUN = Bun.which("bun") ?? "";

type ServerMode = "ok" | "die" | "hang";

interface Fixture {
  dir: string;
  stateDir: string;
  port: number;
  env: NodeJS.ProcessEnv;
}

let portCursor = 0;

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address() as net.AddressInfo;
      srv.close(() => resolve(port));
    });
  });
}

function makeFixture(opts: {
  serverMode: ServerMode;
  dhStatus?: number;
  sensorStatus?: number;
  perfStatus?: number;
  withDoHarness?: boolean;
  port?: number;
}): Fixture {
  const port = opts.port ?? (3001 + (portCursor++ % 2000));
  const dir = mkdtempSync(path.join(os.tmpdir(), "qa-e2e-fixture-"));
  const bin = path.join(dir, "bin");
  const stateDir = path.join(dir, "state");
  const repo = path.join(dir, "repo");
  mkdirSync(bin);
  mkdirSync(stateDir);
  mkdirSync(path.join(repo, "scripts"), { recursive: true });
  mkdirSync(path.join(repo, ".next", "standalone"), { recursive: true });
  cpSync(SCRIPT, path.join(repo, "scripts", "qa-e2e.sh"));
  writeFileSync(
    path.join(repo, ".next", "standalone", "server.js"),
    "// fixture stand-in; the bun shim serves the port instead\n",
  );
  const toml = readFileSync(path.join(REPO_ROOT, "do-harness.toml"), "utf8").replaceAll(
    "http://127.0.0.1:3000",
    `http://127.0.0.1:${port}`,
  );
  writeFileSync(path.join(repo, "do-harness.toml"), toml);

  const sh = (name: string, body: string) => {
    const p = path.join(bin, name);
    writeFileSync(p, `#!/bin/sh\n${body}\n`);
    chmodSync(p, 0o755);
  };

  if (opts.withDoHarness !== false) {
    const dhStatus = opts.dhStatus ?? 0;
    sh(
      "do-harness",
      [
        `printf '%s\\n' "do-harness $*" >> "$FIXTURE_STATE/dh.log"`,
        `echo "stub do-harness: verification set status ${dhStatus}"`,
        `exit ${dhStatus}`,
      ].join("\n"),
    );
  }

  const dieMessage =
    opts.serverMode === "die"
      ? `echo "Error: listen EADDRINUSE: address already in use 127.0.0.1:${port}" >&2`
      : ":";
  const serverBody =
    opts.serverMode === "ok"
      ? `exec "${REAL_NODE}" "${dir}/server.js"`
      : opts.serverMode === "hang"
        ? `exec sleep 120`
        : dieMessage;
  sh(
    "bun",
    [
      `printf '%s\\n' "bun $*" >> "$FIXTURE_STATE/bun.log"`,
      `if [ "$1" = ".next/standalone/server.js" ]; then`,
      `  ${serverBody}`,
      `fi`,
      `exec "${REAL_BUN}" "$@"`,
    ].join("\n"),
  );

  writeFileSync(
    path.join(dir, "server.js"),
    [
      `const http = require("http");`,
      `const port = parseInt(process.env.FORCE_PORT, 10) || ${port};`,
      `http.createServer((req, res) => {`,
      `  res.writeHead(200, { "content-type": "text/plain" });`,
      `  res.end("ok");`,
      `}).listen(port, "127.0.0.1");`,
    ].join("\n"),
  );

  const sensorStatus = opts.sensorStatus ?? 0;
  const perfStatus = opts.perfStatus ?? 0;
  sh(
    "node",
    [
      `if [ "$1" = "-e" ]; then exec "${REAL_NODE}" "$@"; fi`,
      `case "$*" in`,
      `  *perf-audit.mjs*)`,
      `    printf '%s\\n' "node $*" >> "$FIXTURE_STATE/node.log"`,
      `    exit ${perfStatus} ;;`,
      `  *e2e.mjs*|*viewport-audit.mjs*|*a11y-audit.mjs*|*console-audit.mjs*|*web-ui*)`,
      `    printf '%s\\n' "node $*" >> "$FIXTURE_STATE/node.log"`,
      `    exit ${sensorStatus} ;;`,
      `  *) exec "${REAL_NODE}" "$@" ;;`,
      `esac`,
    ].join("\n"),
  );

  return {
    dir,
    stateDir,
    port,
    env: {
      ...process.env,
      PATH: `${bin}:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin`,
      FIXTURE_STATE: stateDir,
      HOME: process.env.HOME ?? os.homedir(),
    } as unknown as NodeJS.ProcessEnv,
  };
}

function runSweep(fx: Fixture, extra: { args?: string[]; env?: Record<string, string>; timeout?: number } = {}) {
  return spawnSync("bash", [path.join(fx.dir, "repo", "scripts", "qa-e2e.sh"), ...(extra.args ?? [])], {
    cwd: fx.dir,
    env: { ...fx.env, ...(extra.env ?? {}) } as NodeJS.ProcessEnv,
    encoding: "utf8",
    timeout: extra.timeout ?? 60_000,
  });
}

const log = (fx: Fixture, name: string) => {
  try {
    return readFileSync(path.join(fx.stateDir, name), "utf8");
  } catch {
    return "";
  }
};

describe("scripts/qa-e2e.sh", () => {
  it("success runs exactly one strict verification call and exits 0", async () => {
    const fx = makeFixture({ serverMode: "ok" });
    const r = runSweep(fx);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("== do-harness verify --set verification --strict ==");
    const dh = log(fx, "dh.log").trim().split("\n").filter(Boolean);
    expect(dh.length).toBe(1);
    expect(dh[0]).toBe("do-harness verify --set verification --strict");
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("missing do-harness CLI exits nonzero before any server starts", () => {
    const fx = makeFixture({ serverMode: "ok", withDoHarness: false });
    const r = runSweep(fx);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("do-harness");
    expect(r.stderr).toContain(
      "https://github.com/d-o-hub/do-harness/releases/latest/download/install.sh | sh",
    );
    expect(r.stderr).not.toContain("raw.githubusercontent.com");
    expect(log(fx, "bun.log")).toBe("");
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("an occupied endpoint is rejected and the unrelated listener survives", async () => {
    const port = await freePort();
    const holder = spawn(REAL_NODE, ["-e", `require("net").createServer().listen(${port}, "127.0.0.1")`], {
      stdio: "ignore",
    });
    await new Promise((r) => setTimeout(r, 300));
    const fx = makeFixture({ serverMode: "ok", port });
    const r = runSweep(fx);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("already in use");
    expect(holder.pid).toBeDefined();
    expect(() => process.kill(holder.pid!, 0)).not.toThrow();
    expect(log(fx, "bun.log")).toBe("");
    holder.kill("SIGKILL");
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("a server that dies during readiness fails the sweep with the log tail and no sensors", () => {
    const fx = makeFixture({ serverMode: "die" });
    const r = runSweep(fx);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("exited before becoming ready");
    expect(r.stderr).toContain("EADDRINUSE");
    expect(log(fx, "dh.log")).toBe("");
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("readiness times out within the bounded budget and reports the log tail", () => {
    const fx = makeFixture({ serverMode: "hang" });
    const started = Date.now();
    const r = runSweep(fx, { env: { QA_E2E_READY_TIMEOUT: "2" }, timeout: 30_000 });
    const elapsed = Date.now() - started;
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("not ready on 127.0.0.1");
    expect(elapsed).toBeLessThan(15_000);
    expect(log(fx, "dh.log")).toBe("");
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("a failed verification sensor propagates a nonzero exit", () => {
    const fx = makeFixture({ serverMode: "ok", dhStatus: 1 });
    const r = runSweep(fx);
    expect(r.status).not.toBe(0);
    expect(r.stdout).toContain("== do-harness verify --set verification --strict ==");
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("QA_PERF=1 runs the perf phase and a perf failure fails the sweep", () => {
    const fx = makeFixture({ serverMode: "ok", perfStatus: 1 });
    const r = runSweep(fx, { env: { QA_PERF: "1" } });
    expect(r.status).not.toBe(0);
    expect(r.stdout).toContain("== performance budgets (Lighthouse CWV) ==");
    expect(log(fx, "node.log")).toContain("perf-audit.mjs");
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("--browser-only runs the labeled partial sweep without requiring the CLI", () => {
    const fx = makeFixture({ serverMode: "ok", withDoHarness: false, sensorStatus: 0 });
    const r = runSweep(fx, { args: ["--browser-only"] });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("PARTIAL browser sweep");
    const nodeLog = log(fx, "node.log");
    expect(nodeLog).toContain("e2e.mjs");
    expect(nodeLog).toContain("viewport-audit.mjs");
    expect(nodeLog).toContain("a11y-audit.mjs");
    expect(nodeLog).toContain("console-audit.mjs");
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("two concurrent sweeps never share pid state", async () => {
    const portA = await freePort();
    const portB = await freePort();
    const fxA = makeFixture({ serverMode: "ok", port: portA });
    const fxB = makeFixture({ serverMode: "ok", port: portB });
    const child = (fx: Fixture) =>
      spawn("bash", [path.join(fx.dir, "repo", "scripts", "qa-e2e.sh")], {
        cwd: fx.dir,
        env: fx.env,
        stdio: ["ignore", "pipe", "pipe"],
      });
    const collect = (p: ReturnType<typeof spawn>) =>
      new Promise<{ status: number | null; out: string; err: string }>((resolve) => {
        let out = "";
        let err = "";
        p.stdout?.on("data", (d) => (out += d));
        p.stderr?.on("data", (d) => (err += d));
        p.on("close", (status) => resolve({ status, out, err }));
      });
    const [a, b] = await Promise.all([collect(child(fxA)), collect(child(fxB))]);
    expect(a.status).toBe(0);
    expect(b.status).toBe(0);
    expect(a.err).not.toContain("qa-e2e.sh:");
    expect(b.err).not.toContain("qa-e2e.sh:");
    for (const fx of [fxA, fxB]) {
      const dh = log(fx, "dh.log").trim().split("\n").filter(Boolean);
      expect(dh.length).toBe(1);
      expect(dh[0]).toBe("do-harness verify --set verification --strict");
    }
    for (const fx of [fxA, fxB]) {
      rmSync(fx.dir, { recursive: true, force: true });
    }
  });
});
