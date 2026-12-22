import { SendHorizontal, Smile } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { TEXTO_MAXIMO } from '@/lib/api/conversas'
import { useSessao } from '@/lib/api/session'
import { avisarQueEstaDigitando } from '@/lib/tempo-real/sininho'

const AVISAR_A_CADA_MS = 2500
/** A partir daqui aparece quanto ainda cabe. */
const PERTO_DO_LIMITE = 200

const EMOJIS = [
  ...['😀', '😂', '🤣', '😊', '😍', '😎', '🤔', '😅', '😭', '😡', '😱', '😴'],
  ...['👍', '👎', '👏', '🙏', '💪', '👋', '❤️', '💔', '🔥', '✨', '🎉', '💀'],
  ...['🎲', '⚔️', '🛡️', '🏹', '🧙', '🐉', '🗡️', '🏰', '📜', '🧪', '💰', '🍺'],
]

/** O que ficou escrito em cada conversa, para trocar de tela sem perder. */
const rascunhos = new Map<string, string>()
useSessao.subscribe((sessao) => {
  if (sessao.status === 'anonimo') rascunhos.clear()
})

interface EscreverProps {
  conversaId: string
  aoEnviar: (texto: string) => void
}

/** A caixa de escrever: Enter manda e Shift+Enter pula linha (no toque, Enter pula linha). */
export function Escrever({ conversaId, aoEnviar }: EscreverProps) {
  const [texto, setTexto] = useState(() => rascunhos.get(conversaId) ?? '')
  const [comEmojis, setComEmojis] = useState(false)
  const campo = useRef<HTMLTextAreaElement>(null)
  /** Já avisou há pouco: só avisa de novo quando este prazo acabar. */
  const prazoDoAviso = useRef(0)
  const resta = TEXTO_MAXIMO - texto.length

  // A caixa cresce com o texto até o máximo do CSS.
  useLayoutEffect(() => {
    const el = campo.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [texto])

  const mudar = (novo: string) => {
    setTexto(novo)
    rascunhos.set(conversaId, novo)
    if (novo.trim() && !prazoDoAviso.current) {
      avisarQueEstaDigitando(conversaId)
      prazoDoAviso.current = window.setTimeout(() => {
        prazoDoAviso.current = 0
      }, AVISAR_A_CADA_MS)
    }
  }

  const enviar = () => {
    const pronto = texto.trim()
    if (!pronto) return
    aoEnviar(pronto)
    setTexto('')
    rascunhos.delete(conversaId)
    window.clearTimeout(prazoDoAviso.current)
    prazoDoAviso.current = 0
    campo.current?.focus()
  }

  const porEmoji = (emoji: string) => {
    const el = campo.current
    if (!el || resta < emoji.length) return
    const { selectionStart: inicio, selectionEnd: fim } = el
    mudar(texto.slice(0, inicio) + emoji + texto.slice(fim))
    requestAnimationFrame(() => el.setSelectionRange(inicio + emoji.length, inicio + emoji.length))
  }

  return (
    <form
      className="ms-escrever"
      onSubmit={(e) => {
        e.preventDefault()
        enviar()
      }}
    >
      {comEmojis && (
        <div className="ms-emojis" role="group" aria-label="Emojis">
          {EMOJIS.map((emoji) => (
            <button key={emoji} type="button" onClick={() => porEmoji(emoji)}>
              {emoji}
            </button>
          ))}
        </div>
      )}
      {resta < PERTO_DO_LIMITE && (
        <span className="ms-resta" aria-live="polite">
          {resta === 1 ? 'Resta 1 caractere' : `Restam ${resta} caracteres`}
        </span>
      )}
      <div className="ms-escrever-linha">
        <button
          type="button"
          className="ms-icone"
          aria-label="Emojis"
          aria-expanded={comEmojis}
          onClick={() => setComEmojis((v) => !v)}
        >
          <Smile aria-hidden="true" size={22} strokeWidth={1.6} />
        </button>
        <textarea
          ref={campo}
          rows={1}
          aria-label="Escreva uma mensagem"
          placeholder="Escreva uma mensagem"
          maxLength={TEXTO_MAXIMO}
          value={texto}
          onChange={(e) => mudar(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
            if (window.matchMedia('(pointer: coarse)').matches) return
            e.preventDefault()
            enviar()
          }}
          className="entrada"
        />
        <button
          type="submit"
          className="ms-mandar"
          aria-label="Enviar"
          disabled={!texto.trim()}
          // Sem tirar o foco da caixa: no celular, o teclado não fecha a cada mensagem.
          onPointerDown={(e) => e.preventDefault()}
        >
          <SendHorizontal aria-hidden="true" size={20} strokeWidth={1.8} />
        </button>
      </div>
    </form>
  )
}
