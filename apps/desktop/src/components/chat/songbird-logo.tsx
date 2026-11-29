import { cn } from '@/lib/utils'

const assetPath = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`

/**
 * Songbird fork: the wireframe bird with SONGBIRD through it, shown on an empty chat in place of
 * the lettered wordmark. Both renders mount and the theme's `.dark` class shows one (dark lines on
 * light themes, light lines on dark), so it needs no theme context. The PNGs come from the fork's
 * icon generator (make_icons_wireframe.py, build_web) along with the app icons.
 */
export function SongbirdLogo({ className }: { className?: string }) {
  return (
    <div aria-label="Songbird" className={cn('mx-auto w-full max-w-[20rem]', className)} role="img">
      <img alt="" className="block h-auto w-full dark:hidden" draggable={false} src={assetPath('songbird-logo.png')} />
      <img
        alt=""
        className="hidden h-auto w-full dark:block"
        draggable={false}
        src={assetPath('songbird-logo-dark.png')}
      />
    </div>
  )
}
