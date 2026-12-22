import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { PaginaEmEspera } from '@/components/comum/ForaDoAr'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { Button } from '@/components/ui/button'
import { useUsuario } from '@/lib/api/me'
import { linkDeCadastro, linkDeLogin } from '@/lib/rotas'

interface ExigeLoginProps {
  titulo: string
  texto: string
  children: ReactNode
}

/** Mostra a página só para quem está logado; sem login, o empty state "Necessário entrar". */
export function ExigeLogin({ titulo, texto, children }: ExigeLoginProps) {
  const { status } = useUsuario()
  const { pathname, search } = useLocation()

  if (status === 'verificando') return <PaginaEmEspera />
  if (status === 'logado') return <>{children}</>

  return (
    <Pagina>
      <div className="mb-6 border-b pb-5 lg:hidden">
        <TituloDaPagina>{titulo}</TituloDaPagina>
      </div>
      <EstadoVazio
        titulo="Necessário entrar"
        texto={texto}
        acoes={
          <>
            <Button asChild>
              <Link to={linkDeLogin(pathname + search)}>ENTRAR</Link>
            </Button>
            <Button asChild>
              <Link to={linkDeCadastro(pathname + search)}>CRIAR CONTA</Link>
            </Button>
          </>
        }
      />
    </Pagina>
  )
}
