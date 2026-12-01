import { useEffect, useState } from 'react'

/**
 * 新しい版が届いたことを知らせる帯。
 *
 * Service Worker は裏で新しい版に切り替わるが、開いている画面は古いまま残る。
 * 自動で再読み込みすると入力途中の内容が消えるため、押したときだけ更新する。
 */
export default function UpdateBanner() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const sw = navigator.serviceWorker

    // 初回インストールでも controllerchange は起きるので、それは更新とみなさない
    let hadController = Boolean(sw.controller)
    const onChange = () => {
      if (hadController) setReady(true)
      hadController = true
    }

    // ホーム画面のアプリは開き直しても読み込みが走らないことがあるため、
    // 画面に戻ってきたときに新しい版が無いか確かめる
    const check = () => {
      if (document.visibilityState !== 'visible') return
      sw.getRegistration()
        .then((r) => r?.update())
        .catch(() => {
          /* オフラインなどで確認できないときは次の機会に任せる */
        })
    }

    sw.addEventListener('controllerchange', onChange)
    document.addEventListener('visibilitychange', check)
    return () => {
      sw.removeEventListener('controllerchange', onChange)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  if (!ready) return null

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-20 z-40 px-4 pb-safe pointer-events-none"
    >
      <div className="pointer-events-auto max-w-md mx-auto rounded-xl bg-ink text-white pl-4 pr-2 py-2 flex items-center justify-between gap-3">
        <span className="text-sm">新しい版があります</span>
        <button
          onClick={() => window.location.reload()}
          className="rounded-lg bg-white text-ink text-sm font-medium px-4 py-2"
        >
          更新する
        </button>
      </div>
    </div>
  )
}
