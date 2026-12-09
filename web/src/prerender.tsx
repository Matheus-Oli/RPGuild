/**
 * Entrada só do build (scripts/prerender.mjs): gera o HTML das páginas públicas para buscadores e
 * prévias de link. No navegador o React desenha a página por cima (createRoot), então este HTML
 * só precisa ter o conteúdo e os links certos.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { Menu } from '@/components/layout/Menu'
import { Rodape } from '@/components/layout/Rodape'
import { CadastroPage } from '@/features/contas/CadastroPage'
import { CreditosPage } from '@/features/creditos/CreditosPage'
import { InicioPage } from '@/features/inicio/InicioPage'
import { PrivacidadePage } from '@/features/legal/PrivacidadePage'
import { TermosPage } from '@/features/legal/TermosPage'

export { PAGINAS_PUBLICAS, SITE_URL, tituloCompleto } from '@/app/seo'

function Casca({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <Menu />
      <div className="flex flex-auto flex-col">{children}</div>
      <Rodape />
    </div>
  )
}

const PAGINAS: Record<string, () => ReactNode> = {
  '/': () => <InicioPage />,
  '/cadastro': () => <CadastroPage />,
  '/creditos': () => <CreditosPage />,
  '/termos': () => <TermosPage />,
  '/privacidade': () => <PrivacidadePage />,
}

export function render(caminho: string): string {
  const pagina = PAGINAS[caminho]
  if (!pagina) throw new Error(`Sem prerender para ${caminho}`)
  // Sem rede no build: as consultas ficam em "carregando" e a página sai com o conteúdo fixo dela.
  const queryClient = new QueryClient({ defaultOptions: { queries: { enabled: false } } })
  return renderToString(
    <QueryClientProvider client={queryClient}>
      <StaticRouter location={caminho}>
        <Casca>{pagina()}</Casca>
      </StaticRouter>
    </QueryClientProvider>,
  )
}
