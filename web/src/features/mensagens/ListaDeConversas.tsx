import { useQueryClient } from '@tanstack/react-query'
import { Search, UsersRound, Volume2, VolumeX } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import { Entrada } from '@/components/comum/Campos'
import {
  abrirConversaCom,
  linkDaConversa,
  naoLidasDe,
  useConversas,
  type Conversa,
} from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { useAmigos, type Amigo } from '@/lib/api/taberna'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { useSomDasMensagens } from '@/lib/somDasMensagens'
import { BotaoDosAvisos, ConviteDosAvisos } from './AvisosNoAparelho'
import { nomeDaConversa, outroDe, quandoCurto, resumoDaConversa } from './textos'

const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** O avatar da pessoa ou, no grupo, o símbolo dele. */
export function AvatarDaConversa({ conversa, meuId }: { conversa: Conversa; meuId: string }) {
  if (conversa.type === 'group') {
    return (
      <span className="ms-av-grupo" aria-hidden="true">
        <UsersRound size={20} strokeWidth={1.6} />
      </span>
    )
  }
  const outro = outroDe(conversa, meuId)
  return <Avatar nome={outro?.name ?? '?'} url={outro?.avatarUrl ?? null} />
}

/** As conversas (a mais recente primeiro) e, embaixo, os amigos com quem ainda não se falou. */
export function ListaDeConversas({ ativa, meuId }: { ativa: string | undefined; meuId: string }) {
  const conversas = useConversas()
  const amigos = useAmigos()
  const som = useSomDasMensagens()
  const [busca, setBusca] = useState('')

  const procurado = semAcento(busca.trim())
  const combina = (...textos: string[]) => textos.some((t) => semAcento(t).includes(procurado))

  const todas = conversas.data ?? []
  const comConversa = new Set(
    todas.filter((c) => c.type === 'direct').map((c) => outroDe(c, meuId)?.userId),
  )
  const achadas = todas.filter((c) =>
    combina(nomeDaConversa(c, meuId), ...c.members.flatMap((m) => [m.name, m.nick])),
  )
  const semConversa = (amigos.data ?? []).filter(
    (a) => !comConversa.has(a.userId) && combina(a.name, a.nick),
  )
  const carregou = conversas.isSuccess && amigos.isSuccess
  const nada = carregou && achadas.length === 0 && semConversa.length === 0

  return (
    <aside className="ms-lista" aria-label="Conversas">
      <header className="ms-lista-cab">
        <h1>Mensagens</h1>
        <button
          type="button"
          className="ms-icone"
          aria-pressed={som.ligado}
          aria-label="Som de mensagem nova"
          title={som.ligado ? 'Som ligado' : 'Som desligado'}
          onClick={som.alternar}
        >
          {som.ligado ? (
            <Volume2 aria-hidden="true" size={19} strokeWidth={1.7} />
          ) : (
            <VolumeX aria-hidden="true" size={19} strokeWidth={1.7} />
          )}
        </button>
        <BotaoDosAvisos meuId={meuId} />
        <Link to="/mensagens/novo-grupo" className="ms-botao">
          <UsersRound aria-hidden="true" size={17} strokeWidth={1.8} /> Novo grupo
        </Link>
      </header>
      <ConviteDosAvisos meuId={meuId} />
      <div className="ms-busca">
        <Search aria-hidden="true" size={17} strokeWidth={1.8} />
        <Entrada
          type="search"
          aria-label="Buscar conversa ou amigo"
          placeholder="Buscar conversa ou amigo"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="ms-rola">
        {conversas.isError && !conversas.data && (
          <p className="ms-nota">
            Não deu para carregar as conversas.{' '}
            <button type="button" className="ms-texto" onClick={() => void conversas.refetch()}>
              Tentar de novo
            </button>
          </p>
        )}
        {achadas.length > 0 && (
          <ul>
            {achadas.map((c) => (
              <LinhaDaConversa key={c.id} conversa={c} meuId={meuId} ativa={c.id === ativa} />
            ))}
          </ul>
        )}
        {semConversa.length > 0 && (
          <>
            <h2>Amigos</h2>
            <ul>
              {semConversa.map((a) => (
                <LinhaDoAmigo key={a.userId} amigo={a} />
              ))}
            </ul>
          </>
        )}
        {nada && (
          <p className="ms-nota">
            {procurado ? (
              'Ninguém com esse nome.'
            ) : (
              <>
                Você ainda não tem amigos para conversar.{' '}
                <Link to="/taberna">Ir para a Taberna</Link>
              </>
            )}
          </p>
        )}
      </div>
    </aside>
  )
}

function LinhaDaConversa({
  conversa,
  meuId,
  ativa,
}: {
  conversa: Conversa
  meuId: string
  ativa: boolean
}) {
  const naoLidas = naoLidasDe(conversa)
  return (
    <li>
      <Link
        to={linkDaConversa(conversa.id)}
        aria-current={ativa ? 'page' : undefined}
        className={cn('ms-linha', naoLidas > 0 && 'ms-nova')}
      >
        <AvatarDaConversa conversa={conversa} meuId={meuId} />
        <span className="ms-linha-txt">
          <span className="ms-linha-nome">{nomeDaConversa(conversa, meuId)}</span>
          <span className="ms-linha-resumo">{resumoDaConversa(conversa, meuId)}</span>
        </span>
        <span className="ms-linha-lado">
          <span>{quandoCurto(conversa.activityAt)}</span>
          {naoLidas > 0 && (
            <span className="ms-conta">
              {conversa.unread === 0 ? 'novo' : naoLidas > 99 ? '99+' : naoLidas}
              <span className="sr-only"> não lidas</span>
            </span>
          )}
        </span>
      </Link>
    </li>
  )
}

function LinhaDoAmigo({ amigo }: { amigo: Amigo }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [abrindo, setAbrindo] = useState(false)

  const abrir = async () => {
    setAbrindo(true)
    try {
      const conversa = await abrirConversaCom(queryClient, amigo.userId)
      void navigate(linkDaConversa(conversa.id))
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
    } finally {
      setAbrindo(false)
    }
  }

  return (
    <li>
      <button type="button" className="ms-linha" disabled={abrindo} onClick={() => void abrir()}>
        <Avatar nome={amigo.name || amigo.nick} url={amigo.avatarUrl} />
        <span className="ms-linha-txt">
          <span className="ms-linha-nome">{amigo.name}</span>
          <span className="ms-linha-resumo">@{amigo.nick}</span>
        </span>
      </button>
    </li>
  )
}
