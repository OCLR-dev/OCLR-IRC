const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { digest } = require('./distribution.cjs')

const appImageTools = [
  ['https://github.com/AppImage/appimagetool/releases/download/1.9.1/appimagetool-x86_64.AppImage', 'ed4ce84f0d9caff66f50bcca6ff6f35aae54ce8135408b3fa33abfc3cb384eb0'],
  ['https://github.com/AppImage/type2-runtime/releases/download/20251108/runtime-x86_64', '2fca8b443c92510f1483a883f60061ad09b46b978b2631c807cd873a47ec260d']
]

async function createLinuxPackages(source, downloads, expected, version) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'oclr-linux-'))
  try {
    const appDir = path.join(temp, 'OCLR-IRC.AppDir')
    const app = path.join(appDir, 'app')
    fs.mkdirSync(appDir)
    fs.cpSync(source, app, { recursive: true, verbatimSymlinks: true })
    fs.renameSync(path.join(app, 'OCLR IRC'), path.join(app, 'oclr-irc'))
    fs.renameSync(path.join(app, 'oclr-irc.png'), path.join(appDir, 'oclr-irc.png'))
    fs.rmSync(path.join(app, 'install-protocol.sh'))
    fs.rmSync(path.join(app, 'README.txt'))
    fs.copyFileSync('LICENSE', path.join(app, 'OCLR-LICENSE.txt'))
    fs.copyFileSync('resources/linux/oclr-irc.desktop', path.join(appDir, 'oclr-irc.desktop'))
    // Packager can leave owner-only modes in its output. Installed files must be readable by all users.
    execFileSync('chmod', ['-R', 'a+rX,go-w', app])

    const rpmVersion = version.replace(/-(.*)/, (_, suffix) => '~' + suffix.replaceAll('-', '.'))
    execFileSync('rpmbuild', ['-bb', '--define', `_topdir ${temp}`, '--define', `_sourcedir ${appDir}`,
      '--define', `oclr_version ${rpmVersion}`, path.resolve('scripts/oclr-irc.spec')], { stdio: 'inherit' })
    fs.copyFileSync(path.join(temp, 'RPMS', 'x86_64', `oclr-irc-${rpmVersion}-1.x86_64.rpm`), path.join(downloads, expected.installer.file))

    // FUSE mounts cannot run a setuid helper. Electron uses the user namespace sandbox.
    fs.rmSync(path.join(app, 'chrome-sandbox'))
    fs.copyFileSync('licenses/APPIMAGE-RUNTIME-LICENSE.txt', path.join(app, 'APPIMAGE-RUNTIME-LICENSE.txt'))
    fs.writeFileSync(path.join(appDir, 'AppRun'), '#!/bin/sh\nset -eu\napp_dir="$(dirname -- "$0")"\nexec "$app_dir/app/oclr-irc" "$@"\n', { mode: 0o755 })
    const tools = []
    for (const [url, sha256] of appImageTools) {
      const file = path.join(temp, path.basename(url))
      execFileSync('curl', ['--fail', '--location', '--retry', '3', '--output', file, url], { stdio: 'inherit' })
      if (await digest(file) !== sha256) throw new Error(`AppImage tool checksum mismatch: ${path.basename(file)}`)
      tools.push(file)
    }
    const [tool, runtime] = tools
    fs.chmodSync(tool, 0o755)
    const image = path.join(downloads, expected.appImage)
    execFileSync(tool, ['--runtime-file', runtime, appDir, image], {
      env: { ...process.env, ARCH: 'x86_64', APPIMAGE_EXTRACT_AND_RUN: '1' }, stdio: 'inherit'
    })
    fs.chmodSync(image, 0o755)
  } finally {
    fs.rmSync(temp, { recursive: true, force: true })
  }
}

module.exports = { createLinuxPackages }
