import { spawn, execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const backend = process.argv[2] === 'backend'
// En APP_ENV=test, Sésame est remplacé par un faux (backend/tests/Support/FakeSesame.php) : même mot de passe pour tous les comptes,
// et son état (sessions, mots de passe changés) est gardé dans un fichier, car le serveur PHP oublie tout entre deux requêtes.
const sesameState = join(tmpdir(), 'fake-sesame-e2e.json')
if (backend) rmSync(sesameState, { force: true })
const env = { ...process.env, FAKE_SESAME_PASSWORD: 'browser-test-1234', FAKE_SESAME_STATE: sesameState, APP_ENV: 'test', VITE_API_BASE_URL: '/api/v1', VITE_API_PROXY_TARGET: 'http://127.0.0.1:8001', API_ALLOWED_ORIGINS: 'http://localhost:5174' }
if (backend) execFileSync('php', ['-d', 'variables_order=EGPCS', 'tests/browser-fixture.php'], { cwd: '../backend', env, stdio: 'inherit' })
const child = spawn(backend ? 'php' : process.execPath, backend ? ['-d', 'variables_order=EGPCS', '-S', '127.0.0.1:8001', '-t', 'public', 'public/index.php'] : ['node_modules/vite/bin/vite.js', '--host', 'localhost', '--port', '5174', '--bypass-lock'], { cwd: backend ? '../backend' : '.', env, stdio: 'inherit', windowsHide: true })
child.on('exit', code => process.exit(code ?? 1))
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { child.kill(); process.exit() })
