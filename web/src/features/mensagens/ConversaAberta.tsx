import { useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowLeft, MessageCircle, Settings } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { coresDe } from '@/features/voz/cores'
import { CartaoDaChamada } from '@/features/voz/CartaoDaChamada'
import {
  lerConversa,
  linkDaConversa,
  useConversa,
  useEnviar,
  useMensagens,
  type Conversa,
  type Mensagem,
} from '@/lib/api/conversas'
import { isApiError } from '@/lib/api/problem'
import { linkDoPerfil } from '@/lib/api/usuarios'
import { tituloDoDia } from '@/lib/datas'
import { useEventoDoSininho } from '@/lib/tempo-real/sininho'
import { AdministrarGrupo } from './AdministrarGrupo'
import { BolhaDaMensagem, BolhaDoEnvio } from './Bolhas'
import { BotaoDoSom } from './BotaoDoSom'
import { Escrever } from './Escrever'
import { AvatarDaConversa } from './ListaDeConversas'
import { mostrarConversa } from '@/lib/somDasMensagens'
import { nomeDaConversa, outroDe, primeiroNome, textoDoAcontecimento } from './textos'

/** Mensagens seguidas da mesma pessoa dentro desse tempo ficam juntas, sem repetir o nome. */
const JUNTAS_MS = 5 * 60 * 1000
/** Quanto dura o "digitando" sem um aviso novo (o outro lado avisa a cada 2,5 s). */
const DIGITANDO_MS = 4000
/** A partir de quanto rolado para cima aparece o botão de voltar ao fim. */
const LONGE_DO_FIM_PX = 240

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
    const naoExiste = isApiError(erro) && erro.status < 500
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

function Mensagens({
  conversa,
  meuId,
  naCampanha,
}: {
  conversa: Conversa
  meuId: string
  naCampanha: boolean
}) {
  const { id } = conversa
  const cores = conversa.type === 'direct' ? {} : coresDe(conversa.members)
  const lista = useMensagens(id)
  const { envios, enviar, tentarDeNovo, desistir } = useEnviar(id)
  const digitando = useDigitando(id)
  const rolagem = useRef<HTMLDivElement>(null)
  const topo = useRef<HTMLDivElement>(null)
  const [longe, setLonge] = useState(false)

  const novasPrimeiro = lista.data?.pages.flatMap((p) => p.items) ?? []
  const mensagens = [...novasPrimeiro].reverse()
  const minhaUltima = novasPrimeiro.find((m) => m.type === 'text' && m.author.userId === meuId)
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
      <header className="ms-cab">
        {!naCampanha && (
          <>
            <Link to="/mensagens" className="ms-icone ms-voltar" aria-label="Voltar às conversas">
              <ArrowLeft aria-hidden="true" size={20} strokeWidth={1.8} />
            </Link>
            <AvatarDaConversa conversa={conversa} meuId={meuId} />
          </>
        )}
        <div className="ms-cab-txt">
          <h2>
            {outro ? (
              <Link to={linkDoPerfil(outro.nick)}>{outro.name}</Link>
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
        {conversa.type === 'group' && (
          <Link
            to={`${linkDaConversa(id)}/grupo`}
            className="ms-icone"
            aria-label="Ver o grupo"
            title="Ver o grupo"
          >
            <Settings aria-hidden="true" size={20} strokeWidth={1.7} />
          </Link>
        )}
      </header>
      {conversa.campaignId && !naCampanha && (
        <CartaoDaChamada
          campanha={{ id: conversa.campaignId, name: nomeDaConversa(conversa, meuId) }}
        />
      )}

      <div className="ms-miolo">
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
                <div key={m.id} className="ms-item">
                  {diaNovo && <p className="ms-dia">{dia}</p>}
                  {m.type === 'text' ? (
                    <BolhaDaMensagem
                      conversaId={id}
                      mensagem={m}
                      minha={m.author.userId === meuId}
                      comAutor={conversa.type !== 'direct'}
                      junta={junta}
                      cor={m.author.userId === meuId ? undefined : cores[m.author.userId]}
                      leitura={
                        m === minhaUltima && !m.isDeleted ? leituraDe(conversa, m, meuId) : null
                      }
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
        <Escrever conversaId={id} aoEnviar={enviar} />
      ) : (
        <p className="ms-fechada">
          Vocês não são mais amigos. O histórico continua aqui, mas para conversar é preciso refazer
          a amizade na <Link to="/taberna">Taberna</Link>.
        </p>
      )}
    </>
  )
}
