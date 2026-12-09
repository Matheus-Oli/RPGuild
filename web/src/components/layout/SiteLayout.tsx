import { Suspense } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'
import { useSeo } from '@/app/useSeo'
import { AvisoFlutuante } from '@/components/comum/AvisoFlutuante'
import { useMigrarCorDoNavegador } from '@/lib/corDosDados'
import { useTemaDoSistemaNaTela } from '@/lib/temaDoSistema'
import { Menu } from './Menu'
import { MusicaDeFundo } from './MusicaDeFundo'
import { Rodape } from './Rodape'

/** Menu, rodapé, música e aviso flutuante, iguais em todas as telas. */
export function SiteLayout() {
  useMigrarCorDoNavegador()
  useSeo()
  useTemaDoSistemaNaTela()
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <Menu />
      {/* `conteudo-do-site`: onde vale o tema do sistema da campanha (styles/temas). */}
      <div className="conteudo-do-site flex flex-auto flex-col">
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
