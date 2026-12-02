// Deterministic format conversion only; artwork is created with imagegen.
// Run with: npx electron scripts/generate-icons.cjs [liru-portrait.png]
const { app, BrowserWindow, nativeImage } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'oclr-icon-conversion-'))
app.setPath('userData', profile)
app.disableHardwareAcceleration()
const output = path.resolve('resources/icons')
async function main() {
  await app.whenReady()
  fs.mkdirSync(output, { recursive: true })
  const portrait = nativeImage.createFromPath(path.resolve(process.argv[2] || path.join(output, 'liru-portrait.png')))
  if (portrait.isEmpty() || portrait.getSize().width !== portrait.getSize().height || portrait.getSize().width < 1024) throw new Error('Square portrait of at least 1024px required')
  const liru = portrait.resize({ width: 1024, height: 1024, quality: 'best' })
  const pngURL = 'data:image/png;base64,' + liru.toPNG().toString('base64')
  const svgURL = name => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(output, name)).toString('base64')
  const window = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } })
  await window.loadURL('data:text/html,<html></html>')
  const composed = await window.webContents.executeJavaScript(`(async () => {
    const portrait = new Image()
    const wordmark = new Image()
    portrait.src = ${JSON.stringify(pngURL)}
    wordmark.src = ${JSON.stringify(svgURL('oclr-wordmark.svg'))}
    await Promise.all([portrait.decode(), wordmark.decode()])
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024
    const context = canvas.getContext('2d')
    context.drawImage(portrait, 0, 0)
    context.beginPath()
    context.roundRect(240, 847, 544, 112, 28)
    context.fillStyle = '#20152f'
    context.fill()
    context.strokeStyle = '#c0a8e8'
    context.lineWidth = 4
    context.stroke()
    context.drawImage(wordmark, 269, 854, 316, 98)
    context.fillStyle = '#fff'
    context.font = 'bold 58px system-ui'
    context.textBaseline = 'middle'
    context.fillText('IRC', 610, 906)
    return canvas.toDataURL('image/png').split(',')[1]
  })()`)
  const master = nativeImage.createFromBuffer(Buffer.from(composed, 'base64'))
  fs.writeFileSync(path.join(output, 'liru-256.png'), liru.resize({ width: 256, quality: 'best' }).toPNG())
  fs.writeFileSync(path.join(output, 'tray-color.png'), liru.resize({ width: 32, quality: 'best' }).toPNG())
  const png = size => master.resize({ width: size, height: size, quality: size <= 24 ? 'good' : 'best' }).toPNG()
  for (const size of [32, 128, 256, 1024]) fs.writeFileSync(path.join(output, size === 1024 ? 'icon.png' : `icon-${size}.png`), png(size))
  const composerAssets = path.join(output, 'OCLR.icon', 'Assets')
  fs.mkdirSync(composerAssets, { recursive: true })
  fs.copyFileSync(path.join(output, 'icon.png'), path.join(composerAssets, 'Liru.png'))
  const sizes = [16, 24, 32, 48, 64, 128, 256]
  const header = Buffer.alloc(6 + sizes.length * 16)
  header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4)
  const frames = sizes.map(png)
  let offset = header.length
  frames.forEach((frame, i) => {
    const p = 6 + i * 16
    header[p] = header[p + 1] = sizes[i] % 256
    header.writeUInt16LE(1, p + 4); header.writeUInt16LE(32, p + 6)
    header.writeUInt32LE(frame.length, p + 8); header.writeUInt32LE(offset, p + 12)
    offset += frame.length
  })
  fs.writeFileSync(path.join(output, 'icon.ico'), Buffer.concat([header, ...frames]))
  const chunks = [['icp4', 16], ['icp5', 32], ['icp6', 64], ['ic07', 128], ['ic08', 256], ['ic09', 512], ['ic10', 1024], ['ic11', 32], ['ic12', 64], ['ic13', 256], ['ic14', 512]].map(([type, size]) => {
    const frame = png(size), block = Buffer.alloc(8)
    block.write(type); block.writeUInt32BE(frame.length + 8, 4)
    return Buffer.concat([block, frame])
  })
  const icns = Buffer.alloc(8)
  icns.write('icns'); icns.writeUInt32BE(8 + chunks.reduce((n, chunk) => n + chunk.length, 0), 4)
  fs.writeFileSync(path.join(output, 'icon.icns'), Buffer.concat([icns, ...chunks]))
  // The editable menu-bar silhouette is intentionally much simpler than the portrait.
  for (const size of [16, 32]) {
    const data = await window.webContents.executeJavaScript(`(async () => { const image = new Image(); image.src = ${JSON.stringify(svgURL('tray-template.svg'))}; await image.decode(); const canvas = document.createElement('canvas'); canvas.width = canvas.height = ${size}; canvas.getContext('2d').drawImage(image, 0, 0, ${size}, ${size}); return canvas.toDataURL('image/png').split(',')[1] })()`)
    fs.writeFileSync(path.join(output, size === 16 ? 'trayTemplate.png' : 'trayTemplate@2x.png'), Buffer.from(data, 'base64'))
  }
  window.destroy()
  console.log('Generated PNG, seven-resolution ICO, ICNS and monochrome template assets.')
}
main().then(() => app.quit()).catch(error => { console.error(error); app.exit(1) })
app.on('quit', () => fs.rmSync(profile, { recursive: true, force: true }))
