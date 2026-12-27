import { describe, expect, test } from 'bun:test'
import {
  CI_FORMATS,
  CI_PROVIDERS,
  SETUP_PACKS,
  ciSnippet,
  setupSteps,
} from '../src/lib/setup'

const PACK_IDS = ['rust', 'node', 'python', 'go', 'web', 'generic'] as const
const TAG = 'v0.13.0'
const INSTALLER_URL =
  'https://github.com/d-o-hub/do-harness/releases/download/v0.13.0/install.sh'

describe('setup builder pack data', () => {
  test('lists all six upstream packs', () => {
    expect(SETUP_PACKS.map((pack) => pack.id)).toEqual([...PACK_IDS])
  })

  test('each pack uses the explicit init language and its adoption guide anchor', () => {
    for (const pack of SETUP_PACKS) {
      const steps = setupSteps(pack.id)
      expect(steps[0]?.command).toBe(`do-harness init --language ${pack.id}`)
      expect(pack.guideHref).toContain(
        `https://github.com/d-o-hub/do-harness/blob/main/docs/adoption.md#`,
      )
    }
  })

  test('only the web pack adds the setup web step', () => {
    expect(
      setupSteps('web').some((step) => step.command === 'do-harness setup web'),
    ).toBe(true)
    for (const id of PACK_IDS.filter((pack) => pack !== 'web')) {
      expect(
        setupSteps(id).some((step) => step.command.startsWith('do-harness setup web')),
      ).toBe(false)
    }
  })

  test('all packs share hooks, doctor, and strict local verification', () => {
    for (const id of PACK_IDS) {
      const commands = setupSteps(id).map((step) => step.command)
      expect(commands).toContain('do-harness hook install')
      expect(commands).toContain('do-harness doctor')
      expect(commands).toContain(
        'do-harness verify --set verification --changed --strict',
      )
    }
  })

  test('web and generic states stay explicit', () => {
    const web = SETUP_PACKS.find((pack) => pack.id === 'web')
    const generic = SETUP_PACKS.find((pack) => pack.id === 'generic')
    const setupWeb = setupSteps('web').find(
      (step) => step.command === 'do-harness setup web',
    )
    const rust = SETUP_PACKS.find((pack) => pack.id === 'rust')
    expect(web?.note).toContain('WEB_AUDIT_ROUTES')
    expect(web?.note).toContain('audit sensors SKIP')
    expect(setupWeb?.note).toContain('--yes')
    expect(setupWeb?.note).toContain('exit 2')
    expect(rust?.summary).toContain('doctest')
    expect(rust?.summary).toContain('release-preflight')
    expect(generic?.summary).toContain('No built-in sensors')
    expect(generic?.note).toContain('VACUOUS')
    expect(generic?.note).toContain('not verification evidence')
  })
})

describe('CI snippets', () => {
  for (const { value: provider } of CI_PROVIDERS) {
    for (const { value: format } of CI_FORMATS) {
      test(`${provider} ${format} snippet pins the release and runs strict verification`, () => {
        const snippet = ciSnippet({ provider, format, tag: TAG })
        expect(snippet).toContain(`${INSTALLER_URL} | sh -s -- --version ${TAG}`)
        expect(snippet).toContain(
          `do-harness verify --set verification --format ${format} --strict`,
        )
        expect(snippet).toContain('DO_HARNESS_REQUIRE_TOOLS')
        expect(snippet).toContain('CI')
        expect(snippet).not.toContain('raw.githubusercontent.com')
        expect(snippet).not.toMatch(/[\u2013\u2014]/)

        if (provider === 'github') {
          expect(snippet).toContain('echo "$HOME/.local/bin" >> "$GITHUB_PATH"')
          expect(snippet).toContain('DO_HARNESS_REQUIRE_TOOLS: "1"')
          expect(snippet).not.toContain('verify:\n  script:')
          if (format === 'junit') {
            expect(snippet).toContain('> junit.xml')
            expect(snippet).toContain('actions/upload-artifact@v4')
          } else {
            expect(snippet).not.toContain('junit.xml')
          }
        } else {
          expect(snippet).toContain('verify:\n  script:')
          expect(snippet).toContain('export PATH="$HOME/.local/bin:$PATH"')
          expect(snippet).toContain('export CI=true DO_HARNESS_REQUIRE_TOOLS=1')
          if (format === 'junit') {
            expect(snippet).toContain('> junit.xml')
            expect(snippet).toContain('junit: junit.xml')
          } else {
            expect(snippet).not.toContain('junit.xml')
          }
        }
      })
    }
  }
})
