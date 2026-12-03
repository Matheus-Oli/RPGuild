import { Link } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { Pagina } from '@/components/comum/Pagina'
import { Button } from '@/components/ui/button'
import { linkDosDocumentos } from './regras'

interface DocumentoIndisponivelProps {
  campanhaId: string
  /** Falha que não é 403/404 (API fora do ar, por exemplo). */
  falhou?: boolean
}

/** O documento não existe mais, ou a pessoa não pode vê-lo (403 e 404 da API). */
export function DocumentoIndisponivel({ campanhaId, falhou }: DocumentoIndisponivelProps) {
  return (
    <Pagina>
      <EstadoVazio
        titulo={falhou ? 'Não foi possível abrir o documento' : 'Documento não encontrado'}
        texto={
          falhou
            ? 'Algo deu errado ao carregar. Tente de novo daqui a pouco.'
            : 'Ele não existe mais ou você não tem permissão para vê-lo.'
        }
        acoes={
          <Button asChild>
            <Link to={linkDosDocumentos(campanhaId)}>VOLTAR PARA A CAMPANHA</Link>
          </Button>
        }
      />
    </Pagina>
  )
}
