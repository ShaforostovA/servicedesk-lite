// Compile pure domain code in an isolated CommonJS project (TypeScript 5/6).
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

module.exports = function runDomainTests({ sourceDir, files, testFile, envFor }) {
  const root = path.resolve(__dirname, '..')
  let compiler
  try { compiler = require.resolve('typescript/bin/tsc') }
  catch { console.error('Install TypeScript first: npm install -D typescript'); process.exitCode = 1; return }
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'sd-tests-'))
  try {
    const src = path.join(temp, 'src')
    const out = path.join(temp, 'out')
    fs.mkdirSync(src)
    fs.writeFileSync(path.join(temp, 'package.json'), JSON.stringify({ type: 'commonjs' }))
    for (const file of files) fs.copyFileSync(path.join(root, sourceDir, file), path.join(src, file))
    const config = path.join(temp, 'tsconfig.json')
    fs.writeFileSync(config, JSON.stringify({
      compilerOptions: {
        strict: true, target: 'ES2022', module: 'Node16', moduleResolution: 'Node16',
        lib: ['ES2022', 'DOM'], types: [], skipLibCheck: true, noEmitOnError: true,
        rootDir: './src', outDir: './out'
      },
      files: files.map(file => './src/' + file)
    }))
    const compiled = spawnSync(process.execPath, [compiler, '-p', config], { cwd: root, stdio: 'inherit' })
    if (compiled.error) throw compiled.error
    if (compiled.status !== 0) { process.exitCode = compiled.status ?? 1; return }
    const result = spawnSync(process.execPath, ['--test', testFile], {
      cwd: root, stdio: 'inherit', env: { ...process.env, ...envFor(out) }
    })
    if (result.error) throw result.error
    process.exitCode = result.status ?? 1
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  } finally { fs.rmSync(temp, { recursive: true, force: true }) }
}
