import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { isAbsoluteScriptPath, isScriptPath, openScript } from '@/lib/open-script'

const { isDesktopFsRemoteMode, normalizeOrLocalPreviewTarget, openPreview } = vi.hoisted(() => ({
  isDesktopFsRemoteMode: vi.fn(() => false),
  normalizeOrLocalPreviewTarget: vi.fn(),
  openPreview: vi.fn()
}))

vi.mock('@/lib/desktop-fs', () => ({ isDesktopFsRemoteMode }))
vi.mock('@/lib/local-preview', () => ({ normalizeOrLocalPreviewTarget }))
vi.mock('@/store/preview', () => ({ openPreview }))

const previousDesktop = window.hermesDesktop
const resolved = { kind: 'file', label: 'a.py', path: 'C:\\work\\a.py', source: 'a.py', url: 'file:///C:/work/a.py' }

function bridge(opened: boolean) {
  const openInEditor = vi.fn(async () => opened)
  window.hermesDesktop = { openInEditor } as never

  return openInEditor
}

describe('openScript', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isDesktopFsRemoteMode.mockReturnValue(false)
    normalizeOrLocalPreviewTarget.mockResolvedValue(resolved)
  })

  afterEach(() => {
    window.hermesDesktop = previousDesktop
  })

  it('opens the path resolved against the session folder, and no preview tab', async () => {
    const openInEditor = bridge(true)

    await openScript('a.py', 'C:\\work')

    expect(normalizeOrLocalPreviewTarget).toHaveBeenCalledWith('a.py', 'C:\\work', undefined)
    expect(openInEditor).toHaveBeenCalledWith('C:\\work\\a.py')
    expect(openPreview).not.toHaveBeenCalled()
  })

  it('previews in the app when VS Code did not open it', async () => {
    bridge(false)
    await openScript('a.py')
    expect(openPreview).toHaveBeenCalledWith(resolved)
  })

  // A remote path can also exist here, as a different file.
  it('never hands a remote backend path to the local editor', async () => {
    const openInEditor = bridge(true)
    isDesktopFsRemoteMode.mockReturnValue(true)

    await openScript('a.py')

    expect(openInEditor).not.toHaveBeenCalled()
    expect(openPreview).toHaveBeenCalledWith(resolved)
  })

  it('rejects for a file that no longer exists', async () => {
    const openInEditor = bridge(true)
    normalizeOrLocalPreviewTarget.mockResolvedValue(null)

    await expect(openScript('gone.py')).rejects.toThrow('gone.py')
    expect(openInEditor).not.toHaveBeenCalled()
    expect(openPreview).not.toHaveBeenCalled()
  })
})

it('treats code as a script, and documents, data and pages as previews', () => {
  expect(['a.py', 'C:\\x\\Run.PS1', '/x/a.sh', 'x.bat', 'a.tsx'].every(isScriptPath)).toBe(true)
  expect(['a.md', 'a.html', 'a.csv', 'a.json', 'a.png', 'python', 'a.py.txt'].some(isScriptPath)).toBe(false)
})

it('links inline code only when it is a whole absolute script path', () => {
  expect(['C:\\my files\\a.py', 'C:/x/a.ps1', '/srv/a.sh', '~/bin/a.rb'].every(isAbsoluteScriptPath)).toBe(true)
  expect(['a.py', 'python C:\\x\\a.py', 'C:\\x\\a.py --all', '/help', '"C:\\x\\a.py"'].some(isAbsoluteScriptPath)).toBe(
    false
  )
})
