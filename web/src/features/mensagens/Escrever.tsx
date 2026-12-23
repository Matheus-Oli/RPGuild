import { ImagePlus, SendHorizontal, Smile, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { TEXTO_MAXIMO, type FotoParaEnviar } from '@/lib/api/conversas'
import { useSessao } from '@/lib/api/session'
import { avisar } from '@/lib/avisos'
import { FotoRecusada, prepararFoto } from '@/lib/prepararFoto'
import { TIPOS_DE_IMAGEM } from '@/lib/recortarImagem'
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
  aoEnviar: (texto: string, foto: FotoParaEnviar | null) => void
}

/** A caixa de escrever: Enter manda e Shift+Enter pula linha (no toque, Enter pula linha). */
export function Escrever({ conversaId, aoEnviar }: EscreverProps) {
  const [texto, setTexto] = useState(() => rascunhos.get(conversaId) ?? '')
  const [comEmojis, setComEmojis] = useState(false)
  const [foto, setFoto] = useState<FotoParaEnviar | null>(null)
  const [preparando, setPreparando] = useState(false)
  const campo = useRef<HTMLTextAreaElement>(null)
  const arquivo = useRef<HTMLInputElement>(null)
  /** A foto escolhida que ainda não foi enviada: a prévia dela é solta ao sair da tela. */
  const escolhida = useRef<FotoParaEnviar | null>(null)
  /** Já avisou há pouco: só avisa de novo quando este prazo acabar. */
  const prazoDoAviso = useRef(0)
  const resta = TEXTO_MAXIMO - texto.length

  const trocarFoto = (nova: FotoParaEnviar | null) => {
    if (escolhida.current) URL.revokeObjectURL(escolhida.current.url)
    escolhida.current = nova
    setFoto(nova)
  }
  const naTela = useRef(false)
  useEffect(() => {
    naTela.current = true
    return () => {
      naTela.current = false
      if (escolhida.current) URL.revokeObjectURL(escolhida.current.url)
    }
  }, [])

  const escolherFoto = async (original: File | undefined) => {
    if (!original || preparando) return
    setPreparando(true)
    try {
      const pronta = await prepararFoto(original)
      if (!naTela.current) return
      trocarFoto({ ...pronta, url: URL.createObjectURL(pronta.imagem) })
      campo.current?.focus()
    } catch (erro) {
      avisar(
        erro instanceof FotoRecusada ? erro.message : 'Não foi possível preparar essa foto.',
        'erro',
      )
    } finally {
      setPreparando(false)
    }
  }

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
    if ((!pronto && !foto) || preparando) return
    aoEnviar(pronto, foto)
    // A prévia agora é do envio, que solta quando a mensagem chega.
    escolhida.current = null
    setFoto(null)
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
      {(foto || preparando) && (
        <div className="ms-foto-escolhida">
          {foto && <img src={foto.url} alt="Foto escolhida" />}
          {preparando && <span role="status">Preparando a foto…</span>}
          {foto && !preparando && (
            <button
              type="button"
              className="ms-icone"
              aria-label="Tirar a foto"
              title="Tirar a foto"
              onClick={() => trocarFoto(null)}
            >
              <X aria-hidden="true" size={20} strokeWidth={1.8} />
            </button>
          )}
        </div>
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
        <input
          ref={arquivo}
          type="file"
          accept={TIPOS_DE_IMAGEM.join(',')}
          className="hidden"
          tabIndex={-1}
          onChange={(e) => {
            const original = e.target.files?.[0]
            e.target.value = ''
            void escolherFoto(original)
          }}
        />
        <button
          type="button"
          className="ms-icone"
          aria-label="Foto"
          title="Foto"
          disabled={preparando}
          onClick={() => arquivo.current?.click()}
        >
          <ImagePlus aria-hidden="true" size={22} strokeWidth={1.6} />
        </button>
        <textarea
          ref={campo}
          rows={1}
          aria-label="Escreva uma mensagem"
          placeholder="Escreva uma mensagem"
          maxLength={TEXTO_MAXIMO}
          value={texto}
          onChange={(e) => mudar(e.target.value)}
          onPaste={(e) => {
            const colada = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'))
            // Copiado de um editor de texto, vem o texto e uma imagem dele: vale o texto.
            if (!colada || e.clipboardData.getData('text/plain')) return
            e.preventDefault()
            void escolherFoto(colada)
          }}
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
          disabled={(!texto.trim() && !foto) || preparando}
          // Sem tirar o foco da caixa: no celular, o teclado não fecha a cada mensagem.
          onPointerDown={(e) => e.preventDefault()}
        >
          <SendHorizontal aria-hidden="true" size={20} strokeWidth={1.8} />
        </button>
      </div>
    </form>
  )
}
