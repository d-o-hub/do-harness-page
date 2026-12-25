import { ArrowUpRight } from 'lucide-react'
import { releaseAssetUrl } from '@/lib/releases'
import { Reveal } from './reveal'
import { CopyButton } from './copy-button'

const REPO_URL = 'https://github.com/d-o-hub/do-harness'

type InstallMethod = {
  label: string
  desc: string
  cmd?: string
  href?: string
  linkLabel?: string
}

const METHODS: InstallMethod[] = [
  {
    label: 'npx',
    desc: 'Zero install, Node 18 and up. On Windows x64 the wrapper fetches the release binary on first use, checksum-verified.',
    cmd: 'npx do-harness init',
  },
  {
    label: 'Windows',
    desc: 'Release zip, SHA-256 checksummed. npm cannot carry the win32 package name, so the zip is the canonical Windows artifact.',
    href: `${REPO_URL}/releases`,
    linkLabel: 'Download the release zip',
  },
  {
    label: 'Shell',
    desc: 'Checksum-verified binary into ~/.local/bin.',
  },
  {
    label: 'Cargo',
    desc: 'Prebuilt release through cargo-binstall.',
    cmd: 'cargo binstall do-harness',
  },
  {
    label: 'Source',
    desc: 'Compile the current release from crates.io on a Rust 1.85+ toolchain. Since v0.11.0 the harness crates and the maintained libSQL fork are published there.',
    cmd: 'cargo install do-harness --locked',
  },
]

const WIRE_STEPS = [
  {
    cmd: 'do-harness init',
    note: 'Detects the pack, writes the contract, runs a first verification.',
  },
  {
    cmd: 'do-harness hook install',
    note: 'Gates commits and pushes through the sensors.',
  },
  {
    cmd: 'do-harness verify --set verification --changed --strict',
    note: 'The suite a change has to pass before it counts as done.',
  },
]

const CI_CMD =
  'do-harness verify --format json --evidence .do-harness/evidence.json --strict'

export function Install({
  scriptChecksum,
  latestVersion,
  installerVersion,
  upstreamCommit,
}: {
  scriptChecksum:
    | { hash: string; fetchedAt: string }
    | null
  latestVersion: string | null
  /** Latest release tag when its release carries the installer assets;
      null degrades the shell row and checksum row instead of using main. */
  installerVersion: string | null
  upstreamCommit: string | null
}) {
  const shellCommand = installerVersion
    ? `curl -fsSL ${releaseAssetUrl(installerVersion, 'install.sh')} | sh`
    : null
  const installScriptHref = installerVersion
    ? releaseAssetUrl(installerVersion, 'install.sh')
    : `${REPO_URL}/releases`
  const methods = METHODS.map((m) =>
    m.label !== 'Shell'
      ? m
      : shellCommand
        ? { ...m, cmd: shellCommand }
        : {
            ...m,
            href: `${REPO_URL}/releases`,
            linkLabel: 'Open the releases page',
          },
  )

  return (
    <section
      id="install"
      aria-labelledby="install-heading"
      className="scroll-mt-24 border-t border-border"
    >
      <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8 md:py-28">
        <Reveal>
          <h2
            id="install-heading"
            className="max-w-[24ch] text-balance text-[clamp(1.9rem,3.4vw,2.9rem)] font-semibold leading-[1.12] tracking-[-0.02em]"
          >
            Install
          </h2>
          <p className="mt-5 max-w-[60ch] text-pretty text-[17px] leading-relaxed text-muted-foreground">
            Prebuilt binaries for Linux, macOS, and Windows. The installer
            checks the SHA-256 checksum before anything lands on PATH.{' '}
            <a
              href={installScriptHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
            >
              Read install.sh before running it.
            </a>
          </p>
          {latestVersion && (
            <p className="mt-3 text-sm text-muted-foreground">
              Latest release:{' '}
              <a
                href={`${REPO_URL}/releases/tag/${latestVersion}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              >
                {latestVersion}
              </a>
            </p>
          )}
          {upstreamCommit && (
            <p
              className="mt-3 text-sm text-muted-foreground"
              data-upstream-commit={upstreamCommit}
            >
              Latest main:{' '}
              <a
                href={`${REPO_URL}/commit/${upstreamCommit}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              >
                {upstreamCommit.slice(0, 7)}
              </a>
            </p>
          )}
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            <div className="divide-y divide-border border-y border-border">
              {methods.map((m, i) => (
                <Reveal key={m.label} delay={Math.min(i * 0.05, 0.2)}>
                  <div className="py-6">
                    <div className="flex flex-col gap-0.5 md:flex-row md:items-baseline md:justify-between md:gap-6">
                      <h3 className="text-[15px] font-medium">{m.label}</h3>
                      <p className="text-pretty text-sm text-muted-foreground">
                        {m.label === 'Source' && latestVersion ? (
                          <>
                            Compile{' '}
                            <a
                              href={`${REPO_URL}/releases/tag/${latestVersion}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-release-version={latestVersion}
                              className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
                            >
                              {latestVersion}
                            </a>{' '}
                            from crates.io on a Rust 1.85+ toolchain.
                          </>
                        ) : (
                          m.desc
                        )}
                      </p>
                    </div>
                    {m.href ? (
                      <div className="cmd mt-3 flex items-center gap-1.5 py-2 pl-3.5 pr-3.5">
                        <a
                          href={m.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-6 items-center gap-1 font-mono text-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
                        >
                          {m.linkLabel}
                          <ArrowUpRight
                            className="size-4"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        </a>
                      </div>
                    ) : (
                      <div
                        className="cmd mt-3 flex items-center gap-1 py-2 pl-3.5 pr-1.5"
                        data-copy-row
                      >
                        <code
                          data-copy-text
                          className="min-w-0 flex-1 break-words text-foreground"
                        >
                          {m.cmd}
                        </code>
                        <CopyButton
                          command={m.cmd ?? ''}
                          label={`Copy ${m.label} command`}
                        />
                      </div>
                    )}
                    {m.label === 'Shell' && scriptChecksum !== null && (
                      <div
                        className="mt-2"
                        data-copy-row
                        data-install-sha256={scriptChecksum.hash}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                            install.sh &middot; sha256 &middot; fetched{' '}
                            {scriptChecksum.fetchedAt} UTC
                          </span>
                          <CopyButton
                            command={scriptChecksum.hash}
                            label="Copy install.sh checksum"
                          />
                        </div>
                        <code
                          data-copy-text
                          className="mt-1 block break-all font-mono text-[12.5px] leading-relaxed text-foreground"
                        >
                          {scriptChecksum.hash}
                        </code>
                      </div>
                    )}
                    {m.label === 'Shell' && scriptChecksum === null && (
                      <div className="mt-2" data-install-sha256="unavailable">
                        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                          install.sh &middot; sha256 unavailable
                        </span>
                        <p className="mt-1 font-mono text-[12.5px] leading-relaxed text-muted-foreground">
                          checksum fetch failed &middot; verify with{' '}
                          <code className="text-foreground">shasum -a 256</code> after
                          download
                        </p>
                      </div>
                    )}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          <Reveal delay={0.1} className="lg:col-span-5">
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-sm font-medium">Wire it in</h3>
              <ol className="mt-5 space-y-5">
                {WIRE_STEPS.map((s) => (
                  <li key={s.cmd}>
                    <div className="cmd overflow-x-auto px-3.5 py-2.5">
                      <code className="break-words text-foreground">{s.cmd}</code>
                    </div>
                    <p className="mt-1.5 text-pretty text-sm leading-relaxed text-muted-foreground">
                      {s.note}
                    </p>
                  </li>
                ))}
              </ol>

              <div className="mt-7 border-t border-border pt-6">
                <h4 className="text-sm font-medium">In CI</h4>
                <div className="cmd mt-3 overflow-x-auto px-3.5 py-2.5">
                  <code className="break-words text-foreground">{CI_CMD}</code>
                </div>
                <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">
                  Exit 0 passes, 1 fails, 2 means usage or config error, or
                  nothing runnable. A run that selects zero sensors exits 0 but
                  is flagged <code className="text-foreground">vacuous</code> in
                  the JSON report, it is not verification evidence. No build
                  step required.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
