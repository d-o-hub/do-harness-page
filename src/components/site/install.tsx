import { ArrowUpRight } from 'lucide-react'
import { releaseAssetUrl } from '@/lib/releases'
import { Reveal } from './reveal'
import { SectionHeader } from './section-header'
import { CopyButton } from './copy-button'
import { SetupBuilder } from './setup-builder'
import { CiBuilder } from './ci-builder'

const REPO_URL = 'https://github.com/d-o-hub/do-harness'

const LINK_CLASS =
  'font-medium text-foreground underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-foreground'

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
          <SectionHeader
            index="04"
            label="Install paths"
            id="install-heading"
            title="Install"
            lead={
              <>
                <p>
                  Prebuilt binaries for Linux, macOS, and Windows. The installer
                  checks the SHA-256 checksum before anything lands on PATH.{' '}
                  <a
                    href={installScriptHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={LINK_CLASS}
                  >
                    Read install.sh before running it.
                  </a>
                </p>
                {latestVersion && (
                  <p className="mt-4 text-sm text-muted-foreground">
                    Latest release:{' '}
                    <a
                      href={`${REPO_URL}/releases/tag/${latestVersion}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`font-mono text-[13px] ${LINK_CLASS}`}
                    >
                      {latestVersion}
                    </a>
                  </p>
                )}
                {upstreamCommit && (
                  <p
                    className="mt-2 text-sm text-muted-foreground"
                    data-upstream-commit={upstreamCommit}
                  >
                    Latest main:{' '}
                    <a
                      href={`${REPO_URL}/commit/${upstreamCommit}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`font-mono text-[13px] ${LINK_CLASS}`}
                    >
                      {upstreamCommit.slice(0, 7)}
                    </a>
                  </p>
                )}
              </>
            }
          />
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:mt-16 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            <div className="divide-y divide-border border-y border-border">
              {methods.map((m, i) => (
                <Reveal key={m.label} delay={Math.min(i * 0.05, 0.2)}>
                  <div className="grid gap-3 py-6 md:grid-cols-[8.5rem_minmax(0,1fr)] md:gap-6">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <h3 className="text-[15px] font-medium">{m.label}</h3>
                    </div>

                    <div className="min-w-0">
                      <p className="max-w-[62ch] text-pretty text-sm leading-relaxed text-muted-foreground">
                        {m.label === 'Source' && latestVersion ? (
                          <>
                            Compile{' '}
                            <a
                              href={`${REPO_URL}/releases/tag/${latestVersion}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-release-version={latestVersion}
                              className={LINK_CLASS}
                            >
                              {latestVersion}
                            </a>{' '}
                            from crates.io on a Rust 1.85+ toolchain.
                          </>
                        ) : (
                          m.desc
                        )}
                      </p>

                      {m.href ? (
                        <div className="cmd mt-3 flex items-center gap-1.5 py-2 pl-3.5 pr-3.5">
                          <a
                            href={m.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex min-h-6 items-center gap-1 font-mono text-sm ${LINK_CLASS}`}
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
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          <Reveal delay={0.1} className="min-w-0 lg:col-span-5">
            <SetupBuilder />
          </Reveal>

          <Reveal className="min-w-0 lg:col-span-12">
            <CiBuilder installerVersion={installerVersion} />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
