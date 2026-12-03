import type { ThreadMessage } from '@assistant-ui/react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { $toolDisclosureStates, setHideCodeDiffs, setToolViewMode } from '@/store/tool-view'

import { assistantMessage, stubThreadEnvironment, stubThreadViewportSize, ThreadRuntime } from '../test-utils'
import { Thread } from '../thread'

const { openScript } = vi.hoisted(() => ({ openScript: vi.fn(async () => undefined) }))

vi.mock('@/lib/open-script', async importOriginal => ({ ...(await importOriginal<object>()), openScript }))

stubThreadEnvironment()
stubThreadViewportSize()

function writeMessage(path: string, text = ''): ThreadMessage {
  const diff = `--- a/${path}\n+++ b/${path}\n@@ -0,0 +1 @@\n+print('written')`

  return {
    ...assistantMessage(),
    content: [
      {
        type: 'tool-call',
        toolCallId: 'write-1',
        toolName: 'write_file',
        args: { path },
        argsText: '{}',
        result: { success: true, path, inline_diff: diff }
      },
      ...(text ? [{ type: 'text', text }] : [])
    ]
  } as ThreadMessage
}

function renderThread(message: ThreadMessage) {
  return render(
    <ThreadRuntime messages={[message]}>
      <Thread />
    </ThreadRuntime>
  )
}

async function toolRow(container: HTMLElement) {
  await waitFor(() => expect(container.querySelector('[data-tool-row]')).not.toBeNull())

  return container.querySelector<HTMLElement>('[data-tool-row]')!
}

beforeEach(() => {
  openScript.mockClear()
  $toolDisclosureStates.set({})
  setHideCodeDiffs(false)
  setToolViewMode('product')
})

afterEach(cleanup)

it('opens a written script from its name, and leaves the diff toggle working', async () => {
  const { container } = renderThread(writeMessage('C:\\work\\report.py'))
  const row = await toolRow(container)
  const wasOpen = row.hasAttribute('data-tool-open')

  fireEvent.click(row.querySelector('button[title="C:\\\\work\\\\report.py"]')!)
  expect(openScript).toHaveBeenCalledExactlyOnceWith('C:\\work\\report.py', expect.anything(), expect.anything())
  expect(row.hasAttribute('data-tool-open')).toBe(wasOpen)

  fireEvent.click(row.querySelector('button[aria-expanded]')!)
  await waitFor(() => expect(row.hasAttribute('data-tool-open')).toBe(!wasOpen))
  expect(openScript).toHaveBeenCalledOnce()
})

it('keeps a written document as a plain row', async () => {
  const { container } = renderThread(writeMessage('C:\\work\\notes.md'))
  const row = await toolRow(container)

  expect(row.querySelector('button[title]')).toBeNull()
  expect(row.querySelector('button[aria-expanded]')?.textContent).toContain('notes.md')
})

it('opens a script path quoted in the reply, but not a command that mentions one', async () => {
  renderThread(writeMessage('C:\\work\\report.py', 'Saved `C:\\work\\report.py`. Run `python C:\\work\\report.py`.'))

  const path = await screen.findByRole('link', { name: 'C:\\work\\report.py' })

  fireEvent.click(path)
  expect(openScript).toHaveBeenCalledExactlyOnceWith('C:\\work\\report.py', expect.anything(), expect.anything())
  expect((await screen.findByText('python C:\\work\\report.py')).getAttribute('role')).toBeNull()
})

it('does not open a path the user is selecting to copy', async () => {
  renderThread(writeMessage('C:\\work\\report.py', 'Saved `C:\\work\\report.py`.'))

  const path = await screen.findByRole('link', { name: 'C:\\work\\report.py' })

  window.getSelection()!.selectAllChildren(path)
  fireEvent.click(path)
  expect(openScript).not.toHaveBeenCalled()
  window.getSelection()!.removeAllRanges()
})
