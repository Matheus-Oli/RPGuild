import Image from '@tiptap/extension-image'
import { Placeholder } from '@tiptap/extensions'
import { useEditor } from '@tiptap/react'
import { useEffect, useRef } from 'react'
import type { ConteudoDoDocumento } from '@/lib/api/documentos'
import { extensoesDoTexto } from './extensoes'

/**
 * A imagem do documento: redimensionável pelos cantos de baixo (a largura e a altura ficam no nó) e
 * com a margem de baixo completando até a próxima linha da pauta, para o texto seguinte continuar
 * em cima das linhas.
 */
const ImagemNaPauta = Image.extend({
  addNodeView() {
    const criar = this.parent?.()
    if (!criar) return null
    return (props) => {
      const vista = criar(props)
      const dom = vista.dom as HTMLElement
      const ajustar = () => {
        const linha = parseFloat(getComputedStyle(dom).getPropertyValue('--dv-linha')) || 30
        const altura = dom.getBoundingClientRect().height
        dom.style.marginBottom = `${Math.ceil(altura / linha) * linha - altura}px`
      }
      const observador = new ResizeObserver(ajustar)
      observador.observe(dom)
      const destruir = vista.destroy?.bind(vista)
      vista.destroy = () => {
        observador.disconnect()
        destruir?.()
      }
      return vista
    }
  },
})

interface OpcoesDoEditor {
  conteudo: ConteudoDoDocumento
  editavel: boolean
  /** Toda mudança no conteúdo (não dispara ao carregar uma versão nova). */
  onMudou: () => void
  /** Ctrl K (Cmd K no Mac). */
  onPedirLink: () => void
}

/**
 * O editor TipTap do documento: só o que a barra usa (negrito, itálico, sublinhado, riscado,
 * títulos 1 a 3, lista, citação, link, tabela e imagem redimensionável). Quem não é dono abre o mesmo editor, só para leitura.
 */
export function useEditorDoDocumento({ conteudo, editavel, onMudou, onPedirLink }: OpcoesDoEditor) {
  const avisos = useRef({ onMudou, onPedirLink })
  useEffect(() => {
    avisos.current = { onMudou, onPedirLink }
  }, [onMudou, onPedirLink])

  return useEditor({
    content: conteudo,
    editable: editavel,
    extensions: [
      ...extensoesDoTexto(editavel),
      ImagemNaPauta.configure({
        HTMLAttributes: { loading: 'lazy' },
        resize: {
          enabled: true,
          directions: ['bottom-left', 'bottom-right'],
          minWidth: 80,
          minHeight: 40,
          alwaysPreserveAspectRatio: true,
        },
      }),
      Placeholder.configure({
        placeholder: editavel ? 'Comece a escrever...' : 'Este documento ainda está vazio.',
      }),
    ],
    editorProps: {
      attributes: { class: 'dv-conteudo', 'aria-label': 'Conteúdo do documento' },
      handleKeyDown: (_view, e) => {
        if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return false
        e.preventDefault()
        avisos.current.onPedirLink()
        return true
      },
    },
    onUpdate: () => avisos.current.onMudou(),
  })
}
