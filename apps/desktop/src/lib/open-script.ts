import { translateNow } from '@/i18n'
import { type DesktopFsSessionScope, isDesktopFsRemoteMode } from '@/lib/desktop-fs'
import { normalizeOrLocalPreviewTarget } from '@/lib/local-preview'
import { openPreview } from '@/store/preview'

// Code a person opens to read or change. Documents, data and web pages stay out:
// the in-app preview renders those better than an editor does.
const SCRIPT_EXTENSION_RE =
  /\.(?:ahk|bash|bat|c|cjs|cmd|cpp|cs|fish|go|h|hpp|java|jl|js|jsx|kt|lua|mjs|php|pl|ps1|psd1|psm1|py|pyw|r|rb|rs|scala|sh|sql|swift|ts|tsx|vbs|zsh)$/i

export function isScriptPath(path: string): boolean {
  return SCRIPT_EXTENSION_RE.test(path.trim())
}

/** Inline code that is nothing but an absolute script path, so `python C:\x\a.py` and a bare `a.py` stay text. */
export function isAbsoluteScriptPath(text: string): boolean {
  return /^(?:\/|~[\\/]|[a-z]:[\\/])[^\n"<>|*?]*$/i.test(text) && isScriptPath(text)
}

/**
 * Open a script in VS Code, or in the in-app preview when the file lives on a
 * remote backend or VS Code is not there to open it.
 */
export async function openScript(target: string, cwd?: null | string, scope?: DesktopFsSessionScope): Promise<void> {
  const preview = await normalizeOrLocalPreviewTarget(target, cwd, scope)

  if (!preview) {
    throw new Error(`${target} — ${translateNow('preview.missingTarget')}`)
  }

  if (preview.path && !isDesktopFsRemoteMode() && (await window.hermesDesktop?.openInEditor?.(preview.path))) {
    return
  }

  openPreview(preview)
}
