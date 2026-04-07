import { spawn, spawnSync } from 'node:child_process'
import net from 'node:net'
import { dirname, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const nodeCommand = process.execPath
const viteCli = resolve(ROOT, 'node_modules', 'vite', 'bin', 'vite.js')
const tsxCli = resolve(ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs')
const preferredApiPort = Number(process.env.OWE_API_PORT || '3101')

function canListen(port) {
  return new Promise((resolveCanListen) => {
    const server = net.createServer()
    server.unref()
    server.on('error', () => resolveCanListen(false))
    server.listen(port, () => {
      server.close(() => resolveCanListen(true))
    })
  })
}

async function findOpenPort(startPort) {
  let port = startPort
  while (!(await canListen(port))) {
    port += 1
  }
  return port
}

function terminateTree(child) {
  if (!child?.pid) return

  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' })
    return
  }

  child.kill('SIGTERM')
}

function spawnNamed(label, command, args, env) {
  const child = spawn(command, args, {
    cwd: ROOT,
    env,
    stdio: 'inherit',
  })

  child.on('error', (error) => {
    console.error(`[dev:${label}] failed to start`, error)
  })

  return child
}

const apiPort = await findOpenPort(preferredApiPort)
const baseEnv = { ...process.env, OWE_API_PORT: String(apiPort) }

if (apiPort === preferredApiPort) {
  console.log(`[dev] API listening on preferred port ${apiPort}.`)
} else {
  console.log(`[dev] Port ${preferredApiPort} is busy; using API port ${apiPort} instead.`)
}
console.log(`[dev] Vite proxy target: http://127.0.0.1:${apiPort}`)

const children = [
  spawnNamed('web', nodeCommand, [viteCli, 'dev', '--port', '3000'], baseEnv),
  spawnNamed('api', nodeCommand, [tsxCli, 'server/index.ts'], { ...baseEnv, PORT: String(apiPort) }),
]

let shuttingDown = false

function shutdown(exitCode) {
  if (shuttingDown) return
  shuttingDown = true

  for (const child of children) {
    terminateTree(child)
  }

  process.exit(exitCode)
}

for (const child of children) {
  child.on('exit', (code, signal) => {
    if (shuttingDown) return
    if (signal) {
      console.log(`[dev] child exited from signal ${signal}`)
      shutdown(0)
      return
    }
    shutdown(code ?? 0)
  })
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))
