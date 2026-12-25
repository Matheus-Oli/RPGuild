import { lazy, Suspense } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import { useSeo } from '@/app/useSeo'
import { AvisoFlutuante } from '@/components/comum/AvisoFlutuante'
import { FaixaForaDoAr } from '@/components/comum/ForaDoAr'
import { AvisosGerais } from '@/features/avisos-gerais/AvisosGerais'
import { ContaBloqueada } from '@/features/contas/ContaBloqueada'
import { usePalco } from '@/features/mensagens/palco'
import { ChamadaDeVoz } from '@/features/voz/ChamadaDeVoz'
import { useAbrirPeloAviso } from '@/lib/avisosNoAparelho'
import { useMigrarCorDoNavegador } from '@/lib/corDosDados'
import { Menu } from './Menu'
import { MusicaDeFundo } from './MusicaDeFundo'
import { Rodape } from './Rodape'

const PalcoDosDados = lazy(() => import('@/features/mensagens/PalcoDosDados'))

/** Menu, rodapé, música e aviso flutuante, iguais em todas as telas. */
export function SiteLayout() {
  useMigrarCorDoNavegador()
  useSeo()
  useAbrirPeloAviso()
  // O chat ocupa a tela inteira, com a rolagem dentro da conversa: sem o rodapé embaixo.
  const { pathname } = useLocation()
  const noChat = pathname.startsWith('/mensagens')
  // O Modo sessão é uma tela só, com a própria barra: sem o menu e o rodapé do site.
  const naSessao = /^\/campanhas\/[^/]+\/sessao\/?$/.test(pathname)
  // Montado aqui para a cena 3D ser a mesma ao trocar de conversa.
  const comDadosNoChat = usePalco((p) => p.formatos.length > 0)
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      {!naSessao && <Menu />}
      <div className="flex flex-auto flex-col">
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </div>
      {!noChat && !naSessao && <Rodape />}
      <MusicaDeFundo />
      <ChamadaDeVoz />
      <AvisosGerais />
      <ContaBloqueada />
      <AvisoFlutuante />
      <FaixaForaDoAr />
      {comDadosNoChat && (
        <Suspense fallback={null}>
          <PalcoDosDados />
        </Suspense>
      )}
      <ScrollRestoration />
    </div>
  )
}
