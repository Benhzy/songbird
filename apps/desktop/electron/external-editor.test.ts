import { describe, expect, it } from 'vitest'

import { editorSpawnEnv, resolveEditorLaunch } from './external-editor'

const never = () => null
const only = (...present: string[]) => (candidate: string) => present.includes(candidate)

describe('resolveEditorLaunch', () => {
  const env = { LOCALAPPDATA: 'C:\\Users\\me\\AppData\\Local', ProgramFiles: 'C:\\Program Files' }
  const script = 'C:\\work\\a & b.bat'

  it('launches the per-user Windows install with the file as one argument', () => {
    const exe = 'C:\\Users\\me\\AppData\\Local\\Programs\\Microsoft VS Code\\Code.exe'

    expect(resolveEditorLaunch(script, { env, exists: only(exe), findOnPath: never, platform: 'win32' })).toEqual({
      args: [script],
      command: exe
    })
  })

  // `code` on PATH is a batch shim: running it needs a shell, which would parse `&` in the file name.
  it('launches the executable beside a Windows PATH shim, never the shim', () => {
    const exe = 'D:\\tools\\VSCode\\Code.exe'

    const launch = resolveEditorLaunch(script, {
      env: {},
      exists: only(exe, 'D:\\tools\\VSCode\\bin\\code.cmd'),
      findOnPath: command => (command === 'code' ? 'D:\\tools\\VSCode\\bin\\code.cmd' : null),
      platform: 'win32'
    })

    expect(launch).toEqual({ args: [script], command: exe })
  })

  it('names the app bundle on macOS, so the default handler never gets the script', () => {
    const bundle = '/Users/me/Applications/Visual Studio Code.app'

    expect(
      resolveEditorLaunch('/work/a.command', {
        exists: only(bundle),
        findOnPath: never,
        home: '/Users/me',
        platform: 'darwin'
      })
    ).toEqual({ args: ['-a', bundle, '/work/a.command'], command: 'open' })
  })

  it.each(['win32', 'darwin', 'linux'] as const)('answers null on %s without VS Code', platform => {
    expect(resolveEditorLaunch('/a.py', { env, exists: () => false, findOnPath: never, platform })).toBeNull()
  })
})

it('drops ELECTRON_RUN_AS_NODE, which would make Code.exe run the script', () => {
  expect(editorSpawnEnv({ ELECTRON_RUN_AS_NODE: '1', PATH: 'x' })).toEqual({ PATH: 'x' })
})
