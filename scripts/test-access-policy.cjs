const {mkdtempSync,rmSync,writeFileSync}=require('node:fs')
const {tmpdir}=require('node:os')
const path=require('node:path')
const {spawnSync}=require('node:child_process')
const root=path.resolve(__dirname,'..')
let compiler;try{compiler=require.resolve('typescript/bin/tsc')}catch{console.error('Run npm install -D typescript in project root first.');process.exit(1)}
const out=mkdtempSync(path.join(tmpdir(),'sd-access-'))
try {
 const c=spawnSync(process.execPath,[compiler,'--strict','--target','ES2022','--module','commonjs','--skipLibCheck','--outDir',out,'server/domain/accessPolicy.ts'],{cwd:root,stdio:'inherit'})
 if(c.status!==0)process.exitCode=c.status??1
 else {writeFileSync(path.join(out,'package.json'),'{}');const r=spawnSync(process.execPath,['--test','tests/access-policy.test.cjs'],{cwd:root,stdio:'inherit',env:{...process.env,SD_ACCESS_COMPILED:path.join(out,'accessPolicy.js')}});process.exitCode=r.status??1}
}finally{rmSync(out,{recursive:true,force:true})}
