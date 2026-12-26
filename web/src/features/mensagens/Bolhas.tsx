import { useQueryClient } from '@tanstack/react-query'
import { Ellipsis, Pin, Reply, SmilePlus } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import {
  editarMensagem,
  TEXTO_MAXIMO,
  trocarMensagem,
  type Citacao,
  type Conversa,
  type Envio,
  type FotoDaMensagem,
  type Mensagem,
} from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { avisar } from '@/lib/avisos'
import { horaDaRolagem } from '@/lib/datas'
import { cn } from '@/lib/utils'
import { CartaoNaMensagem } from './CartaoNaMensagem'
import { MenuDaMensagem, type TelaDoMenu } from './MenuDaMensagem'
import { TextoDaMensagem } from './TextoDaMensagem'
import { NOME_DO_CARTAO } from './textos'
import { useReagir } from './useReagir'
import { VotacaoDoDia } from './VotacaoDoDia'

function Foto({ url, width, height }: FotoDaMensagem) {
  return <img src={url} width={width} height={height} alt="Foto" className="ms-foto" />
}

/** O trecho da mensagem respondida; clicar leva até ela. */
function Citada({ citacao, meuId, aoIr }: { citacao: Citacao; meuId: string; aoIr: () => void }) {
  const texto = citacao.isDeleted
    ? 'Mensagem apagada'
    : citacao.text ||
      (citacao.cardType ? NOME_DO_CARTAO[citacao.cardType] : citacao.hasImage ? 'Foto' : '')
  return (
    <button type="button" className="ms-citada" disabled={citacao.isDeleted} onClick={aoIr}>
      <b>{citacao.author.userId === meuId ? 'Você' : citacao.author.name}</b>
      <span>{texto}</span>
    </button>
  )
}

interface BolhaDaMensagemProps {
  conversa: Conversa
  mensagem: Mensagem
  meuId: string
  /** Continua a mensagem de cima (mesma pessoa, logo em seguida). */
  junta: boolean
  leitura: string | null
  /** No grupo e na campanha, a cor de quem escreveu. */
  cor?: string
  /** A pessoa acabou de vir até ela pela busca, pela fixada ou pela resposta. */
  destacada: boolean
  /** Ainda não lida quando a conversa abriu, ou chegou depois. */
  nova: boolean
  aoResponder: (mensagem: Mensagem) => void
  aoIrPara: (mensagemId: string) => void
}

export function BolhaDaMensagem({
  conversa,
  mensagem,
  meuId,
  junta,
  leitura,
  cor,
  destacada,
  nova,
  aoResponder,
  aoIrPara,
}: BolhaDaMensagemProps) {
  const [menu, setMenu] = useState<TelaDoMenu | null>(null)
  /** O menu abre junto do botão ou do toque: a mensagem pode ser alta demais para ele caber em volta. */
  const ancora = useRef<{ getBoundingClientRect: () => DOMRect }>({
    getBoundingClientRect: () => new DOMRect(),
  })
  const [editando, setEditando] = useState(false)
  const { author, image, card, poll, replyTo, isDeleted } = mensagem
  const minha = author.userId === meuId
  const comAutor = conversa.type !== 'direct' && !minha
  const comMenu = !isDeleted && !editando

  /** No toque não há hover: tocar na mensagem abre o menu dela. */
  const tocar = (e: MouseEvent) => {
    if (!window.matchMedia('(hover: none)').matches) return
    if ((e.target as Element).closest('a, button, input, textarea')) return
    const ponto = new DOMRect(e.clientX, e.clientY, 0, 0)
    ancora.current = { getBoundingClientRect: () => ponto }
    setMenu('menu')
  }

  const abrirNoBotao = (e: MouseEvent<HTMLButtonElement>, tela: TelaDoMenu) => {
    ancora.current = e.currentTarget
    setMenu(tela)
  }

  return (
    <div
      className={cn(
        'ms-msg',
        minha && 'ms-minha',
        junta && 'ms-junta',
        cor && 'ms-colorida',
        destacada && 'ms-destacada',
      )}
      style={cor ? ({ '--cor': cor } as CSSProperties) : undefined}
    >
      {comAutor && (
        <span className="ms-msg-av">
          {!junta && (
            <LinkDaPessoa foto nick={author.nick}>
              <Avatar nome={author.name} url={author.avatarUrl} className="size-8 text-xs" />
            </LinkDaPessoa>
          )}
        </span>
      )}
      <div className="ms-msg-col">
        {comAutor && !junta && (
          <LinkDaPessoa nick={author.nick} className="ms-msg-autor">
            {author.name}
          </LinkDaPessoa>
        )}
        <Popover.Root open={menu !== null} onOpenChange={(aberto) => !aberto && setMenu(null)}>
          <Popover.Anchor virtualRef={ancora} />
          <div className={cn('ms-msg-linha', menu && 'ms-com-menu')}>
            <div
              className={cn(
                'ms-bolha',
                isDeleted && 'ms-apagada',
                image && 'ms-com-foto',
                (card || poll) && 'ms-com-cartao',
              )}
              onClick={comMenu ? tocar : undefined}
            >
              {replyTo && (
                <Citada citacao={replyTo} meuId={meuId} aoIr={() => aoIrPara(replyTo.id)} />
              )}
              {image && (
                <a href={image.url} target="_blank" rel="noopener noreferrer" title="Ver inteira">
                  <Foto {...image} />
                </a>
              )}
              {card && <CartaoNaMensagem cartao={card} mensagemId={mensagem.id} nova={nova} />}
              {poll && (
                <VotacaoDoDia conversa={conversa} mensagem={{ ...mensagem, poll }} meuId={meuId} />
              )}
              {editando ? (
                <Editar
                  conversaId={conversa.id}
                  mensagem={mensagem}
                  aoFechar={() => setEditando(false)}
                />
              ) : (
                <>
                  <span className="ms-texto-da-msg">
                    {isDeleted ? (
                      'Mensagem apagada'
                    ) : (
                      <TextoDaMensagem
                        texto={mensagem.text}
                        membros={conversa.members}
                        meuId={meuId}
                      />
                    )}
                  </span>
                  <span className="ms-hora">
                    {mensagem.pinnedAt && <Pin aria-label="Fixada" size={13} strokeWidth={2} />}
                    {mensagem.editedAt && 'editada '}
                    <time dateTime={mensagem.createdAt}>{horaDaRolagem(mensagem.createdAt)}</time>
                  </span>
                </>
              )}
            </div>
            {comMenu && (
              <div className="ms-acoes">
                {conversa.canSend && (
                  <>
                    <button
                      type="button"
                      aria-label="Reagir"
                      title="Reagir"
                      onClick={(e) => abrirNoBotao(e, 'emojis')}
                    >
                      <SmilePlus aria-hidden="true" size={17} strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      aria-label="Responder"
                      title="Responder"
                      onClick={() => aoResponder(mensagem)}
                    >
                      <Reply aria-hidden="true" size={17} strokeWidth={1.8} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  aria-label="Mais opções"
                  title="Mais opções"
                  aria-haspopup="dialog"
                  onClick={(e) => abrirNoBotao(e, 'menu')}
                >
                  <Ellipsis aria-hidden="true" size={17} strokeWidth={1.8} />
                </button>
              </div>
            )}
          </div>
          {menu && (
            <MenuDaMensagem
              conversaId={conversa.id}
              mensagem={mensagem}
              meuId={meuId}
              podeEscrever={conversa.canSend}
              telaInicial={menu}
              aoFechar={() => setMenu(null)}
              aoResponder={() => aoResponder(mensagem)}
              aoEditar={() => setEditando(true)}
            />
          )}
        </Popover.Root>
        {mensagem.reactions.length > 0 && (
          <Reacoes conversa={conversa} mensagem={mensagem} meuId={meuId} />
        )}
        {leitura && <span className="ms-leitura">{leitura}</span>}
      </div>
    </div>
  )
}

/** Os emojis embaixo da mensagem, com quantas pessoas usaram cada um. */
function Reacoes({
  conversa,
  mensagem,
  meuId,
}: {
  conversa: Conversa
  mensagem: Mensagem
  meuId: string
}) {
  const reagir = useReagir(conversa.id, mensagem, meuId)
  const porEmoji = new Map<string, string[]>()
  for (const r of mensagem.reactions) {
    porEmoji.set(r.emoji, [...(porEmoji.get(r.emoji) ?? []), r.userId === meuId ? 'Você' : r.name])
  }
  const minha = mensagem.reactions.find((r) => r.userId === meuId)?.emoji

  return (
    <div className="ms-reacoes" role="group" aria-label="Reações">
      {[...porEmoji].map(([emoji, nomes]) => (
        <button
          key={emoji}
          type="button"
          aria-pressed={emoji === minha}
          aria-label={`${emoji} ${nomes.join(', ')}`}
          title={nomes.join(', ')}
          disabled={!conversa.canSend}
          onClick={() => void reagir(emoji)}
        >
          {emoji} <span className="num">{nomes.length}</span>
        </button>
      ))}
    </div>
  )
}

/** A edição no lugar do texto: Enter salva (no PC) e Esc desiste. */
function Editar({
  conversaId,
  mensagem,
  aoFechar,
}: {
  conversaId: string
  mensagem: Mensagem
  aoFechar: () => void
}) {
  const queryClient = useQueryClient()
  const [texto, setTexto] = useState(mensagem.text)
  const [salvando, setSalvando] = useState(false)
  const campo = useRef<HTMLTextAreaElement>(null)
  const pronto = texto.trim()
  // Com foto, cartão ou votação, a mensagem pode ficar sem texto.
  const podeSalvar =
    !salvando && (!!pronto || !!mensagem.image || !!mensagem.card || !!mensagem.poll)

  useLayoutEffect(() => {
    const el = campo.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [texto])

  const salvar = async () => {
    if (!podeSalvar) return
    if (pronto === mensagem.text) return aoFechar()
    setSalvando(true)
    try {
      trocarMensagem(queryClient, conversaId, await editarMensagem(conversaId, mensagem.id, pronto))
      aoFechar()
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
      setSalvando(false)
    }
  }

  return (
    <form
      className="ms-editar"
      onSubmit={(e) => {
        e.preventDefault()
        void salvar()
      }}
    >
      <textarea
        ref={campo}
        rows={1}
        autoFocus
        aria-label="Editar a mensagem"
        maxLength={TEXTO_MAXIMO}
        value={texto}
        onFocus={(e) => e.target.setSelectionRange(texto.length, texto.length)}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') aoFechar()
          if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
          if (window.matchMedia('(pointer: coarse)').matches) return
          e.preventDefault()
          void salvar()
        }}
      />
      <div>
        <button type="button" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="submit" disabled={!podeSalvar}>
          Salvar
        </button>
      </div>
    </form>
  )
}

interface BolhaDoEnvioProps {
  envio: Envio
  aoTentar: () => void
  aoDesistir: () => void
}

/** A mensagem que ainda está indo (ou que não foi, com o motivo). */
export function BolhaDoEnvio({ envio, aoTentar, aoDesistir }: BolhaDoEnvioProps) {
  return (
    <div className="ms-msg ms-minha">
      <div className="ms-msg-col">
        <div
          className={cn('ms-bolha ms-indo', envio.erro && 'ms-falhou', envio.foto && 'ms-com-foto')}
        >
          {envio.foto && (
            <Foto url={envio.foto.url} width={envio.foto.width} height={envio.foto.height} />
          )}
          {envio.cartao && (
            <b className="ms-indo-cartao">
              {NOME_DO_CARTAO[envio.cartao.type]}: {envio.cartao.name}
            </b>
          )}
          {envio.datas && <b className="ms-indo-cartao">{NOME_DO_CARTAO.poll}</b>}
          <span className="ms-texto-da-msg">{envio.texto}</span>
        </div>
        {envio.erro ? (
          <div className="ms-pergunta" role="alert">
            <span>Não foi enviada. {envio.erro}</span>
            <button type="button" className="ms-texto" onClick={aoTentar}>
              Tentar de novo
            </button>
            <button type="button" className="ms-texto" onClick={aoDesistir}>
              Descartar
            </button>
          </div>
        ) : (
          <span className="ms-leitura">Enviando…</span>
        )}
      </div>
    </div>
  )
}
