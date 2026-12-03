const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { verifyDistribution } = require('./distribution.cjs')
const { verifyStartup } = require('./verify-archive.cjs')

async function main() {
  const downloads = path.resolve('release/downloads')
  const { installer, appImage, metadata } = await verifyDistribution(downloads, require('../package.json').version, process.env.GITHUB_SHA, 'linux', process.arch)
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'oclr-linux-qa-'))
  try {
    execFileSync('docker', ['run', '--rm', '--mount', `type=bind,source=${path.join(downloads, installer.file)},target=/oclr-irc.rpm,readonly`,
      'registry.opensuse.org/opensuse/tumbleweed:latest', 'bash', '-euc', [
        'cat /etc/os-release',
        'zypper --non-interactive --gpg-auto-import-keys install --no-recommends --allow-unsigned-rpm /oclr-irc.rpm',
        'rpm -V oclr-irc',
        'test "$(readlink /usr/bin/oclr-irc)" = /opt/oclr-irc/oclr-irc',
        'test "$(stat -c %u:%g:%a /opt/oclr-irc/chrome-sandbox)" = 0:0:4755',
        'grep -Fx "Exec=oclr-irc %u" /usr/share/applications/oclr-irc.desktop',
        'grep -Fx "MimeType=x-scheme-handler/oclr-irc;" /usr/share/applications/oclr-irc.desktop',
        'test "$(runuser -u nobody -- env ELECTRON_RUN_AS_NODE=1 oclr-irc -p process.versions.electron)" = "$1"',
        'test "$(runuser -u nobody -- env ELECTRON_RUN_AS_NODE=1 oclr-irc -p \'require("/opt/oclr-irc/build-info.json").version\')" = "$2"',
        'zypper --non-interactive remove oclr-irc',
        'test ! -e /opt/oclr-irc && test ! -L /usr/bin/oclr-irc && test ! -e /usr/share/applications/oclr-irc.desktop'
      ].join('\n'), 'oclr-rpm-qa', metadata.electron, metadata.version], { stdio: 'inherit', timeout: 300000 })

    const image = path.join(downloads, appImage)
    execFileSync(image, ['--appimage-extract'], { cwd: temp, stdio: 'ignore', timeout: 60000 })
    const extracted = path.join(temp, 'squashfs-root')
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(extracted, 'app/build-info.json'), 'utf8')), metadata)
    assert.deepEqual(fs.readFileSync(path.join(extracted, 'oclr-irc.png')), fs.readFileSync('resources/icons/icon-256.png'))
    assert.equal(fs.existsSync(path.join(extracted, 'app/chrome-sandbox')), false)
    await verifyStartup(image, path.join(temp, 'profile'), metadata, { APPIMAGE_EXTRACT_AND_RUN: '1' })
    console.log('Tumbleweed RPM installation, unprivileged Electron runtime and removal passed. AppImage offline login smoke passed.')
  } finally {
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1 })
