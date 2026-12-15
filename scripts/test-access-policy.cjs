const path = require('node:path')
const runDomainTests = require('./run-domain-tests.cjs')
runDomainTests({
  sourceDir: 'server/domain',
  files: ['accessPolicy.ts'],
  testFile: 'tests/access-policy.test.cjs',
  envFor: out => ({ SD_ACCESS_COMPILED: path.join(out, 'accessPolicy.js') })
})
