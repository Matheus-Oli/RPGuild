import { useParams } from 'react-router'
import { BotoesFlutuantes } from '@/components/comum/BotoesFlutuantes'
import { Pagina } from '@/components/comum/Pagina'
import { MusicaDaMesa } from '@/features/musica/MusicaDaMesa'
import { useCampanha } from '@/lib/api/campanhas'
import { useDocumento } from '@/lib/api/documentos'
import { isApiError } from '@/lib/api/problem'
import { useCampanhaAoVivo } from '@/lib/tempo-real/campanha'
import { DocumentoIndisponivel } from './DocumentoIndisponivel'
import { EditorDoDocumento } from './EditorDoDocumento'

const semAcesso = (erro: unknown) =>
  isApiError(erro) && (erro.status === 403 || erro.status === 404)

/** `/campanhas/:id/documentos/:documentoId`: o editor (dono) ou a leitura (os outros). */
export function DocumentoPage() {
  const { id: campanhaId = '', documentoId = '' } = useParams()
  const documento = useDocumento(documentoId)
  const campanha = useCampanha(campanhaId)
  useCampanhaAoVivo(campanhaId)

  const erro = documento.error ?? campanha.error
  if (erro) return <DocumentoIndisponivel campanhaId={campanhaId} falhou={!semAcesso(erro)} />

  if (documento.data && campanha.data) {
    // O documento é de outra campanha: para este caminho, ele não existe.
    if (documento.data.campaignId !== campanhaId)
      return <DocumentoIndisponivel campanhaId={campanhaId} />
    return (
      <>
        <EditorDoDocumento key={documentoId} inicial={documento.data} campanha={campanha.data} />
        <BotoesFlutuantes>
          <MusicaDaMesa campanhaId={campanhaId} />
        </BotoesFlutuantes>
      </>
    )
  }

  return <Pagina>{null}</Pagina>
}
