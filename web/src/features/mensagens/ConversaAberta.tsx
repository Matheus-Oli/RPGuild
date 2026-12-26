import { useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowLeft, BellOff, MessageCircle, Search } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Link } from 'react-router'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { coresDe } from '@/features/voz/cores'
import { CartaoDaChamada } from '@/features/voz/CartaoDaChamada'
import {
  carregarAte,
  lerConversa,
  useConversa,
  useEnviar,
  useMensagens,
  type Conversa,
  type Mensagem,
} from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import { avisar } from '@/lib/avisos'
import { tituloDoDia } from '@/lib/datas'
import { useEventoDoSininho } from '@/lib/tempo-real/sininho'
import { AdministrarGrupo } from './AdministrarGrupo'
import { BolhaDaMensagem, BolhaDoEnvio } from './Bolhas'
import { BotaoDoSom } from './BotaoDoSom'
import { tourDeMensagens } from '@/features/tours/definicoes/mensagens'
import { useTourDaTela } from '@/features/tours/useTourDaTela'
import { useCelular } from '@/lib/useCelular'
import { BuscaNaConversa } from './BuscaNaConversa'
import { Escrever } from './Escrever'
import { Fixadas } from './Fixadas'
import { AvatarDaConversa } from './AvatarDaConversa'
import { MenuDaConversa } from './MenuDaConversa'
import { mostrarConversa } from '@/lib/somDasMensagens'
import { nomeDaConversa, outroDe, primeiroNome, textoDoAcontecimento } from './textos'

/** Mensagens seguidas da mesma pessoa dentro desse tempo ficam juntas, sem repetir o nome. */
const JUNTAS_MS = 5 * 60 * 1000
/** Quanto dura o "digitando" sem um aviso novo (o outro lado avisa a cada 2,5 s). */
const DIGITANDO_MS = 4000
/** A partir de quanto rolado para cima aparece o botão de voltar ao fim. */
const LONGE_DO_FIM_PX = 240
/** Quanto dura o destaque da mensagem a que a pessoa foi levada. */
const DESTAQUE_MS = 2200

interface ConversaAbertaProps {
  id: string
  meuId: string
  /** A administração do grupo no lugar das mensagens. */
  noGrupo?: boolean
  /** O chat aberto dentro da página da campanha. */
  naCampanha?: boolean
}

export function ConversaAberta({ id, meuId, noGrupo, naCampanha = false }: ConversaAbertaProps) {
  const { conversa, carregando, erro } = useConversa(id)

  if (carregando) return null
  if (!conversa) {
    const naoExiste = isApiError(erro) && erro.status < 500 && erro.status !== 429
    return (
      <div className="ms-vazio">
        <p>
          {naoExiste
            ? 'Essa conversa não existe mais ou você não faz parte dela.'
            : 'Não deu para abrir a conversa. Tente de novo em instantes.'}
        </p>
        <Link to="/mensagens" className="ms-botao">
          Ver as conversas
        </Link>
      </div>
    )
  }
  if (noGrupo && conversa.type === 'group') {
    return <AdministrarGrupo conversa={conversa} meuId={meuId} />
  }
  return <Mensagens conversa={conversa} meuId={meuId} naCampanha={naCampanha} />
}

/** Quem está escrevendo agora. */
function useDigitando(id: string) {
  const [quem, setQuem] = useState<string[]>([])
  const prazos = useRef(new Map<string, number>())

  const parar = (userId: string) => {
    window.clearTimeout(prazos.current.get(userId))
    prazos.current.delete(userId)
    setQuem((lista) => lista.filter((x) => x !== userId))
  }

  useEventoDoSininho('ConversationTyping', ({ conversationId, userId }) => {
    if (conversationId !== id) return
    window.clearTimeout(prazos.current.get(userId))
    prazos.current.set(
      userId,
      window.setTimeout(() => parar(userId), DIGITANDO_MS),
    )
    setQuem((lista) => (lista.includes(userId) ? lista : [...lista, userId]))
  })
  useEventoDoSininho('ConversationMessage', ({ conversationId, message }) => {
    if (conversationId === id) parar(message.author.userId)
  })

  useEffect(() => {
    const pendentes = prazos.current
    return () => pendentes.forEach((prazo) => window.clearTimeout(prazo))
  }, [])

  return quem
}

/** Marca como lida enquanto a pessoa olha para a conversa (aba na frente e com foco). */
function useLeitura(conversa: Conversa, meuId: string, ultima: Mensagem | undefined) {
  const queryClient = useQueryClient()
  const lidaAte = conversa.members.find((m) => m.userId === meuId)?.readUntil
  const falta =
    !!ultima && (conversa.isNew || !lidaAte || Date.parse(ultima.createdAt) > Date.parse(lidaAte))

  useEffect(() => {
    mostrarConversa(conversa.id)
    return () => mostrarConversa(null)
  }, [conversa.id])

  useEffect(() => {
    if (!falta || !ultima) return
    const ler = () => {
      if (document.hasFocus()) lerConversa(queryClient, conversa.id, ultima, meuId)
    }
    ler()
    window.addEventListener('focus', ler)
    return () => window.removeEventListener('focus', ler)
  }, [falta, ultima, queryClient, conversa.id, meuId])
}

/** "Lida", "Lida por Ana e Beto" ou "Enviada", embaixo da minha última mensagem. */
function leituraDe(conversa: Conversa, mensagem: Mensagem, meuId: string): string {
  const outros = conversa.members.filter((m) => m.userId !== meuId)
  const leram = outros.filter(
    (m) => m.readUntil && Date.parse(m.readUntil) >= Date.parse(mensagem.createdAt),
  )
  if (leram.length === 0) return 'Enviada'
  if (conversa.type === 'direct') return 'Lida'
  if (leram.length === outros.length) return 'Lida por todos'
  return `Lida por ${leram.map((m) => primeiroNome(m.name)).join(', ')}`
}

/** Leva até uma mensagem, mesmo antiga: carrega o que falta, rola até ela e a destaca. */
function useIrPara(id: string, rolagem: RefObject<HTMLDivElement | null>) {
  const queryClient = useQueryClient()
  // Objeto, para ir de novo à mesma mensagem.
  const [alvo, setAlvo] = useState<{ id: string } | null>(null)

  useEffect(() => {
    if (!alvo) return
    rolagem.current
      ?.querySelector(`[data-mensagem="${alvo.id}"]`)
      ?.scrollIntoView({ block: 'center' })
    const prazo = window.setTimeout(() => setAlvo(null), DESTAQUE_MS)
    return () => window.clearTimeout(prazo)
  }, [alvo, rolagem])

  const irPara = async (mensagemId: string) => {
    try {
      if (await carregarAte(queryClient, id, mensagemId)) setAlvo({ id: mensagemId })
      else avisar('Essa mensagem não está mais na conversa.', 'erro')
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
    }
  }

  return { destacada: alvo?.id, irPara: (mensagemId: string) => void irPara(mensagemId) }
}

function Mensagens({
  conversa,
  meuId,
  naCampanha,
}: {
  conversa: Conversa
  meuId: string
  naCampanha: boolean
}) {
  const celular = useCelular()
  const { id } = conversa
  const cores = conversa.type === 'direct' ? {} : coresDe(conversa.members)
  const lista = useMensagens(id)
  const { envios, enviar, tentarDeNovo, desistir } = useEnviar(id)
  const digitando = useDigitando(id)
  const rolagem = useRef<HTMLDivElement>(null)
  const topo = useRef<HTMLDivElement>(null)
  const [longe, setLonge] = useState(false)
  const [buscando, setBuscando] = useState(false)
  const [respondendo, setRespondendo] = useState<Mensagem | null>(null)
  const { destacada, irPara } = useIrPara(id, rolagem)
  const tour = useTourDaTela(tourDeMensagens, { pronto: lista.isSuccess, bloqueado: naCampanha })

  const novasPrimeiro = lista.data ?? []
  const mensagens = [...novasPrimeiro].reverse()
  const minhaUltima = novasPrimeiro.find((m) => m.type === 'text' && m.author.userId === meuId)
  // Lido antes de o `useLeitura` marcar: o que veio depois disso é novo para a pessoa.
  const [lidaAoAbrir] = useState(
    () => conversa.members.find((m) => m.userId === meuId)?.readUntil ?? null,
  )
  useLeitura(conversa, meuId, novasPrimeiro[0])

  // Chegou ao começo do que está carregado: busca as mais antigas.
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = lista
  useEffect(() => {
    const alvo = topo.current
    if (!alvo || !hasNextPage || isFetchingNextPage) return
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada?.isIntersecting) void fetchNextPage()
      },
      { root: rolagem.current, rootMargin: '300px 0px 0px 0px' },
    )
    observador.observe(alvo)
    return () => observador.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  // A área é `column-reverse`: o zero da rolagem é o fim da conversa. Um envio meu (e o aviso de
  // que falhou) sempre aparece inteiro, mesmo que a rolagem estivesse no meio do caminho.
  useLayoutEffect(() => {
    if (envios.length > 0) rolagem.current?.scrollTo({ top: 0 })
  }, [envios])

  const irAoFim = () => rolagem.current?.scrollTo({ top: 0, behavior: 'smooth' })

  const outro = conversa.type === 'direct' ? outroDe(conversa, meuId) : undefined
  const escrevendo = conversa.members
    .filter((m) => digitando.includes(m.userId))
    .map((m) => primeiroNome(m.name))

  return (
    <>
      <header className="ms-cab" data-tour="conversa-cabecalho">
        {!naCampanha && (
          <>
            <Link to="/mensagens" className="ms-icone ms-voltar" aria-label="Voltar às conversas">
              <ArrowLeft aria-hidden="true" size={20} strokeWidth={1.8} />
            </Link>
            {outro ? (
              <LinkDaPessoa foto nick={outro.nick}>
                <AvatarDaConversa conversa={conversa} meuId={meuId} />
              </LinkDaPessoa>
            ) : (
              <AvatarDaConversa conversa={conversa} meuId={meuId} />
            )}
          </>
        )}
        <div className="ms-cab-txt">
          <h2>
            {outro ? (
              <LinkDaPessoa nick={outro.nick}>{outro.name}</LinkDaPessoa>
            ) : naCampanha ? (
              <>
                <MessageCircle aria-hidden="true" size={20} strokeWidth={1.7} /> Chat de texto
              </>
            ) : conversa.campaignId ? (
              <Link to={`/campanhas/${conversa.campaignId}`}>
                {nomeDaConversa(conversa, meuId)}
              </Link>
            ) : (
              nomeDaConversa(conversa, meuId)
            )}
            {conversa.isMuted && (
              <BellOff aria-label="Silenciada" size={16} strokeWidth={2} className="ms-muda" />
            )}
          </h2>
          <p>
            {outro
              ? `@${outro.nick}`
              : conversa.members
                  .map((m) => (m.userId === meuId ? 'Você' : primeiroNome(m.name)))
                  .join(', ')}
          </p>
        </div>
        {naCampanha && <BotaoDoSom />}
        <button
          type="button"
          className="ms-icone"
          aria-label="Buscar nas mensagens"
          title="Buscar nas mensagens"
          aria-expanded={buscando}
          onClick={() => setBuscando((v) => !v)}
        >
          <Search aria-hidden="true" size={19} strokeWidth={1.8} />
        </button>
        <MenuDaConversa
          conversa={conversa}
          meuId={meuId}
          aoVerTour={naCampanha ? undefined : tour.abrir}
        />
      </header>
      {/* No PC, a página põe a voz numa coluna à esquerda. */}
      {celular && conversa.campaignId && !naCampanha && (
        <CartaoDaChamada
          campanha={{ id: conversa.campaignId, name: nomeDaConversa(conversa, meuId) }}
        />
      )}

      <Fixadas conversa={conversa} meuId={meuId} aoIrPara={irPara} />

      <div className="ms-miolo" data-tour="conversa-mensagens">
        {buscando && (
          <BuscaNaConversa
            conversa={conversa}
            meuId={meuId}
            aoFechar={() => setBuscando(false)}
            aoIrPara={(mensagemId) => {
              setBuscando(false)
              irPara(mensagemId)
            }}
          />
        )}
        <div
          ref={rolagem}
          className="ms-mensagens"
          tabIndex={0}
          role="log"
          aria-label="Mensagens"
          onScroll={(e) => setLonge(-e.currentTarget.scrollTop > LONGE_DO_FIM_PX)}
        >
          <div className="ms-fluxo">
            <div ref={topo} />
            {isFetchingNextPage && <p className="ms-nota">Carregando…</p>}
            {lista.isError && !lista.data && (
              <p className="ms-nota">
                Não deu para carregar as mensagens.{' '}
                <button type="button" className="ms-texto" onClick={() => void lista.refetch()}>
                  Tentar de novo
                </button>
              </p>
            )}
            {lista.isSuccess && mensagens.length === 0 && envios.length === 0 && (
              <p className="ms-nota">Nenhuma mensagem ainda. Diga oi!</p>
            )}
            {mensagens.map((m, i) => {
              const antes = mensagens[i - 1]
              const dia = tituloDoDia(m.createdAt)
              const diaNovo = !antes || tituloDoDia(antes.createdAt) !== dia
              const junta =
                !diaNovo &&
                antes.type === 'text' &&
                antes.author.userId === m.author.userId &&
                Date.parse(m.createdAt) - Date.parse(antes.createdAt) < JUNTAS_MS
              return (
                <div key={m.id} className="ms-item" data-mensagem={m.id}>
                  {diaNovo && <p className="ms-dia">{dia}</p>}
                  {m.type === 'text' ? (
                    <BolhaDaMensagem
                      conversa={conversa}
                      mensagem={m}
                      meuId={meuId}
                      junta={junta}
                      cor={m.author.userId === meuId ? undefined : cores[m.author.userId]}
                      leitura={
                        m === minhaUltima && !m.isDeleted ? leituraDe(conversa, m, meuId) : null
                      }
                      destacada={m.id === destacada}
                      nova={!lidaAoAbrir || Date.parse(m.createdAt) > Date.parse(lidaAoAbrir)}
                      aoResponder={setRespondendo}
                      aoIrPara={irPara}
                    />
                  ) : (
                    <p className="ms-aconteceu">{textoDoAcontecimento(m, meuId)}</p>
                  )}
                </div>
              )
            })}
            {envios.map((e) => (
              <BolhaDoEnvio
                key={e.chave}
                envio={e}
                aoTentar={() => tentarDeNovo(e)}
                aoDesistir={() => desistir(e)}
              />
            ))}
          </div>
        </div>
        {longe && (
          <button
            type="button"
            className="ms-ao-fim"
            aria-label="Ir para as mensagens mais novas"
            onClick={irAoFim}
          >
            <ArrowDown aria-hidden="true" size={20} strokeWidth={1.8} />
          </button>
        )}
      </div>

      <p className="ms-digitando" aria-live="polite">
        {escrevendo.length > 0 &&
          `${escrevendo.join(', ')} ${escrevendo.length === 1 ? 'está' : 'estão'} digitando…`}
      </p>
      {conversa.canSend ? (
        <Escrever
          conversa={conversa}
          meuId={meuId}
          resposta={respondendo}
          aoTirarResposta={() => setRespondendo(null)}
          aoEnviar={enviar}
        />
      ) : (
        <p className="ms-fechada">
          Vocês não são mais amigos. O histórico continua aqui, mas para conversar é preciso refazer
          a amizade na <Link to="/taberna">Taberna</Link>.
        </p>
      )}
    </>
  )
}
