import { Outlet, ScrollRestoration } from 'react-router'
import { AvisoFlutuante } from '@/components/comum/AvisoFlutuante'
import { useMigrarCorDoNavegador } from '@/lib/corDosDados'
import { Menu } from './Menu'
import { MusicaDeFundo } from './MusicaDeFundo'
import { Rodape } from './Rodape'

/** Menu, rodapé, música e aviso flutuante, iguais em todas as telas. */
export function SiteLayout() {
  useMigrarCorDoNavegador()
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <Menu />
      <div className="flex flex-auto flex-col">
        <Outlet />
      </div>
      <Rodape />
      <MusicaDeFundo />
      <AvisoFlutuante />
      <ScrollRestoration />
    </div>
  )
}
