import {
  ListPlus,
  MessageSquare,
  NotebookPen,
  PaintBucket,
  Plus,
  Spline,
  Trash2,
  Type,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { Botao } from './Botao'
import { CORES } from './cores'
import type { EditorDoMapa, EstadoDoEditor } from './EditorDoMapa'
import type { AbaDoItem } from './PainelDoItem'

/** Distância até o item e até a borda da tela (px). */
const FOLGA = 10
/** A altura das barras de cima: as ferramentas passam para baixo do item antes de encostar nelas. */
const TOPO_OCUPADO = 68
/** O botão de abrir e fechar o ramo fica colado no item: o "+" vai depois dele. */
const LUGAR_DO_ABRIR = 14

const mover = (el: HTMLElement | null, x: number, y: number) => {
  if (!el) return
  el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
  el.style.visibility = 'visible'
}
const esconder = (el: HTMLElement | null) => {
  if (el) el.style.visibility = 'hidden'
}

/** As ferramentas em cima do item selecionado e o "+" ao lado dele, que seguem o item na tela. */
export function FerramentasDoItem({
  editor,
  estado,
  abrirPainel,
}: {
  editor: EditorDoMapa
  estado: EstadoDoEditor
  abrirPainel: (id: string, aba: AbaDoItem) => void
}) {
  const barra = useRef<HTMLDivElement>(null)
  const maisNaEsquerda = useRef<HTMLDivElement>(null)
  const maisNaDireita = useRef<HTMLDivElement>(null)
  const [coresAbertas, setCoresAbertas] = useState(false)
  const quantos = estado.selecionados.length
  const umSo = quantos === 1

  // O mapa anda por `transform` (arrasto, zoom, gente mexendo): a posição é conferida a cada quadro.
  useEffect(() => {
    let quadro = 0
    let conferido = ''
    let cobreMenosEmbaixo = false
    const seguir = () => {
      quadro = requestAnimationFrame(seguir)
      const caixa = editor.caixaDaSelecao()
      if (!caixa) {
        for (const r of [barra, maisNaEsquerda, maisNaDireita]) esconder(r.current)
        return
      }
      const { esquerda, direita, cima, baixo, lados, temFilhos } = caixa
      const b = barra.current
      if (b) {
        const centro = (esquerda + direita - b.offsetWidth) / 2
        const x = Math.max(FOLGA, Math.min(centro, window.innerWidth - b.offsetWidth - FOLGA))
        const emCima = cima - b.offsetHeight - FOLGA
        const embaixo = baixo + FOLGA
        const tamanho = { largura: b.offsetWidth, altura: b.offsetHeight }
        // Só confere os vizinhos quando algo mudou: arrastar o mapa não muda quem está perto.
        const agora = `${editor.oQueEstaNaTela}|${tamanho.largura}|${tamanho.altura}`
        if (agora !== conferido) {
          conferido = agora
          cobreMenosEmbaixo =
            editor.itensCobertos({ x, y: embaixo, ...tamanho }) <
            editor.itensCobertos({ x, y: emCima, ...tamanho })
        }
        const cabeEmbaixo = embaixo + b.offsetHeight < window.innerHeight - TOPO_OCUPADO
        const vaiParaBaixo = emCima < TOPO_OCUPADO || (cobreMenosEmbaixo && cabeEmbaixo)
        mover(b, x, vaiParaBaixo ? embaixo : emCima)
      }
      const longe = FOLGA + (temFilhos ? LUGAR_DO_ABRIR : 0)
      const e = maisNaEsquerda.current
      const d = maisNaDireita.current
      if (e && lados.includes('esquerda'))
        mover(e, esquerda - e.offsetWidth - longe, (cima + baixo - e.offsetHeight) / 2)
      else esconder(e)
      if (d && lados.includes('direita'))
        mover(d, direita + longe, (cima + baixo - d.offsetHeight) / 2)
      else esconder(d)
    }
    seguir()
    return () => cancelAnimationFrame(quadro)
  }, [editor])

  return (
    // O toque aqui não pode tirar o foco (e a seleção) do mapa.
    <div className="mm-do-item" onPointerDown={(e) => e.preventDefault()}>
      <div ref={barra} className="mm-painel mm-ferramentas" role="toolbar" aria-label="Item">
        {coresAbertas && quantos > 0 && (
          <div role="group" aria-label="Cor do item" className="mm-cores">
            {[{ chave: null, nome: 'Sem cor' }, ...CORES].map((c) => (
              <button
                key={c.nome}
                type="button"
                className={cn('mm-cor', !c.chave && 'sem')}
                style={c.chave ? { background: `var(--mm-${c.chave})` } : undefined}
                title={c.nome}
                aria-label={c.nome}
                aria-pressed={estado.cor === c.chave}
                onClick={() => editor.pintar(c.chave)}
              />
            ))}
          </div>
        )}
        <div className="flex">
          {quantos > 0 && (
            <Botao
              icone={PaintBucket}
              rotulo="Cor"
              aria-expanded={coresAbertas}
              onClick={() => setCoresAbertas((a) => !a)}
            />
          )}
          {(umSo || estado.ligacaoSelecionada) && (
            <Botao icone={Type} rotulo="Escrever (F2)" onClick={editor.escrever} />
          )}
          {umSo && <Botao icone={Spline} rotulo="Ligar a outro item" onClick={editor.ligar} />}
          {umSo && !estado.soRaiz && (
            <Botao
              icone={ListPlus}
              rotulo="Adicionar ao lado (Enter)"
              onClick={editor.adicionarAoLado}
            />
          )}
          {umSo && (
            <>
              <Botao
                icone={NotebookPen}
                rotulo="Nota, link e imagem"
                onClick={() => abrirPainel(estado.selecionados[0], 'detalhes')}
              />
              <Botao
                icone={MessageSquare}
                rotulo="Comentários"
                onClick={() => abrirPainel(estado.selecionados[0], 'comentarios')}
              />
            </>
          )}
          {!estado.soRaiz && (
            <>
              <span className="mm-divisor self-center" />
              <Botao icone={Trash2} rotulo="Apagar (Delete)" onClick={editor.apagar} />
            </>
          )}
        </div>
      </div>
      {umSo && (
        <>
          <div ref={maisNaEsquerda} className="mm-mais">
            <button
              type="button"
              title="Adicionar dentro (Tab)"
              aria-label={estado.soRaiz ? 'Adicionar à esquerda' : 'Adicionar dentro (Tab)'}
              onClick={() => editor.adicionarDentro(estado.soRaiz ? 'esquerda' : undefined)}
            >
              <Plus aria-hidden="true" size={16} strokeWidth={2.4} />
            </button>
          </div>
          <div ref={maisNaDireita} className="mm-mais">
            <button
              type="button"
              title="Adicionar dentro (Tab)"
              aria-label={estado.soRaiz ? 'Adicionar à direita' : 'Adicionar dentro (Tab)'}
              onClick={() => editor.adicionarDentro(estado.soRaiz ? 'direita' : undefined)}
            >
              <Plus aria-hidden="true" size={16} strokeWidth={2.4} />
            </button>
            {estado.vazio && (
              <span className="mm-dica">
                <kbd>Enter</kbd> ou <kbd>Tab</kbd> para criar o primeiro item
              </span>
            )}
          </div>
        </>
      )}
    </div>
  )
}
