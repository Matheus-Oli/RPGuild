import { BellOff, Search, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import { Entrada } from '@/components/comum/Campos'
import { semAcento } from '@/features/campanhas/regras'
import { linkDaConversa, naoLidasDe, type Conversa } from '@/lib/api/conversas'
import type { Amigo } from '@/lib/api/taberna'
import { cn } from '@/lib/utils'
import { AvatarDaConversa } from './AvatarDaConversa'
import { BotaoDosAvisos, ConviteDosAvisos } from './AvisosNoAparelho'
import { BotaoDoSom } from './BotaoDoSom'
import { nomeDaConversa, quandoCurto, resumoDaConversa } from './textos'
import { useAbrirAmigo, useListaDeConversas } from './useListaDeConversas'

/** As conversas (a mais recente primeiro) e, embaixo, os amigos com quem ainda não se falou. */
export function ListaDeConversas({ ativa, meuId }: { ativa: string | undefined; meuId: string }) {
  return (
    <aside className="ms-lista" aria-label="Conversas">
      <header className="ms-lista-cab">
        <h1>Mensagens</h1>
        <BotaoDoSom />
        <BotaoDosAvisos meuId={meuId} />
        <Link to="/mensagens/novo-grupo" className="ms-botao">
          <UsersRound aria-hidden="true" size={17} strokeWidth={1.8} /> Novo grupo
        </Link>
      </header>
      <ConviteDosAvisos meuId={meuId} />
      <BuscaDeConversas ativa={ativa} meuId={meuId} />
    </aside>
  )
}

/** O campo de busca e as conversas e amigos com nome. No PC abre pela lupa da `BarraDeConversas`. */
export function BuscaDeConversas({
  ativa,
  meuId,
  aoAbrir,
}: {
  ativa: string | undefined
  meuId: string
  aoAbrir?: () => void
}) {
  const [busca, setBusca] = useState('')
  const { conversas, semConversa, carregou, erro, tentarDeNovo } = useListaDeConversas(meuId)

  const procurado = semAcento(busca.trim())
  const combina = (...textos: string[]) => textos.some((t) => semAcento(t).includes(procurado))
  const achadas = conversas.filter((c) =>
    combina(nomeDaConversa(c, meuId), ...c.members.flatMap((m) => [m.name, m.nick])),
  )
  const amigos = semConversa.filter((a) => combina(a.name, a.nick, a.alias ?? ''))

  return (
    <>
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
        {erro && (
          <p className="ms-nota">
            Não deu para carregar as conversas.{' '}
            <button type="button" className="ms-texto" onClick={tentarDeNovo}>
              Tentar de novo
            </button>
          </p>
        )}
        {achadas.length > 0 && (
          <ul>
            {achadas.map((c) => (
              <LinhaDaConversa
                key={c.id}
                conversa={c}
                meuId={meuId}
                ativa={c.id === ativa}
                aoAbrir={aoAbrir}
              />
            ))}
          </ul>
        )}
        {amigos.length > 0 && (
          <>
            <h2>Amigos</h2>
            <ul>
              {amigos.map((a) => (
                <LinhaDoAmigo key={a.userId} amigo={a} aoAbrir={aoAbrir} />
              ))}
            </ul>
          </>
        )}
        {carregou && achadas.length === 0 && amigos.length === 0 && (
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
    </>
  )
}

function LinhaDaConversa({
  conversa,
  meuId,
  ativa,
  aoAbrir,
}: {
  conversa: Conversa
  meuId: string
  ativa: boolean
  aoAbrir?: () => void
}) {
  const naoLidas = naoLidasDe(conversa)
  return (
    <li>
      <Link
        to={linkDaConversa(conversa.id)}
        aria-current={ativa ? 'page' : undefined}
        onClick={aoAbrir}
        className={cn(
          'ms-linha',
          naoLidas > 0 && (!conversa.isMuted || conversa.isMentioned) && 'ms-nova',
        )}
      >
        <AvatarDaConversa conversa={conversa} meuId={meuId} />
        <span className="ms-linha-txt">
          <span className="ms-linha-nome">{nomeDaConversa(conversa, meuId)}</span>
          <span className="ms-linha-resumo">{resumoDaConversa(conversa, meuId)}</span>
        </span>
        <span className="ms-linha-lado">
          <span>
            {conversa.isMuted && <BellOff aria-label="Silenciada" size={14} strokeWidth={2} />}
            {quandoCurto(conversa.activityAt)}
          </span>
          {naoLidas > 0 && (
            <span>
              {conversa.isMentioned && (
                <span className="ms-conta" title="Mencionaram você">
                  @<span className="sr-only"> mencionaram você</span>
                </span>
              )}
              <span className={cn('ms-conta', conversa.isMuted && 'ms-conta-muda')}>
                {conversa.unread === 0 ? 'novo' : naoLidas > 99 ? '99+' : naoLidas}
                <span className="sr-only"> não lidas</span>
              </span>
            </span>
          )}
        </span>
      </Link>
    </li>
  )
}

function LinhaDoAmigo({ amigo, aoAbrir }: { amigo: Amigo; aoAbrir?: () => void }) {
  const { abrindo, abrir } = useAbrirAmigo(amigo.userId, aoAbrir)

  return (
    <li>
      <button type="button" className="ms-linha" disabled={abrindo} onClick={abrir}>
        <Avatar nome={amigo.alias || amigo.name || amigo.nick} url={amigo.avatarUrl} />
        <span className="ms-linha-txt">
          <span className="ms-linha-nome">{amigo.alias ?? amigo.name}</span>
          <span className="ms-linha-resumo">@{amigo.nick}</span>
        </span>
      </button>
    </li>
  )
}
