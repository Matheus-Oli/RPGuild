import Image from '@tiptap/extension-image'
import { Placeholder } from '@tiptap/extensions'
import { useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect, useRef } from 'react'
import type { ConteudoDoDocumento } from '@/lib/api/documentos'
import { linkPermitido } from './regras'

interface OpcoesDoEditor {
  conteudo: ConteudoDoDocumento
  editavel: boolean
  /** Toda mudança no conteúdo (não dispara ao carregar uma versão nova). */
  onMudou: () => void
  /** Ctrl K (Cmd K no Mac). */
  onPedirLink: () => void
}

/**
 * O editor TipTap do documento: só o que a barra usa (negrito, itálico, sublinhado, títulos 1 e 2,
 * lista, citação, link e imagem). Quem não é dono abre o mesmo editor, só para leitura.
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
      StarterKit.configure({
        heading: { levels: [1, 2] },
        code: false,
        codeBlock: false,
        strike: false,
        horizontalRule: false,
        link: {
          openOnClick: !editavel,
          autolink: true,
          defaultProtocol: 'https',
          // Só http e https; o que vier sem protocolo ganha o https.
          isAllowedUri: (url, ctx) =>
            ctx.defaultValidate(url) && (linkPermitido(url) || !/^[a-z][a-z\d+.-]*:/i.test(url)),
          HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' },
        },
      }),
      Image.configure({ HTMLAttributes: { loading: 'lazy' } }),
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
