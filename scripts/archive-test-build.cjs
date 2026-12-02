const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const { distribution } = require('./distribution.cjs')
const { updatePublicKey } = require('./update-assets.cjs')

async function main() {
  const version = require('../package.json').version
  const sha = process.env.GITHUB_SHA
  if (!/^[0-9]+\.[0-9]+\.[0-9]+(?:-[a-zA-Z0-9.-]+)?$/.test(version) || !/^[a-f0-9]{40}$/.test(sha || '')) throw new Error('Invalid build identity')
  if (!(process.platform === 'darwin' && process.arch === 'arm64') && !(['win32', 'linux'].includes(process.platform) && process.arch === 'x64')) throw new Error('Unsupported package platform/architecture')
  const platform = process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'macos' : 'linux'
  const folder = `OCLR IRC-${process.platform}-${process.arch}`
  const source = path.resolve('release', folder)
  if (!fs.statSync(source).isDirectory()) throw new Error('Packaged app is missing')
  const { name, installer, appImage } = distribution(version, sha, platform, process.arch)
  const downloads = path.resolve('release/downloads')
  fs.mkdirSync(downloads, { recursive: true })
  const signing = platform === 'macos' ? JSON.parse(fs.readFileSync(path.join(source, 'mac-signing.json'), 'utf8')) : { signed: false, codeSigning: 'unsigned', notarized: false }
  const metadata = { version, commit: sha, platform, arch: process.arch, node: process.version, electron: require('electron/package.json').version,
    builtAt: new Date().toISOString(), run: `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`, ...signing, installer, ...(appImage ? { appImage } : {}) }
  const key = platform === 'linux' ? '' : updatePublicKey()
  if (key) metadata.updatePublicKey = key
  fs.copyFileSync('THIRD_PARTY_NOTICES.md', path.join(source, 'THIRD_PARTY_NOTICES.md'))
  fs.copyFileSync('licenses/INSTALLER-LICENSES.txt', path.join(source, 'INSTALLER-LICENSES.txt'))
  fs.writeFileSync(path.join(source, 'build-info.json'), JSON.stringify(metadata, null, 2) + '\n')
  const signingNote = signing.notarized ? 'macOS is Developer ID signed and Apple notarized with a stapled ticket.' : platform === 'macos' ? 'This package has a macOS ad-hoc signature.' : 'This package is unsigned.'
  fs.writeFileSync(path.join(source, 'README.txt'), `OCLR IRC ${version}\nCommit: ${sha}\n\nExtract the entire directory before launching the portable app.\n${signingNote}\nUser guide: https://github.com/OCLR-dev/OCLR-IRC/blob/${sha}/README.md\n${platform === 'linux' ? 'Linux credential persistence is disabled.\n' : ''}`)
  const archive = path.join(downloads, name + (platform === 'linux' ? '.tar.gz' : '.zip'))
  const result = platform === 'windows'
    ? spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', 'Compress-Archive -LiteralPath $env:OCLR_ARCHIVE_SOURCE -DestinationPath $env:OCLR_ARCHIVE_TARGET -CompressionLevel Optimal'], { stdio: 'inherit', env: { ...process.env, OCLR_ARCHIVE_SOURCE: source, OCLR_ARCHIVE_TARGET: archive } })
    : platform === 'macos' ? spawnSync('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', source, archive], { stdio: 'inherit' })
    : spawnSync('tar', ['-czf', archive, '-C', path.resolve('release'), folder], { stdio: 'inherit' })
  if (result.status !== 0) throw new Error('Archive creation failed')
  const hash = createHash('sha256')
  for await (const chunk of fs.createReadStream(archive)) hash.update(chunk)
  fs.writeFileSync(path.join(downloads, 'SHA256SUMS.txt'), `${hash.digest('hex')}  ${path.basename(archive)}\n`)
  fs.writeFileSync(path.join(downloads, 'build-info.json'), JSON.stringify(metadata, null, 2) + '\n')
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `artifact_name=${name}\n`)
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${name}\n\nDownload the build artifact and extract the inner archive. SHA256SUMS.txt lists the checksums and build-info.json records signing and notarization.\n`)
}
main().catch(error => { console.error(error.message); process.exitCode = 1 })
