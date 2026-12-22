import { useReactFlow } from '@xyflow/react'
import { useEffect, useRef } from 'react'
import { FERRAMENTAS } from './ferramentas'
import type { EditorDoQuadro } from './EditorDoQuadro'
import type { Ferramenta } from './useCriarNoQuadro'

/** Onde o teclado é de outra coisa: um texto, uma janela, os painéis do lado. */
const DE_OUTRO =
  'input, textarea, [contenteditable="true"], [role="dialog"], .mm-lateral, .mm-historico'

/** Os atalhos do quadro. As setas (mover o item) são do React Flow. */
export function useTeclasDoQuadro({
  editor,
  podeEditar,
  ligado,
  aoEscolher,
}: {
  editor: EditorDoQuadro
  podeEditar: boolean
  ligado: boolean
  aoEscolher: (f: Ferramenta) => void
}) {
  const { screenToFlowPosition } = useReactFlow()
  const apertou = (e: KeyboardEvent) => {
    const alvo = e.target as Element
    if (e.defaultPrevented || e.isComposing || alvo.closest?.(DE_OUTRO)) return
    const { selecionados, ligacoesSelecionadas } = editor.ver()
    const algum = selecionados.size + ligacoesSelecionadas.size > 0
    const soUm = selecionados.size === 1 ? [...selecionados][0] : null
    const umaLigacao =
      !selecionados.size && ligacoesSelecionadas.size === 1 ? [...ligacoesSelecionadas][0] : null
    const tecla = e.key.length === 1 ? e.key.toLowerCase() : e.key
    const feito = (fazer: () => void) => {
      e.preventDefault()
      fazer()
    }

    if (e.ctrlKey || e.metaKey) {
      if (tecla === 'a') feito(editor.selecionarTudo)
      else if (tecla === 'c') editor.copiar()
      else if (!podeEditar) return
      else if (tecla === 'z') feito(e.shiftKey ? editor.refazer : editor.desfazer)
      else if (tecla === 'y') feito(editor.refazer)
      else if (tecla === 'x' && editor.copiar()) feito(editor.apagarSelecao)
      else if (tecla === 'v') {
        const canto = screenToFlowPosition({ x: 0, y: 0 })
        const outro = screenToFlowPosition({ x: window.innerWidth, y: window.innerHeight })
        feito(() => editor.colar({ ...canto, width: outro.x - canto.x, height: outro.y - canto.y }))
      } else if (tecla === 'd') feito(editor.duplicar)
      return
    }
    if (e.altKey) return
    if (tecla === 'Escape') {
      aoEscolher('mover')
      editor.selecionar([])
      return
    }
    if (!podeEditar) return
    if (tecla === 'Delete' || tecla === 'Backspace') {
      if (algum) feito(editor.apagarSelecao)
      return
    }
    // Num botão, o Enter e o Tab continuam sendo dele.
    const numBotao = !!alvo.closest?.('button, a')
    if ((tecla === 'Enter' || tecla === 'F2') && !numBotao) {
      const id = soUm ?? umaLigacao
      if (id) feito(() => editor.escrever(id))
      return
    }
    if (tecla === 'Tab' && !e.shiftKey && !numBotao && soUm)
      return feito(() => editor.criarAoLado(soUm))
    const ferramenta = FERRAMENTAS.find((f) => f.tecla.toLowerCase() === tecla)
    if (ferramenta && !e.shiftKey) feito(() => aoEscolher(ferramenta.id))
  }

  const atual = useRef(apertou)
  useEffect(() => {
    atual.current = apertou
  })
  useEffect(() => {
    if (!ligado) return
    const ouvir = (e: KeyboardEvent) => atual.current(e)
    window.addEventListener('keydown', ouvir)
    return () => window.removeEventListener('keydown', ouvir)
  }, [ligado])
}
