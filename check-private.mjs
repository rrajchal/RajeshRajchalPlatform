import { execFileSync } from 'node:child_process'
import { isIP } from 'node:net'

// Inspect the index, including forced additions, without printing matching values.
const git = (...args) => execFileSync('git', args, { maxBuffer: 64 * 1024 * 1024 })
const privateFile = /(^|\/)(\.env[^/]*|\.ssh|private|secrets|id_rsa[^/]*|id_ed25519[^/]*|credentials[^/]*\.json|application-[^/]*\.(properties|ya?ml))($|\/)|\.(env|local|pem|key|jks|keystore|p12|pfx|db|sqlite3?|sql|dump|bak|log|docx|pdf)([.-]|$)/i
const credentials = /(?:password|passwd|secret|token|api[_-]?key|username|authorization)["']?\s*[:=]\s*["']?(?!\s|["'$])[\w./+~-]+|-----BEGIN [\w ]*PRIVATE KEY-----|(?:github_pat_|gh[pousr]_|AKIA|sk_live_)[\w-]{12,}|:\/\/[^\s/]+:[^\s/]+@/i

function check(path, reason) {
  console.error('Private data check failed', path, reason)
  process.exitCode = 1
}

for (const entry of git('ls-files', '--stage', '-z').toString().split('\0').filter(Boolean)) {
  const [metadata, path] = entry.split(/\t(.*)/s)
  if (privateFile.test(path)) {
    check(path, 'private file')
    continue
  }
  const [, hash] = metadata.split(' ')
  const data = git('cat-file', 'blob', hash)
  if (data.subarray(0, 15).toString() === 'SQLite format 3') check(path, 'SQLite database')
  if (data.includes(0)) continue
  for (const [index, line] of data.toString().split('\n').entries()) {
    const location = path + ':' + (index + 1)
    if (credentials.test(line)) check(location, 'possible credential')
    if (/(?:\/home\/|[a-z]:[\\/]Users[\\/])[\w.-]+/i.test(line)) check(location, 'user directory')
    const networkText = path === 'backend/build.gradle'
      ? line.replace(/org\.xerial:sqlite-jdbc:\d+\.\d+\.\d+\.\d+/, '')
      : line
    const candidates = networkText.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b|[a-f\d:]*:[a-f\d:]+:[a-f\d:]*/gi) || []
    if (candidates.some(value => isIP(value) && !['127.0.0.1', '::1'].includes(value))) {
      check(location, 'network address')
    }
  }
}
