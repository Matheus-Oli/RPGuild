import { Suspense } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'
import { useSeo } from '@/app/useSeo'
import { AvisoFlutuante } from '@/components/comum/AvisoFlutuante'
import { useMigrarCorDoNavegador } from '@/lib/corDosDados'
import { Menu } from './Menu'
import { MusicaDeFundo } from './MusicaDeFundo'
import { Rodape } from './Rodape'

/** Menu, rodapé, música e aviso flutuante, iguais em todas as telas. */
export function SiteLayout() {
  useMigrarCorDoNavegador()
  useSeo()
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <Menu />
      <div className="flex flex-auto flex-col">
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </div>
      <Rodape />
      <MusicaDeFundo />
      <AvisoFlutuante />
      <ScrollRestoration />
    </div>
  )
}
