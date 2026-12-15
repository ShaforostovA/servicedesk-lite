require('./run-domain-tests.cjs')({sourceDir:'server/domain',files:['sla.ts'],testFile:'tests/sla.test.cjs',envFor:out=>({SD_SLA:require('node:path').join(out,'sla.js')})})
