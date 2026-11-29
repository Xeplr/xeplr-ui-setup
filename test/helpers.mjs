// A REAL settings screen to talk to: @xeplr/setup's settingsRouter and
// statusHandler on node:http, over a real env file in a temp folder.
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export const setup = require('@xeplr/setup')

export function schemaFor() {
  return setup.fromRequired(
    { core: ['APP_PORT', 'DB_API', 'ENCRYPTION_KEY', 'ADMIN_EMAIL'], email: ['SMTP_HOST', 'SMTP_PASS'] },
    {
      ENCRYPTION_KEY: { kind: 'generated', generate: 'hex', secret: true, label: 'Encryption key' },
      APP_PORT: { label: 'Port' },
      DB_API: { where: 'database', label: 'Database name' },
      ADMIN_EMAIL: { label: 'Super Admin email', validate: (v) => /@/.test(v) ? null : 'an email address' },
      SMTP_HOST: { label: 'Mail server' },
      SMTP_PASS: { label: 'Mail password', secret: true }
    },
    { features: { email: { label: 'Email', help: 'Invites and resets need it.' } } }
  )
}

/** → { url, envFile, audits, restarts, close } */
export async function startServer(initial) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xeplr-ui-setup-'))
  const envFile = path.join(dir, 'production.env')
  fs.writeFileSync(envFile, initial || 'APP_PORT=1\nDB_API=demo_api\nENCRYPTION_KEY=' + 'a'.repeat(64) + '\nADMIN_EMAIL=a@b.co\n')
  const schema = schemaFor()
  const audits = []
  const restarts = []
  const settings = setup.settingsRouter({
    schema, envFile, env: {},
    onChange: (change) => { audits.push(change) },
    onRestart: () => { restarts.push(Date.now()) },
    restartDelayMs: 1, restartSeconds: 7
  })
  const status = setup.statusHandler(schema, { env: setup.envFile.readEnv(envFile).values })
  const server = http.createServer((req, res) => {
    req.user = { email: 'root@b.co' }
    if (req.url.startsWith('/setup/status')) return status(req, res)
    if (req.url.startsWith('/api/app-settings')) return settings(req, res, () => { res.statusCode = 404; res.end() })
    res.statusCode = 404; res.end()
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const url = 'http://127.0.0.1:' + server.address().port
  return { url, envFile, audits, restarts, close: () => new Promise((r) => server.close(r)) }
}
