// Keep the isolated Electron smoke tests on their existing synthetic services.
const assert = require('node:assert/strict')
const path = require('node:path')
const { session } = require('electron')

const fromPartition = session.fromPartition.bind(session)
if (path.basename(process.argv[2]) !== 'system-proxy-smoke.cjs') {
  session.fromPartition = (partition, options) => {
    if (partition !== 'oclr-system-network') return fromPartition(partition, options)
    return {
      async setProxy(config) { assert.deepEqual(config, { mode: 'system' }) },
      async resolveProxy() { return 'DIRECT' },
      fetch(input, init) { return global.fetch(input, init) }
    }
  }
}
process.argv.splice(1, 1)
require(path.resolve(process.argv[1]))
