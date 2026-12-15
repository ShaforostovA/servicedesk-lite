const runDomainTests = require('./run-domain-tests.cjs')
runDomainTests({
  sourceDir: 'app/utils',
  files: ['serviceDesk.ts', 'ticketWorkflow.ts', 'deadlines.ts', 'teamRules.ts', 'periodAnalytics.ts'],
  testFile: 'tests/domain.test.cjs',
  envFor: out => ({ SD_COMPILED_DIR: out })
})
