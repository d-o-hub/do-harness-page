import { describe, expect, test } from 'bun:test'
import {
  hasInstallerAssets,
  parseInstallSha256,
  releaseAssetUrl,
} from '../src/lib/releases'

const DIGEST =
  '6d0ba39e9954632609663d3d47d6188df5c61050cbd281625ffadbe2f509d811'

describe('release installer assets', () => {
  test('releaseAssetUrl pins the tag and the asset name', () => {
    expect(releaseAssetUrl('v0.14.0', 'install.sh')).toBe(
      'https://github.com/d-o-hub/do-harness/releases/download/v0.14.0/install.sh',
    )
    expect(releaseAssetUrl('v0.14.0', 'install.sh.sha256')).toBe(
      'https://github.com/d-o-hub/do-harness/releases/download/v0.14.0/install.sh.sha256',
    )
  })

  test('parseInstallSha256 accepts the release checksum format', () => {
    expect(parseInstallSha256(`${DIGEST}  install.sh\n`)).toBe(DIGEST)
    expect(parseInstallSha256(`${DIGEST} *install.sh`)).toBe(DIGEST)
    expect(parseInstallSha256(`${DIGEST.toUpperCase()}  INSTALL.SH\n`)).toBe(
      DIGEST,
    )
  })

  test('parseInstallSha256 rejects other files and malformed digests', () => {
    expect(parseInstallSha256(`${DIGEST}  checksums.txt`)).toBeNull()
    expect(parseInstallSha256(`${DIGEST}  install.sh\nextra`)).toBeNull()
    expect(parseInstallSha256('not-a-digest  install.sh')).toBeNull()
    expect(parseInstallSha256('')).toBeNull()
  })

  test('hasInstallerAssets requires both release assets', () => {
    expect(
      hasInstallerAssets([
        { name: 'install.sh' },
        { name: 'install.sh.sha256' },
      ]),
    ).toBe(true)
    expect(hasInstallerAssets([{ name: 'install.sh' }])).toBe(false)
    expect(hasInstallerAssets([{ name: 'install.sh.sha256' }])).toBe(false)
    expect(hasInstallerAssets([{ name: 'checksums.txt' }])).toBe(false)
    expect(hasInstallerAssets([])).toBe(false)
    expect(hasInstallerAssets(undefined)).toBe(false)
    expect(hasInstallerAssets(['install.sh', 'install.sh.sha256'])).toBe(false)
  })
})
