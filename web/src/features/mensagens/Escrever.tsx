import {
  CalendarDays,
  Dices,
  FileText,
  ImagePlus,
  Plus,
  ScrollText,
  SendHorizontal,
  Smile,
  X,
} from 'lucide-react'
import { Popover } from 'radix-ui'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import { bateComABusca } from '@/features/campanhas/regras'
import {
  TEXTO_MAXIMO,
  type CartaoParaMandar,
  type Conversa,
  type FotoParaEnviar,
  type Mensagem,
  type NovaMensagem,
  type TipoDoCartao,
} from '@/lib/api/conversas'
import { useSessao } from '@/lib/api/session'
import { avisar } from '@/lib/avisos'
import { FotoRecusada, prepararFoto } from '@/lib/prepararFoto'
import { TIPOS_DE_IMAGEM } from '@/lib/recortarImagem'
import { avisarQueEstaDigitando } from '@/lib/tempo-real/sininho'
import { cn } from '@/lib/utils'
import { ICONE_DO_CARTAO } from './CartaoNaMensagem'
import { EscolherCartao } from './EscolherCartao'
import { Emojis, Flutuante, ItemDoMenu } from './Flutuante'
import { NovaVotacao } from './NovaVotacao'
import { resumoDaMensagem } from './textos'

const AVISAR_A_CADA_MS = 2500
/** A partir daqui aparece quanto ainda cabe. */
const PERTO_DO_LIMITE = 200

/** O "@" que está sendo escrito, encostado no cursor (o mesmo formato da API). */
const ARROBA = /(?<![A-Za-z0-9_@.])@([A-Za-z0-9_]*)$/
const SUGESTOES_MAXIMO = 6

/** O que ficou escrito em cada conversa, para trocar de tela sem perder. */
const rascunhos = new Map<string, string>()
useSessao.subscribe((sessao) => {
  if (sessao.status === 'anonimo') rascunhos.clear()
})

interface EscreverProps {
  conversa: Conversa
  meuId: string
  /** A mensagem que está sendo respondida. */
  resposta: Mensagem | null
  aoTirarResposta: () => void
  aoEnviar: (nova: NovaMensagem) => void
}

/** Publica a altura da caixa, que muda com o texto e os anexos: no celular, a Bandeja fica em cima dela. */
function medirACaixa(el: HTMLElement | null) {
  if (!el) return
  const raiz = document.documentElement.style
  const observador = new ResizeObserver(() =>
    raiz.setProperty('--altura-escrever', `${el.offsetHeight}px`),
  )
  observador.observe(el)
  return () => {
    observador.disconnect()
    raiz.removeProperty('--altura-escrever')
  }
}

/** A caixa de escrever: Enter manda e Shift+Enter pula linha (no toque, Enter pula linha). */
export function Escrever({ conversa, meuId, resposta, aoTirarResposta, aoEnviar }: EscreverProps) {
  const conversaId = conversa.id
  const [texto, setTexto] = useState(() => rascunhos.get(conversaId) ?? '')
  const [comEmojis, setComEmojis] = useState(false)
  /** O menu do "+": a lista do que mandar ou a escolha de um cartão. */
  const [anexando, setAnexando] = useState<'menu' | TipoDoCartao | null>(null)
  const [cartao, setCartao] = useState<CartaoParaMandar | null>(null)
  const [votacao, setVotacao] = useState(false)
  /** O que vem depois do "@" que está sendo escrito, e qual sugestão está marcada. */
  const [mencao, setMencao] = useState<{ busca: string; marcada: number } | null>(null)
  const [foto, setFoto] = useState<FotoParaEnviar | null>(null)
  const [preparando, setPreparando] = useState(false)
  const campo = useRef<HTMLTextAreaElement>(null)
  const arquivo = useRef<HTMLInputElement>(null)
  /** A foto escolhida que ainda não foi enviada: a prévia dela é solta ao sair da tela. */
  const escolhida = useRef<FotoParaEnviar | null>(null)
  /** Já avisou há pouco: só avisa de novo quando este prazo acabar. */
  const prazoDoAviso = useRef(0)
  const resta = TEXTO_MAXIMO - texto.length
  const IconeDoCartao = ICONE_DO_CARTAO[cartao?.type ?? 'roll']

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
      setCartao(null)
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

  // Escolheu responder: já dá para escrever.
  useEffect(() => {
    if (resposta) campo.current?.focus()
  }, [resposta])

  const sugestoes =
    mencao && conversa.type !== 'direct'
      ? conversa.members
          .filter((m) => m.userId !== meuId && bateComABusca(m, mencao.busca))
          .slice(0, SUGESTOES_MAXIMO)
      : []

  const procurarMencao = (el: HTMLTextAreaElement) => {
    const achada = ARROBA.exec(el.value.slice(0, el.selectionStart))
    setMencao((antes) =>
      !achada ? null : antes?.busca === achada[1] ? antes : { busca: achada[1], marcada: 0 },
    )
  }

  /** Troca o trecho em volta do cursor e deixa o cursor depois dele. */
  const inserir = (novo: string, desde: number, ate: number) => {
    const el = campo.current
    if (!el || texto.length - (ate - desde) + novo.length > TEXTO_MAXIMO) return
    mudar(texto.slice(0, desde) + novo + texto.slice(ate))
    const cursor = desde + novo.length
    requestAnimationFrame(() => el.setSelectionRange(cursor, cursor))
  }

  const mencionar = (nick: string) => {
    const cursor = campo.current?.selectionStart ?? texto.length
    inserir(`@${nick} `, cursor - (mencao?.busca.length ?? 0) - 1, cursor)
    setMencao(null)
    campo.current?.focus()
  }

  /** Setas, Enter, Tab e Esc na lista de menções. Devolve se a tecla foi usada. */
  const teclaNaMencao = (e: KeyboardEvent): boolean => {
    if (!mencao || sugestoes.length === 0) return false
    const passo = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (passo) {
      const total = sugestoes.length
      setMencao({ ...mencao, marcada: (mencao.marcada + passo + total) % total })
    } else if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Tab') {
      mencionar(sugestoes[Math.min(mencao.marcada, sugestoes.length - 1)].nick)
    } else if (e.key === 'Escape') setMencao(null)
    else return false
    e.preventDefault()
    return true
  }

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
    if ((!pronto && !foto && !cartao) || preparando) return
    aoEnviar({ texto: pronto, foto, cartao, datas: null, resposta })
    // A prévia agora é do envio, que solta quando a mensagem chega.
    escolhida.current = null
    setFoto(null)
    setCartao(null)
    setMencao(null)
    aoTirarResposta()
    setTexto('')
    rascunhos.delete(conversaId)
    window.clearTimeout(prazoDoAviso.current)
    prazoDoAviso.current = 0
    campo.current?.focus()
  }

  /** O campo guarda o cursor enquanto o foco está no painel. */
  const porEmoji = (emoji: string) => {
    const el = campo.current
    if (el) inserir(emoji, el.selectionStart, el.selectionEnd)
  }

  return (
    <>
      <form
        ref={medirACaixa}
        className="ms-escrever"
        onSubmit={(e) => {
          e.preventDefault()
          enviar()
        }}
      >
        {sugestoes.length > 0 && (
          <ul className="ms-sugestoes" role="listbox" aria-label="Mencionar">
            {sugestoes.map((m, i) => (
              <li key={m.userId} role="option" aria-selected={i === mencao?.marcada}>
                <button
                  type="button"
                  tabIndex={-1}
                  // Sem tirar o foco da caixa.
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => mencionar(m.nick)}
                >
                  <Avatar nome={m.name} url={m.avatarUrl} className="size-7 text-xs" />
                  <b>{m.name}</b>
                  <span>@{m.nick}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {resposta && (
          <div className="ms-respondendo">
            <span>
              <b>
                Respondendo a {resposta.author.userId === meuId ? 'você' : resposta.author.name}
              </b>
              <span>{resumoDaMensagem(resposta)}</span>
            </span>
            <button
              type="button"
              className="ms-icone"
              aria-label="Não responder"
              title="Não responder"
              onClick={aoTirarResposta}
            >
              <X aria-hidden="true" size={18} strokeWidth={1.8} />
            </button>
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
        {cartao && (
          <div className="ms-cartao-escolhido">
            <span className={cn('ms-cartao-icone', `ms-cor-${cartao.type}`)}>
              <IconeDoCartao aria-hidden="true" size={19} strokeWidth={1.7} />
            </span>
            <b>{cartao.name}</b>
            <button
              type="button"
              className="ms-icone"
              aria-label="Tirar o cartão"
              title="Tirar"
              onClick={() => setCartao(null)}
            >
              <X aria-hidden="true" size={18} strokeWidth={1.8} />
            </button>
          </div>
        )}
        <div className="ms-escrever-linha" data-tour="conversa-escrever">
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
          <Popover.Root
            open={anexando !== null}
            onOpenChange={(aberto) => setAnexando(aberto ? 'menu' : null)}
          >
            <Popover.Trigger asChild>
              <button
                type="button"
                className="ms-icone"
                aria-label="Mandar foto, rolagem, ficha ou documento"
                title="Mandar outra coisa"
                disabled={preparando}
              >
                <Plus aria-hidden="true" size={24} strokeWidth={1.8} />
              </button>
            </Popover.Trigger>
            <Flutuante side="top" align="start" aria-label="O que mandar">
              {anexando === 'menu' || !anexando ? (
                <div className="ms-menu">
                  <ItemDoMenu
                    icone={ImagePlus}
                    onClick={() => {
                      setAnexando(null)
                      arquivo.current?.click()
                    }}
                  >
                    Foto
                  </ItemDoMenu>
                  <ItemDoMenu icone={Dices} onClick={() => setAnexando('roll')}>
                    Rolagem
                  </ItemDoMenu>
                  <ItemDoMenu icone={ScrollText} onClick={() => setAnexando('sheet')}>
                    Ficha
                  </ItemDoMenu>
                  <ItemDoMenu icone={FileText} onClick={() => setAnexando('document')}>
                    Documento
                  </ItemDoMenu>
                  {conversa.type === 'campaign' && (
                    <ItemDoMenu
                      icone={CalendarDays}
                      onClick={() => {
                        setAnexando(null)
                        setVotacao(true)
                      }}
                    >
                      Votação do melhor dia
                    </ItemDoMenu>
                  )}
                </div>
              ) : (
                <EscolherCartao
                  conversa={conversa}
                  tipo={anexando}
                  aoEscolher={(escolhido) => {
                    trocarFoto(null)
                    setCartao(escolhido)
                    setAnexando(null)
                  }}
                />
              )}
            </Flutuante>
          </Popover.Root>
          <Popover.Root open={comEmojis} onOpenChange={setComEmojis}>
            <Popover.Trigger asChild>
              <button type="button" className="ms-icone" aria-label="Emojis" title="Emojis">
                <Smile aria-hidden="true" size={22} strokeWidth={1.6} />
              </button>
            </Popover.Trigger>
            <Flutuante
              side="top"
              align="start"
              aria-label="Emojis"
              // No PC, volta para a caixa; no toque, abriria o teclado.
              onCloseAutoFocus={(e) => {
                e.preventDefault()
                if (!window.matchMedia('(pointer: coarse)').matches) campo.current?.focus()
              }}
            >
              <Emojis aoEscolher={porEmoji} />
            </Flutuante>
          </Popover.Root>
          <textarea
            ref={campo}
            rows={1}
            aria-label="Escreva uma mensagem"
            placeholder="Escreva uma mensagem"
            maxLength={TEXTO_MAXIMO}
            value={texto}
            onChange={(e) => {
              mudar(e.target.value)
              procurarMencao(e.target)
            }}
            onSelect={(e) => procurarMencao(e.currentTarget)}
            onBlur={() => setMencao(null)}
            onPaste={(e) => {
              const colada = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'))
              // Copiado de um editor de texto, vem o texto e uma imagem dele: vale o texto.
              if (!colada || e.clipboardData.getData('text/plain')) return
              e.preventDefault()
              void escolherFoto(colada)
            }}
            onKeyDown={(e) => {
              if (!e.nativeEvent.isComposing && teclaNaMencao(e)) return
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
            disabled={(!texto.trim() && !foto && !cartao) || preparando}
            // Sem tirar o foco da caixa: no celular, o teclado não fecha a cada mensagem.
            onPointerDown={(e) => e.preventDefault()}
          >
            <SendHorizontal aria-hidden="true" size={20} strokeWidth={1.8} />
          </button>
        </div>
      </form>
      {conversa.type === 'campaign' && (
        <NovaVotacao
          aberto={votacao}
          aoFechar={() => setVotacao(false)}
          aoCriar={(datas) => {
            aoEnviar({ texto: texto.trim(), foto: null, cartao: null, datas, resposta })
            aoTirarResposta()
            setTexto('')
            rascunhos.delete(conversaId)
          }}
        />
      )}
    </>
  )
}
