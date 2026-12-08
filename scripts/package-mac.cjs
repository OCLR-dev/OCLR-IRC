const { appleVerify, retryTransientTimestampSigning } = require('./apple-verify.cjs')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')
const { packageSparkle } = require('./package-sparkle.cjs')
const { updatePublicKey } = require('./update-assets.cjs')

async function main() {
  if (process.platform !== 'darwin') throw new Error('macOS packaging/signing must run on macOS')
  const mode = process.env.MAC_SIGNING_MODE || 'ad-hoc'
  if (!['ad-hoc', 'developer-id'].includes(mode)) throw new Error('Invalid macOS signing mode')
  const signed = mode === 'developer-id'
  if (signed && (!/^[a-f0-9]{40}$/i.test(process.env.MAC_SIGNING_IDENTITY || '') || !/^[A-Z0-9]{10}$/.test(process.env.MAC_TEAM_ID || '') || !process.env.MAC_KEYCHAIN_PATH || !process.env.MAC_NOTARY_PROFILE)) throw new Error('Developer ID signing setup is incomplete; refusing ad-hoc fallback')
  const { packager } = await import('@electron/packager')
  const sparkle = packageSparkle(updatePublicKey())
  const packagerOptions = {
    dir: '.', name: 'OCLR IRC', platform: 'darwin', arch: 'arm64',
    appBundleId: 'org.oclr.ref-tools',
    // macOS 26+ uses the native catalog without shrinking the legacy tile into a plate.
    // Keep ICNS for older macOS releases; Packager compiles the .icon before signing.
    icon: ['resources/icons/icon.icns', 'resources/icons/OCLR.icon'],
    protocols: [{name: 'OCLR IRC', schemes: ['oclr-irc']}],
    out: 'release', overwrite: true,
    ...sparkle.options,
    ignore: [/^\/(?:release(?:-input|-assets)?|spikes|docs|tests|src|scripts|artifacts|\.github)(?:\/|$)/],
    osxSign: {
      identity: signed ? process.env.MAC_SIGNING_IDENTITY : '-', keychain: signed ? process.env.MAC_KEYCHAIN_PATH : undefined, identityValidation: signed, continueOnError: false,
      preAutoEntitlements: false, preEmbedProvisioningProfile: false,
      // Hardened runtime + secure timestamp for notarized Developer ID builds.
      optionsForFile: file => ({ hardenedRuntime: signed, entitlements: file.includes('/Sparkle.framework/') ? [] : ['com.apple.security.cs.allow-jit'] })
    },
    osxNotarize: signed ? { keychainProfile: process.env.MAC_NOTARY_PROFILE, keychain: process.env.MAC_KEYCHAIN_PATH } : undefined
  }
  const outputs = await (signed ? retryTransientTimestampSigning(() => packager(packagerOptions)) : packager(packagerOptions)).finally(sparkle.cleanup)
  for (const output of outputs) {
    const app = path.join(output, 'OCLR IRC.app')
    execFileSync('codesign', ['--verify', '--deep', '--strict', '--verbose=2', app], { stdio: 'inherit' })
    if (signed) {
      const info = require('node:child_process').spawnSync('codesign', ['-d', '--verbose=4', app], { encoding: 'utf8' })
      if (info.status !== 0 || !info.stderr.includes(`TeamIdentifier=${process.env.MAC_TEAM_ID}`) || !/Authority=Developer ID Application:/.test(info.stderr) || !/flags=.*\bruntime\b/.test(info.stderr)) throw new Error('Developer ID/team/hardened runtime verification failed')
      await appleVerify('xcrun', ['stapler', 'validate', app])
      await appleVerify('spctl', ['--assess', '--type', 'execute', '--verbose=4', app])
    }
    fs.writeFileSync(path.join(output, 'mac-signing.json'), JSON.stringify({ codeSigning: mode, signed, notarized: signed, teamId: signed ? process.env.MAC_TEAM_ID : null }, null, 2) + '\n')
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
