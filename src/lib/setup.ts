import { releaseAssetUrl } from './releases'

/* Facts in this file come from the upstream do-harness README (Use in
   another repo, Configuration, CI) and docs/adoption.md (Initialize the
   repository, Cross-stack command recipes, Web pack configuration, CI
   snippets). Keep the pack list, commands, and notes in sync with both. */

const ADOPTION_URL =
  'https://github.com/d-o-hub/do-harness/blob/main/docs/adoption.md'

export const SETUP_PACKS = [
  {
    id: 'rust',
    label: 'Rust',
    summary:
      'Rust sensor pack: fmt, check, clippy, test, doctest, loc, deps, audit, commitlint, release-preflight.',
    note: 'Plain init detects Cargo.toml. An empty directory bootstraps rust.',
    guideHref: `${ADOPTION_URL}#rust`,
    guideLabel: 'Rust recipes',
  },
  {
    id: 'node',
    label: 'Node',
    summary: 'Node/JS/TS pack: typecheck, lint, test, build.',
    note: 'Plain init selects node when package.json proves a supported command.',
    guideHref: `${ADOPTION_URL}#nodetypescript`,
    guideLabel: 'Node and TypeScript recipes',
  },
  {
    id: 'python',
    label: 'Python',
    summary: 'Python pack: ruff lint/format, optional typecheck, pytest.',
    note: 'Plain init detects Python markers: pyproject.toml, requirements.txt, setup.py, setup.cfg, or tox.ini.',
    guideHref: `${ADOPTION_URL}#python`,
    guideLabel: 'Python recipes',
  },
  {
    id: 'go',
    label: 'Go',
    summary: 'Go pack: gofmt, go vet/test, optional staticcheck.',
    note: 'Plain init detects go.mod.',
    guideHref: `${ADOPTION_URL}#go`,
    guideLabel: 'Go recipes',
  },
  {
    id: 'web',
    label: 'Web',
    summary:
      'Web UI audit pack: viewport text, axe accessibility, console noise, performance, visual diffs, i18n.',
    note: 'init --language web scaffolds the pack. The audit sensors SKIP until WEB_AUDIT_ROUTES is set, and --strict treats a SKIP as a failure.',
    guideHref: `${ADOPTION_URL}#web-pack-configuration`,
    guideLabel: 'Web pack configuration',
  },
  {
    id: 'generic',
    label: 'Generic',
    summary:
      'No built-in sensors. Add your own [[sensors]] entries to do-harness.toml.',
    note: 'Zero sensors exit 0 flagged VACUOUS in the JSON report. It is not verification evidence.',
    guideHref: `${ADOPTION_URL}#configure-sensors-for-your-stack`,
    guideLabel: 'Hand-declared sensor configuration',
  },
] as const

export type PackId = (typeof SETUP_PACKS)[number]['id']

export const CI_PROVIDERS = [
  { value: 'github', label: 'GitHub Actions' },
  { value: 'gitlab', label: 'GitLab CI' },
] as const
export type CiProvider = (typeof CI_PROVIDERS)[number]['value']

export const CI_FORMATS = [
  { value: 'json', label: 'JSON' },
  { value: 'junit', label: 'JUnit' },
] as const
export type CiFormat = (typeof CI_FORMATS)[number]['value']

type SetupStep = {
  label: string
  command: string
  note: string
}

export function setupSteps(packId: PackId): SetupStep[] {
  const steps: SetupStep[] = [
    {
      label: 'Initialize the workspace',
      command: `do-harness init --language ${packId}`,
      note: 'Write the contract, skills, sensor config, and local state for this pack.',
    },
  ]

  if (packId === 'web') {
    steps.push({
      label: 'Wire the web pack',
      command: 'do-harness setup web',
      note: 'Check or install the peer dependencies and write the WEB_AUDIT_* block to do-harness.toml. Pass --yes to skip the prompt; without it, non-interactive runs exit 2 when dependencies are missing.',
    })
  }

  steps.push(
    {
      label: 'Install the hooks',
      command: 'do-harness hook install',
      note: 'Install the managed pre-commit, commit-msg, and pre-push hooks.',
    },
    {
      label: 'Run diagnostics',
      command: 'do-harness doctor',
      note: 'Check binary resolution, git hooks, and state database migration skew.',
    },
    {
      label: 'Verify the change',
      command: 'do-harness verify --set verification --changed --strict',
      note: 'Run the verification signal set on the current change.',
    },
  )

  return steps
}

function pinnedInstall(tag: string): string {
  return `curl -fsSL ${releaseAssetUrl(tag, 'install.sh')} | sh -s -- --version ${tag}`
}

export function ciSnippet({
  provider,
  format,
  tag,
}: {
  provider: CiProvider
  format: CiFormat
  tag: string
}): string {
  const install = pinnedInstall(tag)
  const verify = `do-harness verify --set verification --format ${format} --strict`
  const verifyWithOutput = format === 'junit' ? `${verify} > junit.xml` : verify

  if (provider === 'github') {
    const report =
      format === 'junit'
        ? [
            '- name: Publish test report',
            '  if: always()',
            '  uses: actions/upload-artifact@v4',
            '  with:',
            '    name: verify-junit',
            '    path: junit.xml',
          ].join('\n')
        : null

    return [
      '- name: Install do-harness',
      '  run: |',
      `    ${install}`,
      '    echo "$HOME/.local/bin" >> "$GITHUB_PATH"',
      '- name: Verify',
      '  env:',
      '    CI: "true"',
      '    DO_HARNESS_REQUIRE_TOOLS: "1"',
      `  run: ${verifyWithOutput}`,
      ...(report ? [report] : []),
    ].join('\n')
  }

  const script = [
    `    - ${install}`,
    '    - export PATH="$HOME/.local/bin:$PATH"',
    '    - export CI=true DO_HARNESS_REQUIRE_TOOLS=1',
    `    - ${verifyWithOutput}`,
  ].join('\n')

  const artifacts =
    format === 'junit'
      ? ['  artifacts:', '    when: always', '    reports:', '      junit: junit.xml'].join(
          '\n',
        )
      : null

  return ['verify:', '  script:', script, ...(artifacts ? [artifacts] : [])].join(
    '\n',
  )
}
