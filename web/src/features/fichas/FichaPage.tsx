import { useParams } from 'react-router'
import { Link } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { Pagina } from '@/components/comum/Pagina'
import { Button } from '@/components/ui/button'
import { useCampanha } from '@/lib/api/campanhas'
import { useFicha } from '@/lib/api/fichas'
import { isApiError } from '@/lib/api/problem'
import { FichaAbertaNaTela } from './FichaAbertaNaTela'
import { linkDasFichas } from './regras'

const semAcesso = (erro: unknown) =>
  isApiError(erro) && (erro.status === 403 || erro.status === 404)

function FichaIndisponivel({ campanhaId, falhou }: { campanhaId: string; falhou?: boolean }) {
  return (
    <Pagina>
      <EstadoVazio
        titulo={falhou ? 'Não foi possível abrir a ficha' : 'Ficha não encontrada'}
        texto={
          falhou
            ? 'Algo deu errado ao carregar. Tente de novo daqui a pouco.'
            : 'Ela não existe mais ou você não tem permissão para vê-la.'
        }
        acoes={
          <Button asChild>
            <Link to={linkDasFichas(campanhaId)}>VOLTAR PARA A CAMPANHA</Link>
          </Button>
        }
      />
    </Pagina>
  )
}

/** `/campanhas/:id/fichas/:fichaId`: a ficha, no sistema da campanha. */
export function FichaPage() {
  const { id: campanhaId = '', fichaId = '' } = useParams()
  const ficha = useFicha(fichaId)
  const campanha = useCampanha(campanhaId)

  const erro = ficha.error ?? campanha.error
  if (erro) return <FichaIndisponivel campanhaId={campanhaId} falhou={!semAcesso(erro)} />

  if (ficha.data && campanha.data) {
    // A ficha é de outra campanha: para este caminho, ela não existe.
    if (ficha.data.campaignId !== campanhaId) return <FichaIndisponivel campanhaId={campanhaId} />
    return <FichaAbertaNaTela key={fichaId} ficha={ficha.data} campanha={campanha.data} />
  }

  return <Pagina>{null}</Pagina>
}
