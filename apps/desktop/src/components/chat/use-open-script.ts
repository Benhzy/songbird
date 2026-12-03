import { useCallback } from 'react'

import { useSessionView } from '@/app/chat/session-view'
import { useI18n } from '@/i18n'
import { openScript } from '@/lib/open-script'
import { notifyError } from '@/store/notifications'

/** Opens a script named in a transcript, resolved against that transcript's own session. */
export function useOpenScript(): (target: string) => void {
  const { t } = useI18n()
  const { $cwd, $runtimeId, $storedId } = useSessionView()
  const unavailable = t.preview.unavailable

  return useCallback(
    target => {
      // Read at click time: subscribing would re-render every row on a session switch.
      openScript(target, $cwd.get(), { sessionId: $storedId.get() || $runtimeId.get() }).catch(error =>
        notifyError(error, unavailable)
      )
    },
    [$cwd, $runtimeId, $storedId, unavailable]
  )
}
