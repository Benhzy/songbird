import type { ComponentProps } from 'react'

import { useOpenScript } from '@/components/chat/use-open-script'
import { cn } from '@/lib/utils'

/**
 * An inline-code script path that opens the script. Stays a `<code>` rather than
 * a button so the path can still be selected and copied; ending a drag selection
 * on it is not a click.
 */
export function ScriptPathCode({ className, path, ...props }: ComponentProps<'code'> & { path: string }) {
  const openScript = useOpenScript()

  return (
    <code
      {...props}
      className={cn('cursor-pointer underline-offset-2 hover:underline focus-visible:underline', className)}
      dir="ltr"
      onClick={() => {
        if (window.getSelection()?.isCollapsed !== false) {
          openScript(path)
        }
      }}
      onKeyDown={event => {
        if (event.key === 'Enter') {
          openScript(path)
        }
      }}
      role="link"
      tabIndex={0}
    />
  )
}
