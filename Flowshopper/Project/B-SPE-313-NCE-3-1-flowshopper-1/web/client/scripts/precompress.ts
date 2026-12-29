// Après le build (issue #38) : chaque fichier texte de dist/ reçoit sa version Brotli (.br) et gzip (.gz),
// compressées une fois au niveau maximal. Le serveur les envoie telles quelles, sans compresser à chaque requête.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'

const DIST = path.resolve(import.meta.dirname, '../dist')
const COMPRESSIBLE = /\.(js|css|html|svg|json|txt)$/

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name)
    return statSync(full).isDirectory() ? files(full) : [full]
  })
}

let before = 0
let after = 0
for (const file of files(DIST).filter((f) => COMPRESSIBLE.test(f))) {
  const content = readFileSync(file)
  const br = brotliCompressSync(content, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } })
  writeFileSync(`${file}.br`, br)
  writeFileSync(`${file}.gz`, gzipSync(content, { level: 9 }))
  before += content.length
  after += br.length
}
console.log(`compression : ${Math.round(before / 1024)} Ko → ${Math.round(after / 1024)} Ko en Brotli`)
