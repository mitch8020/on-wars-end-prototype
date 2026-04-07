const fs = require('fs')
const p = 'node_modules/@tanstack/router-plugin/dist/esm/core/code-splitter/compilers.js'
let c = fs.readFileSync(p, 'utf8')
const before = "() => import('${splitUrl}')"
const after = '() => import(${JSON.stringify(splitUrl)})'
if (c.includes(before)) {
  c = c.split(before).join(after)
  fs.writeFileSync(p, c)
  console.log('Patched.')
} else if (c.includes(after)) {
  console.log('Already patched.')
} else {
  console.log('Pattern not found.')
  process.exit(1)
}
