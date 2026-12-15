#!/usr/bin/env node
// Builds TasteCode on Electra's Windows machine and installs it.
//
//   node scripts/electra-build.mjs              build, then run the installer silently
//   node scripts/electra-build.mjs --swap-web   build, then copy only the renderer (web)
//                                               into the installed app
//
// Why this exists: the desktop `dist` script calls `pnpm` by name, which is not on PATH
// here (pnpm only comes through corepack), and Windows Smart App Control sometimes blocks
// the freshly built, unsigned installer stub ("spawn UNKNOWN"). When the installer is
// blocked but only renderer code changed, --swap-web updates the installed app anyway,
// keeping a dated backup of the old folder in Documents\TasteCode Backups.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const swapWeb = process.argv.includes('--swap-web')
const installDir = path.join(homedir(), 'AppData', 'Local', 'Programs', 'Taste Code')
const { version } = JSON.parse(readFileSync(path.join(repo, 'apps', 'desktop', 'package.json'), 'utf8'))
const installer = path.join(repo, 'release', `TasteCode-${version}-win-x64.exe`)

function run(command, args, options = {}) {
  console.log(`> ${command} ${args.join(' ')}`)
  return spawnSync(command, args, { stdio: 'inherit', shell: true, ...options }).status ?? 1
}

function tasteCodeRunning() {
  const out = spawnSync('tasklist', ['/FI', 'IMAGENAME eq Taste Code.exe'], { encoding: 'utf8' })
  return (out.stdout ?? '').includes('Taste Code.exe')
}

// 1. A pnpm shim that forwards to corepack, first on PATH for this build only.
const shimDir = mkdtempSync(path.join(tmpdir(), 'tastecode-pnpm-'))
writeFileSync(path.join(shimDir, 'pnpm.cmd'), '@echo off\r\ncorepack pnpm %*\r\n')
const env = { ...process.env, PATH: `${shimDir}${path.delimiter}${process.env.PATH}` }
// Electron refuses to start as an app when this is inherited from an agent shell.
delete env.ELECTRON_RUN_AS_NODE

const buildStatus = run('pnpm', ['--filter', '@harness/desktop', 'dist'], { cwd: repo, env })
const installerOk = existsSync(installer) && statSync(installer).size > 10_000_000
const webBuilt = path.join(repo, 'release', 'win-unpacked', 'resources', 'web')

if (tasteCodeRunning()) {
  console.error('\nTasteCode is still running (check the tray). Close it fully, then run this again.')
  process.exit(1)
}

if (!swapWeb && buildStatus === 0 && installerOk) {
  process.exit(run(`"${installer}"`, ['/S']))
}

if (!swapWeb) {
  console.error(
    '\nThe installer was not built (often Smart App Control blocking the unsigned stub).' +
      '\nRetry later, or run again with --swap-web if only renderer code changed.',
  )
  process.exit(1)
}

if (!existsSync(webBuilt)) {
  console.error(`\nNo built renderer at ${webBuilt}; the app build itself failed.`)
  process.exit(1)
}
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const backupRoot = path.join(homedir(), 'Documents', 'TasteCode Backups')
mkdirSync(backupRoot, { recursive: true })
const installedWeb = path.join(installDir, 'resources', 'web')
renameSync(installedWeb, path.join(backupRoot, `web-${stamp}`))
cpSync(webBuilt, installedWeb, { recursive: true })
console.log(`\nRenderer updated. Old copy saved in ${backupRoot}\\web-${stamp}`)
