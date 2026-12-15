// Requires TypeScript (npm install -D typescript). Compiles only pure domain modules.
const {mkdtempSync,rmSync,writeFileSync}=require('node:fs')
const {tmpdir}=require('node:os')
const path=require('node:path')
const {spawnSync}=require('node:child_process')
const root=path.resolve(__dirname,'..')
let compiler;try{compiler=require.resolve('typescript/bin/tsc')}catch{console.error('Install TypeScript first: npm install -D typescript');process.exit(1)}
const out=mkdtempSync(path.join(tmpdir(),'sd-domain-'))
try{
 const compile=spawnSync(process.execPath,[compiler,'--strict','--target','ES2022','--module','commonjs','--skipLibCheck','--outDir',out,'app/utils/serviceDesk.ts','app/utils/ticketWorkflow.ts','app/utils/deadlines.ts','app/utils/teamRules.ts','app/utils/periodAnalytics.ts'],{cwd:root,stdio:'inherit'})
 if(compile.status!==0)process.exitCode=compile.status??1
 else {writeFileSync(path.join(out,'package.json'),'{"type":"commonjs"}');const result=spawnSync(process.execPath,['--test','tests/domain.test.cjs'],{cwd:root,stdio:'inherit',env:{...process.env,SD_COMPILED_DIR:out}});process.exitCode=result.status??1}
}finally{rmSync(out,{recursive:true,force:true})}
