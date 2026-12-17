import { describe, expect, it } from "bun:test";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dir, "..");
const SCRIPT = path.join(REPO_ROOT, "scripts", "install-cli.sh");

interface Fixture {
  dir: string;
  home: string;
  state: string;
  githubPath: string;
  installerSha256: string;
  env: NodeJS.ProcessEnv;
}

function makeFixture(opts: { curlFailures?: number; installBinary?: boolean; binaryVersion?: string } = {}): Fixture {
  const dir = mkdtempSync(path.join(os.tmpdir(), "install-cli-fixture-"));
  const bin = path.join(dir, "bin");
  const home = path.join(dir, "home");
  const state = path.join(dir, "state");
  const githubPath = path.join(dir, "github_path");
  mkdirSync(bin);
  mkdirSync(home);
  mkdirSync(state);
  writeFileSync(githubPath, "");

  const installer = path.join(dir, "install.sh");
  const installBinary = opts.installBinary ?? true;
  const binaryVersion = opts.binaryVersion ?? "0.0.0-fixture";
  const installLines = installBinary
    ? [
        `mkdir -p "${home}/.local/bin"`,
        `printf '#!/bin/sh\\nprintf "%%s\\\\n" "do-harness ${binaryVersion}"\\n' > "${home}/.local/bin/do-harness"`,
        `chmod +x "${home}/.local/bin/do-harness"`,
      ]
    : [":"];
  writeFileSync(
    installer,
    [
      "#!/bin/sh",
      `printf '%s\\n' "installer version=\${DO_HARNESS_VERSION:-latest}" >> "${state}/installer.log"`,
      ...installLines,
      "exit 0",
    ].join("\n"),
  );

  const curl = path.join(bin, "curl");
  writeFileSync(
    curl,
    [
      "#!/bin/sh",
      `printf '%s\\n' "curl $*" >> "${state}/curl.log"`,
      `count=$(wc -l < "${state}/curl.log")`,
      `if [ "$count" -le "${opts.curlFailures ?? 0}" ]; then`,
      '  echo "curl: (22) simulated transient failure" >&2',
      "  exit 22",
      "fi",
      "out=",
      "prev=",
      'for arg in "$@"; do',
      '  if [ "$prev" = "-o" ]; then out="$arg"; fi',
      '  prev="$arg"',
      "done",
      'if [ -z "$out" ]; then echo "curl: missing -o" >&2; exit 2; fi',
      `cp "${installer}" "$out"`,
      "exit 0",
    ].join("\n"),
  );
  chmodSync(curl, 0o755);

  const installerSha256 = createHash("sha256").update(readFileSync(installer)).digest("hex");

  return {
    dir,
    home,
    state,
    githubPath,
    installerSha256,
    env: {
      ...process.env,
      PATH: `${bin}:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin`,
      HOME: home,
      GITHUB_PATH: githubPath,
      FIXTURE_STATE: state,
      DO_HARNESS_INSTALL_DELAY: "0",
      DO_HARNESS_INSTALL_SHA256: installerSha256,
    } as unknown as NodeJS.ProcessEnv,
  };
}

function runScript(fx: Fixture, extraEnv: Record<string, string> = {}) {
  return spawnSync("bash", [SCRIPT], {
    env: { ...fx.env, ...extraEnv } as NodeJS.ProcessEnv,
    encoding: "utf8",
    timeout: 20_000,
  });
}

function countLines(file: string): number {
  try {
    return readFileSync(file, "utf8").trim().split("\n").filter(Boolean).length;
  } catch {
    return 0;
  }
}

describe("scripts/install-cli.sh", () => {
  it("retries a transient download failure and installs on a later attempt", () => {
    const fx = makeFixture({ curlFailures: 2 });
    const r = runScript(fx);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("attempt 1/3");
    expect(r.stdout).toContain("attempt 2/3");
    expect(r.stdout).toContain("attempt 3/3");
    expect(r.stdout).toContain("do-harness 0.0.0-fixture");
    expect(countLines(path.join(fx.state, "curl.log"))).toBe(3);
    expect(countLines(path.join(fx.state, "installer.log"))).toBe(1);
    expect(readFileSync(fx.githubPath, "utf8").trim()).toBe(path.join(fx.home, ".local", "bin"));
    expect(existsSync(path.join(fx.home, ".local", "bin", "do-harness"))).toBe(true);
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("succeeds on the first attempt without a retry", () => {
    const fx = makeFixture();
    const r = runScript(fx);
    expect(r.status).toBe(0);
    expect(countLines(path.join(fx.state, "curl.log"))).toBe(1);
    expect(r.stderr).not.toContain("retrying");
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("gives up after the attempt budget with an explicit diagnostic", () => {
    const fx = makeFixture({ curlFailures: 99 });
    const r = runScript(fx);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("after 3 attempt(s)");
    expect(countLines(path.join(fx.state, "curl.log"))).toBe(3);
    expect(readFileSync(fx.githubPath, "utf8")).toBe("");
    expect(existsSync(path.join(fx.home, ".local", "bin", "do-harness"))).toBe(false);
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("passes a pinned version through and accepts the matching binary", () => {
    const fx = makeFixture({ binaryVersion: "9.9.9" });
    const r = runScript(fx, { DO_HARNESS_VERSION: "v9.9.9" });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("do-harness 9.9.9");
    expect(readFileSync(path.join(fx.state, "installer.log"), "utf8")).toContain(
      "installer version=v9.9.9",
    );
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("fails when the installed binary does not report the pinned version", () => {
    const fx = makeFixture({ binaryVersion: "0.0.0-fixture" });
    const r = runScript(fx, { DO_HARNESS_VERSION: "v9.9.9" });
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("not the pinned v9.9.9");
    expect(r.stderr).toContain("after 3 attempt(s)");
    expect(countLines(path.join(fx.state, "curl.log"))).toBe(3);
    expect(readFileSync(fx.githubPath, "utf8")).toBe("");
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("retries when the installer exits zero but installs no binary", () => {
    const fx = makeFixture({ installBinary: false });
    const r = runScript(fx);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("did not answer --version");
    expect(r.stderr).toContain("after 3 attempt(s)");
    expect(countLines(path.join(fx.state, "curl.log"))).toBe(3);
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("never executes a changed installer whose digest does not match the pinned one", () => {
    const fx = makeFixture();
    const marker = path.join(fx.dir, "changed-marker");
    writeFileSync(
      path.join(fx.dir, "install.sh"),
      ["#!/bin/sh", `printf 'tampered\\n' >> "${marker}"`, "exit 0"].join("\n"),
    );
    const r = runScript(fx);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("SHA-256 check");
    expect(r.stderr).toContain("after 3 attempt(s)");
    expect(countLines(path.join(fx.state, "curl.log"))).toBe(3);
    expect(countLines(path.join(fx.state, "installer.log"))).toBe(0);
    expect(existsSync(marker)).toBe(false);
    expect(existsSync(path.join(fx.home, ".local", "bin", "do-harness"))).toBe(false);
    expect(readFileSync(fx.githubPath, "utf8")).toBe("");
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("accepts a valid installer in the latest and the pinned binary cases", () => {
    const latest = makeFixture({ binaryVersion: "0.0.0-fixture" });
    const latestRun = runScript(latest);
    expect(latestRun.status).toBe(0);
    expect(latestRun.stdout).toContain("do-harness 0.0.0-fixture");
    rmSync(latest.dir, { recursive: true, force: true });

    const pinned = makeFixture({ binaryVersion: "9.9.9" });
    const pinnedRun = runScript(pinned, { DO_HARNESS_VERSION: "v9.9.9" });
    expect(pinnedRun.status).toBe(0);
    expect(pinnedRun.stdout).toContain("do-harness 9.9.9");
    rmSync(pinned.dir, { recursive: true, force: true });
  });

  it("requires a digest when the installer URL is overridden and downloads nothing otherwise", () => {
    const fx = makeFixture();
    const env = { ...fx.env } as Record<string, string | undefined>;
    delete env.DO_HARNESS_INSTALL_SHA256;
    const r = spawnSync("bash", [SCRIPT], {
      env: {
        ...env,
        DO_HARNESS_INSTALL_URL: "https://example.invalid/install.sh",
      } as unknown as NodeJS.ProcessEnv,
      encoding: "utf8",
      timeout: 20_000,
    });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("pair it with DO_HARNESS_INSTALL_SHA256");
    expect(countLines(path.join(fx.state, "curl.log"))).toBe(0);
    rmSync(fx.dir, { recursive: true, force: true });
  });

  it("rejects a digest override that is not 64 lowercase hex digits", () => {
    const fx = makeFixture();
    const r = runScript(fx, { DO_HARNESS_INSTALL_SHA256: "deadbeef" });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("64 lowercase hex digits");
    expect(countLines(path.join(fx.state, "curl.log"))).toBe(0);
    rmSync(fx.dir, { recursive: true, force: true });
  });
});
