import { useViewport } from '@xyflow/react'
import {
  ALargeSmall,
  BringToFront,
  Copy,
  Ellipsis,
  MessageSquare,
  Minus,
  MoveHorizontal,
  MoveRight,
  NotebookPen,
  PaintBucket,
  SendToBack,
  Shapes,
  Spline,
  Trash2,
  Type,
} from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Botao } from './Botao'
import type { EditorDoQuadro, EstadoDoEditor } from './EditorDoQuadro'
import { EscolherCor, EscolherForma, EscolherTamanho } from './Escolhas'
import { caixaDeTodas, centro, type Caixa } from './geometria'
import type { AbaDoItem } from './PainelDoItem'

/** Até o item (sobra espaço para a ponta de ligar) e até a borda da tela (px). */
const FOLGA_DO_ITEM = 34
const FOLGA_DA_TELA = 10
/** As barras de cima e de baixo. */
const TOPO_OCUPADO = 68
/** No celular, os avatares de quem está no mapa ficam numa segunda linha. */
const TOPO_OCUPADO_NO_CELULAR = 118
const CELULAR = 1024
const PE_OCUPADO = 72

type Aberta = 'cor' | 'forma' | 'tamanho' | 'setas' | 'mais'

/** O valor que todos têm em comum; undefined se não for o mesmo. */
const emComum = <T, V>(lista: T[], ler: (item: T) => V): V | undefined =>
  new Set(lista.map(ler)).size === 1 ? ler(lista[0]) : undefined

/** As ferramentas em cima do que está selecionado, que seguem a seleção na tela. */
export function FerramentasDaSelecao({
  editor,
  estado,
  podeEditar,
  abrirPainel,
  aoLigar,
}: {
  editor: EditorDoQuadro
  estado: EstadoDoEditor
  podeEditar: boolean
  abrirPainel: (id: string, aba: AbaDoItem) => void
  /** Começa uma ligação a partir deste item. */
  aoLigar: (id: string) => void
}) {
  const barra = useRef<HTMLDivElement>(null)
  const { x: vx, y: vy, zoom } = useViewport()
  const [aberta, setAberta] = useState<Aberta | null>(null)
  const alternar = (qual: Aberta) => setAberta((a) => (a === qual ? null : qual))

  const itens = [...estado.selecionados].flatMap((id) => estado.conteudo.nos.get(id) ?? [])
  const ligacoes = [...estado.ligacoesSelecionadas].flatMap(
    (id) => estado.conteudo.ligacoes.get(id) ?? [],
  )
  const soUm = itens.length === 1 ? itens[0] : null
  const caixas: Caixa[] = itens.length
    ? itens.map((n) => editor.caixa(n.id)!)
    : ligacoes.flatMap((l) => {
        const [a, b] = [editor.caixa(l.from), editor.caixa(l.to)]
        if (!a || !b) return []
        const [de, para] = [centro(a), centro(b)]
        // O meio da linha, onde fica o nome dela.
        return [{ x: (de.x + para.x) / 2, y: (de.y + para.y) / 2, width: 0, height: 0 }]
      })
  const caixa = caixaDeTodas(caixas)

  // Sem lista de dependências: a barra muda de tamanho com o que está dentro dela.
  useLayoutEffect(() => {
    const el = barra.current
    if (!el || !caixa) return
    const [largura, altura] = [window.innerWidth, window.innerHeight]
    const meio = (caixa.x + caixa.width / 2) * zoom + vx
    const x = Math.max(
      FOLGA_DA_TELA,
      Math.min(meio - el.offsetWidth / 2, largura - el.offsetWidth - FOLGA_DA_TELA),
    )
    const emCima = caixa.y * zoom + vy - el.offsetHeight - FOLGA_DO_ITEM
    const embaixo = (caixa.y + caixa.height) * zoom + vy + FOLGA_DO_ITEM
    const ultimo = altura - el.offsetHeight - PE_OCUPADO
    const topo = largura < CELULAR ? TOPO_OCUPADO_NO_CELULAR : TOPO_OCUPADO
    const y =
      emCima >= topo ? Math.min(emCima, ultimo) : embaixo <= ultimo ? Math.max(embaixo, topo) : topo
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
  })

  if (!caixa || estado.emTransito.size || estado.escrevendo) return null
  // Um comentário abre o balão dele, que tem as próprias ferramentas.
  if (soUm?.type === 'comment') return null

  const ids = itens.map((n) => n.id)
  const tipo = emComum(itens, (n) => n.type)
  const soLigacoes = !itens.length
  const umaLigacao = soLigacoes && ligacoes.length === 1 ? ligacoes[0] : null
  const idsDasLigacoes = ligacoes.map((l) => l.id)
  const cor = soLigacoes ? emComum(ligacoes, (l) => l.color) : emComum(itens, (n) => n.color)

  if (!podeEditar && !soUm) return null
  return (
    <div
      ref={barra}
      className="mm-painel mm-ferramentas"
      role="toolbar"
      aria-label={soLigacoes ? 'Ligação' : 'Item'}
      // O toque aqui não pode tirar o foco do quadro.
      onPointerDown={(e) => e.preventDefault()}
    >
      {podeEditar && aberta && (
        <div className="mm-opcoes">
          {aberta === 'cor' && (
            <EscolherCor
              valor={cor}
              aoMudar={(color) =>
                soLigacoes
                  ? editor.mudarLigacoes(idsDasLigacoes, { color })
                  : editor.mudarItens(ids, { color })
              }
            />
          )}
          {aberta === 'forma' && tipo === 'shape' && (
            <EscolherForma
              valor={emComum(itens, (n) => n.shape)}
              aoMudar={(shape) => editor.mudarItens(ids, { shape })}
            />
          )}
          {aberta === 'tamanho' && (tipo === 'text' || tipo === 'drawing') && (
            <EscolherTamanho
              de={tipo === 'text' ? 'Letra' : 'Traço'}
              valor={emComum(itens, (n) => n.size ?? 0)}
              aoMudar={(size) => editor.mudarItens(ids, { size })}
            />
          )}
          {aberta === 'setas' && soLigacoes && (
            <div role="group" aria-label="Setas" className="mm-escolhas">
              {[
                { icone: Minus, rotulo: 'Sem seta', plain: true, bidirectional: false },
                { icone: MoveRight, rotulo: 'Com seta', plain: false, bidirectional: false },
                {
                  icone: MoveHorizontal,
                  rotulo: 'Seta nas duas pontas',
                  plain: false,
                  bidirectional: true,
                },
              ].map(({ icone, rotulo, plain, bidirectional }) => (
                <Botao
                  key={rotulo}
                  icone={icone}
                  rotulo={rotulo}
                  aria-pressed={ligacoes.every(
                    (l) => l.plain === plain && l.bidirectional === bidirectional,
                  )}
                  onClick={() => editor.mudarLigacoes(idsDasLigacoes, { plain, bidirectional })}
                />
              ))}
            </div>
          )}
          {aberta === 'mais' && !soLigacoes && (
            <div role="group" aria-label="Mais" className="mm-escolhas">
              <Botao icone={Copy} rotulo="Duplicar (Ctrl+D)" onClick={editor.duplicar} />
              <Botao
                icone={BringToFront}
                rotulo="Trazer para a frente"
                onClick={() => editor.levarPara('frente')}
              />
              <Botao
                icone={SendToBack}
                rotulo="Mandar para trás"
                onClick={() => editor.levarPara('tras')}
              />
            </div>
          )}
        </div>
      )}
      <div className="flex">
        {podeEditar && (
          <Botao
            icone={PaintBucket}
            rotulo="Cor"
            aria-expanded={aberta === 'cor'}
            onClick={() => alternar('cor')}
          />
        )}
        {podeEditar && tipo === 'shape' && (
          <Botao
            icone={Shapes}
            rotulo="Trocar a forma"
            aria-expanded={aberta === 'forma'}
            onClick={() => alternar('forma')}
          />
        )}
        {podeEditar && (tipo === 'text' || tipo === 'drawing') && (
          <Botao
            icone={ALargeSmall}
            rotulo={tipo === 'text' ? 'Tamanho da letra' : 'Grossura do traço'}
            aria-expanded={aberta === 'tamanho'}
            onClick={() => alternar('tamanho')}
          />
        )}
        {podeEditar && soLigacoes && (
          <Botao
            icone={MoveRight}
            rotulo="Setas"
            aria-expanded={aberta === 'setas'}
            onClick={() => alternar('setas')}
          />
        )}
        {podeEditar && (umaLigacao || (soUm && soUm.type !== 'drawing')) && (
          <Botao
            icone={Type}
            rotulo="Escrever (Enter)"
            onClick={() => editor.escrever((umaLigacao ?? soUm)!.id)}
          />
        )}
        {podeEditar && soUm && (
          <Botao icone={Spline} rotulo="Ligar a outro item" onClick={() => aoLigar(soUm.id)} />
        )}
        {soUm && (
          <>
            <Botao
              icone={NotebookPen}
              rotulo="Nota, link e imagem"
              onClick={() => abrirPainel(soUm.id, 'detalhes')}
            />
            <Botao
              icone={MessageSquare}
              rotulo="Comentários"
              onClick={() => abrirPainel(soUm.id, 'comentarios')}
            />
          </>
        )}
        {podeEditar && !soLigacoes && (
          <Botao
            icone={Ellipsis}
            rotulo="Mais"
            aria-expanded={aberta === 'mais'}
            onClick={() => alternar('mais')}
          />
        )}
        {podeEditar && (
          <Botao icone={Trash2} rotulo="Apagar (Delete)" onClick={editor.apagarSelecao} />
        )}
      </div>
    </div>
  )
}
