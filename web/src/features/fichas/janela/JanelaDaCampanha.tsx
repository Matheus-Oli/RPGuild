import { BookOpen, ScrollText, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Button } from '@/components/ui/button'
import { Abas } from '@/features/campanhas/pagina/Abas'
import { useMapaComAlfinetes } from '@/features/campanhas/pagina/mapa/useMapaComAlfinetes'
import { ConteudoDosDocumentos } from '@/features/campanhas/pagina/SecaoDocumentos'
import { AbrirDocumentoNaJanela } from '@/features/documentos/abrirNaJanela'
import { EditorDoDocumento } from '@/features/documentos/EditorDoDocumento'
import { BotaoMaximizar, DicaDaJanela } from '@/features/rolagens/JanelaFlutuante'
import { BORDAS, useJanelaMovel, type OpcoesDaJanela } from '@/features/rolagens/useJanelaMovel'
import { modalAberto } from '@/features/tours/dom'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { useDocumento } from '@/lib/api/documentos'
import type { MapaDaCampanha } from '@/lib/api/mapa'
import { useUsuario } from '@/lib/api/me'
import { cn } from '@/lib/utils'
import { useMapaNaTela } from './useMapaNaTela'

type AbaDaJanela = 'documentos' | 'mapa'

const OPCOES_DA_JANELA: OpcoesDaJanela = {
  chave: 'rpguild.ficha.janela-da-campanha',
  larguraMinima: 380,
  alturaMinima: 320,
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

function MapaNaJanela({
  campanha,
  mapa,
}: {
  campanha: DetalheDaCampanha
  mapa: MapaDaCampanha & { imageUrl: string }
}) {
  const { usuario } = useUsuario()
  const { acoes, corpo } = useMapaComAlfinetes({ detalhe: campanha, mapa, meuId: usuario?.id })
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap justify-end gap-2">{acoes}</div>
      {corpo}
    </div>
  )
}

interface JanelaDaCampanhaProps {
  campanha: DetalheDaCampanha
  /** `flutuante` no PC (move e muda de tamanho, como a bandeja); `gaveta` no celular. */
  como: 'flutuante' | 'gaveta'
  aberta: boolean
  onFechar: () => void
}

/**
 * Os documentos e o mapa da campanha por cima da ficha, para consultar e editar sem sair dela. Fechar
 * só esconde: o documento aberto (e o que não foi salvo) continua lá ao abrir de novo. Sair da ficha
 * com mudança não salva pergunta antes, como na página do documento.
 */
export function JanelaDaCampanha({ campanha, como, aberta, onFechar }: JanelaDaCampanhaProps) {
  const mapa = useMapaNaTela(campanha.id)
  const [aba, setAba] = useState<AbaDaJanela>('documentos')
  const [documentoId, setDocumentoId] = useState<string | null>(null)
  const tituloId = useId()
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const flutuante = como === 'flutuante'
  const { ref, estilo, eventos, maximizada, alternarMaximizada, aoDuploClique } = useJanelaMovel(
    flutuante,
    OPCOES_DA_JANELA,
  )
  const abaAtual: AbaDaJanela = mapa ? aba : 'documentos'

  useEffect(() => {
    if (aberta) tituloRef.current?.focus({ preventScroll: true })
  }, [aberta])

  // Esc fecha; com um modal (do documento ou do mapa) aberto por cima, o Esc é dele.
  const tecla = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || e.defaultPrevented || modalAberto()) return
    e.stopPropagation()
    onFechar()
  }

  const painel = (
    <aside
      ref={ref}
      id="janela-da-campanha"
      hidden={!aberta}
      className={cn('bj jc', flutuante ? 'jc-flutuante' : 'bj-gaveta jc-gaveta')}
      style={estilo}
      role={flutuante ? 'dialog' : undefined}
      aria-labelledby={tituloId}
      onKeyDown={tecla}
    >
      {flutuante &&
        BORDAS.map((b) => (
          <span
            key={b}
            aria-hidden="true"
            data-borda={b}
            className={`bj-borda bj-borda-${b}`}
            {...eventos}
          />
        ))}
      <div
        className={cn('bj-cab', flutuante && 'bj-cab-move')}
        data-borda={flutuante ? 'mover' : undefined}
        {...(flutuante ? { ...eventos, onDoubleClick: aoDuploClique } : {})}
      >
        <span className="bj-cab-ico" aria-hidden="true">
          <BookOpen size={20} strokeWidth={1.8} />
        </span>
        <div>
          <h2 id={tituloId} ref={tituloRef} tabIndex={-1}>
            {mapa ? 'Documentos e mapa' : 'Documentos'}
          </h2>
          <small>{campanha.name}</small>
        </div>
        {flutuante && <BotaoMaximizar maximizada={maximizada} onAlternar={alternarMaximizada} />}
        <button
          type="button"
          className="bj-x"
          aria-label="Fechar"
          title="Fechar"
          onClick={onFechar}
        >
          <X aria-hidden="true" size={19} strokeWidth={1.8} />
        </button>
      </div>
      {flutuante && aberta && <DicaDaJanela />}
      {mapa && (
        <div className="jc-abas">
          <Abas
            rotulo="Documentos ou mapa"
            abas={[
              { id: 'documentos', rotulo: 'Documentos' },
              { id: 'mapa', rotulo: 'Mapa' },
            ]}
            atual={abaAtual}
            onTrocar={setAba}
          />
        </div>
      )}
      <AreaDeRolagem className="jc-rolagem" rotulo={abaAtual === 'mapa' ? 'Mapa' : 'Documentos'}>
        {/* As duas abas ficam montadas: trocar de aba não perde o documento aberto. */}
        <div className="jc-corpo" hidden={abaAtual !== 'documentos'}>
          <AbrirDocumentoNaJanela.Provider value={setDocumentoId}>
            {documentoId ? (
              <DocumentoNaJanela
                id={documentoId}
                campanha={campanha}
                aoVoltar={() => setDocumentoId(null)}
              />
            ) : (
              <ConteudoDosDocumentos detalhe={campanha} />
            )}
          </AbrirDocumentoNaJanela.Provider>
        </div>
        {mapa && (
          <div className="jc-corpo" hidden={abaAtual !== 'mapa'}>
            <MapaNaJanela campanha={campanha} mapa={mapa} />
          </div>
        )}
      </AreaDeRolagem>
    </aside>
  )
  // Num portal: dentro de um ancestral com `transform`, o `fixed` ficaria preso nele.
  return createPortal(painel, document.body)
}

/** O botão flutuante que abre a janela. Some enquanto ela está aberta. */
export function BotaoDaJanelaDaCampanha({
  aberta,
  comMapa,
  onAbrir,
}: {
  aberta: boolean
  comMapa: boolean
  onAbrir: () => void
}) {
  const botao = useRef<HTMLButtonElement>(null)
  const estavaAberta = useRef(aberta)

  // Ao fechar, o foco volta para o botão (se não foi para outro lugar).
  useEffect(() => {
    const ativo = document.activeElement
    if (estavaAberta.current && !aberta && (!ativo || ativo === document.body))
      botao.current?.focus({ preventScroll: true })
    estavaAberta.current = aberta
  }, [aberta])

  const rotulo = comMapa ? 'Documentos e mapa' : 'Documentos'
  return (
    <button
      ref={botao}
      type="button"
      className={cn('botao-flutuante bj-fab jc-fab', aberta && 'escondido')}
      aria-expanded={aberta}
      aria-controls="janela-da-campanha"
      data-tour="janela-campanha"
      aria-label={`Abrir ${rotulo.toLowerCase()} da campanha`}
      tabIndex={aberta ? -1 : 0}
      onClick={onAbrir}
    >
      <ScrollText aria-hidden="true" size={18} strokeWidth={1.8} />
      <span className="bj-fab-txt">{comMapa ? 'Docs e mapa' : 'Documentos'}</span>
    </button>
  )
}
