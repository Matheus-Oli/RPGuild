import { Bell } from 'lucide-react'

/** Só o visual por enquanto: os dados entram no módulo Notificações. */
export function Sininho() {
  return (
    <button
      type="button"
      aria-label="Notificações"
      className="menu-sino relative flex size-11 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-inherit"
    >
      <Bell aria-hidden="true" size={22} strokeWidth={1.6} />
    </button>
  )
}
