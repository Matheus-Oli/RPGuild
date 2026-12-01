import { Link } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { Button } from '@/components/ui/button'
import { useUsuario } from '@/lib/api/me'
import { linkDeLogin } from '@/lib/rotas'
import { EmConstrucao } from '@/features/em-construcao/EmConstrucao'

/** O Perfil abre sem login; sem conta, mostra o empty state "necessário cadastro". */
export function PerfilPage() {
  const { status } = useUsuario()

  if (status === 'verificando') return <Pagina>{null}</Pagina>
  if (status === 'logado') return <EmConstrucao titulo="Perfil" modulo="Contas" />

  return (
    <Pagina>
      <div className="mb-6 border-b pb-5 lg:hidden">
        <TituloDaPagina>Perfil</TituloDaPagina>
      </div>
      <EstadoVazio
        titulo="Sua ficha de aventureiro"
        texto="Para ter um perfil, crie sua conta. Leva menos de um minuto."
        acoes={
          <>
            <Button asChild>
              <Link to="/cadastro">CRIAR CONTA</Link>
            </Button>
            <Button asChild>
              <Link to={linkDeLogin('/perfil')}>ENTRAR</Link>
            </Button>
          </>
        }
      />
    </Pagina>
  )
}
