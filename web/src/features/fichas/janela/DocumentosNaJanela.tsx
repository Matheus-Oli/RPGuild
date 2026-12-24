import { Button } from '@/components/ui/button'
import { ConteudoDosDocumentos } from '@/features/campanhas/pagina/SecaoDocumentos'
import { AbrirDocumentoNaJanela } from '@/features/documentos/abrirNaJanela'
import { EditorDoDocumento } from '@/features/documentos/EditorDoDocumento'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { useDocumento } from '@/lib/api/documentos'

/**
 * Os documentos da campanha sem sair da tela: a lista e, ao escolher um, ele no lugar dela. Usado na
 * janela por cima da ficha e no Modo sessão.
 */
export function DocumentosNaJanela({
  campanha,
  documentoId,
  aoTrocar,
}: {
  campanha: DetalheDaCampanha
  documentoId: string | null
  aoTrocar: (id: string | null) => void
}) {
  return (
    <AbrirDocumentoNaJanela.Provider value={aoTrocar}>
      {documentoId ? (
        <DocumentoNaJanela id={documentoId} campanha={campanha} aoVoltar={() => aoTrocar(null)} />
      ) : (
        <ConteudoDosDocumentos detalhe={campanha} />
      )}
    </AbrirDocumentoNaJanela.Provider>
  )
}

function DocumentoNaJanela({
  id,
  campanha,
  aoVoltar,
}: {
  id: string
  campanha: DetalheDaCampanha
  aoVoltar: () => void
}) {
  const documento = useDocumento(id)
  const outraCampanha = documento.data && documento.data.campaignId !== campanha.id
  if (documento.error || outraCampanha)
    return (
      <div className="dv-janela-vazio">
        <b>Não foi possível abrir o documento</b>
        <span>Ele não existe mais ou você não tem permissão para vê-lo.</span>
        <Button type="button" size="linha" onClick={aoVoltar}>
          VOLTAR PARA OS DOCUMENTOS
        </Button>
      </div>
    )
  if (!documento.data) return <p className="jc-carregando">Carregando…</p>
  return (
    <EditorDoDocumento
      key={id}
      inicial={documento.data}
      campanha={campanha}
      naJanela={{ aoVoltar }}
    />
  )
}
