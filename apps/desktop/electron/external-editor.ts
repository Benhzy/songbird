// Opening a script in VS Code.
//
// The editor is always launched by name with the file as an argument, never
// through `shell.openPath`: the OS handler for a `.bat`, `.js` or `.py` RUNS it.
// Electron-free so resolution is unit-tested without it; fs-ipc.ts owns the
// path hardening.

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export interface EditorLookup {
  findOnPath: (command: string) => null | string
  env?: NodeJS.ProcessEnv
  exists?: (candidate: string) => boolean
  home?: string
  platform?: NodeJS.Platform
}

export interface EditorLaunch {
  args: string[]
  command: string
}

function windowsEditor({ env = process.env, exists = fs.existsSync, findOnPath }: EditorLookup): null | string {
  const installed = [
    env.LOCALAPPDATA && path.win32.join(env.LOCALAPPDATA, 'Programs', 'Microsoft VS Code', 'Code.exe'),
    env.ProgramFiles && path.win32.join(env.ProgramFiles, 'Microsoft VS Code', 'Code.exe')
  ]

  // `code` on PATH is `<install>\bin\code.cmd`. A batch file needs a shell, which
  // would parse the file name, so only its sibling executable is ever launched.
  const shim = findOnPath('code')
  const candidates = [...installed, shim && path.win32.join(path.win32.dirname(shim), '..', 'Code.exe')]

  return candidates.find((candidate): candidate is string => Boolean(candidate) && exists(candidate as string)) ?? null
}

/** The argv that opens `filePath` (absolute) in VS Code, or null when it is not installed. */
export function resolveEditorLaunch(filePath: string, lookup: EditorLookup): EditorLaunch | null {
  const { exists = fs.existsSync, findOnPath, home = os.homedir(), platform = process.platform } = lookup

  if (platform === 'win32') {
    const command = windowsEditor(lookup)

    return command ? { args: [filePath], command } : null
  }

  if (platform === 'darwin') {
    const bundle = ['/Applications', path.posix.join(home, 'Applications')]
      .map(dir => path.posix.join(dir, 'Visual Studio Code.app'))
      .find(candidate => exists(candidate))

    if (bundle) {
      return { args: ['-a', bundle, filePath], command: 'open' }
    }
  }

  const command = findOnPath('code')

  return command ? { args: [filePath], command } : null
}

/** With ELECTRON_RUN_AS_NODE inherited, `Code.exe foo.js` is plain Node and runs the script. */
export function editorSpawnEnv(env: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const { ELECTRON_RUN_AS_NODE: _runAsNode, ...rest } = env

  return rest
}

/** Open `filePath` in VS Code. False when VS Code is missing or would not start. */
export function openInEditor(filePath: string, lookup: EditorLookup): Promise<boolean> {
  const launch = resolveEditorLaunch(filePath, lookup)

  if (!launch) {
    return Promise.resolve(false)
  }

  return new Promise(resolve => {
    // Detached + unref'd: the editor outlives the desktop app.
    const child = spawn(launch.command, launch.args, { detached: true, env: editorSpawnEnv(), stdio: 'ignore' })

    child.once('error', () => resolve(false))
    child.once('spawn', () => {
      child.unref()
      resolve(true)
    })
  })
}
