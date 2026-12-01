import { Outlet, ScrollRestoration } from 'react-router'
import { Menu } from './Menu'
import { MusicaDeFundo } from './MusicaDeFundo'
import { Rodape } from './Rodape'

/** Menu, rodapé e música, iguais em todas as telas. */
export function SiteLayout() {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <Menu />
      <div className="flex flex-auto flex-col">
        <Outlet />
      </div>
      <Rodape />
      <MusicaDeFundo />
      <ScrollRestoration />
    </div>
  )
}
