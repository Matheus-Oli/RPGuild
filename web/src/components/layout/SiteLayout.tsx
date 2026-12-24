import { Suspense } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import { useSeo } from '@/app/useSeo'
import { AvisoFlutuante } from '@/components/comum/AvisoFlutuante'
import { FaixaForaDoAr } from '@/components/comum/ForaDoAr'
import { ChamadaDeVoz } from '@/features/voz/ChamadaDeVoz'
import { useAbrirPeloAviso } from '@/lib/avisosNoAparelho'
import { useMigrarCorDoNavegador } from '@/lib/corDosDados'
import { Menu } from './Menu'
import { MusicaDeFundo } from './MusicaDeFundo'
import { Rodape } from './Rodape'

/** Menu, rodapé, música e aviso flutuante, iguais em todas as telas. */
export function SiteLayout() {
  useMigrarCorDoNavegador()
  useSeo()
  useAbrirPeloAviso()
  // O chat ocupa a tela inteira, com a rolagem dentro da conversa: sem o rodapé embaixo.
  const noChat = useLocation().pathname.startsWith('/mensagens')
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <Menu />
      <div className="flex flex-auto flex-col">
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </div>
      {!noChat && <Rodape />}
      <MusicaDeFundo />
      <ChamadaDeVoz />
      <AvisoFlutuante />
      <FaixaForaDoAr />
      <ScrollRestoration />
    </div>
  )
}
