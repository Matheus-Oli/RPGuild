import { BellOff, Plus, Search } from 'lucide-react'
import { Popover, Tooltip } from 'radix-ui'
import { useRef, useState, type ReactElement } from 'react'
import { Link } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import { linkDaConversa, naoLidasDe, type Conversa } from '@/lib/api/conversas'
import type { Amigo } from '@/lib/api/taberna'
import { cn } from '@/lib/utils'
import { AvatarDaConversa } from './AvatarDaConversa'
import { BotaoDosAvisos } from './AvisosNoAparelho'
import { BotaoDoSom } from './BotaoDoSom'
import { Flutuante } from './Flutuante'
import { BuscaDeConversas } from './ListaDeConversas'
import { nomeDaConversa } from './textos'
import { useAbrirAmigo, useListaDeConversas } from './useListaDeConversas'

/** No PC, as conversas são só avatares: o nome aparece com o mouse em cima ou pelo teclado. */
export function BarraDeConversas({ ativa, meuId }: { ativa: string | undefined; meuId: string }) {
  const { conversas, semConversa, erro, tentarDeNovo } = useListaDeConversas(meuId)
  const [buscando, setBuscando] = useState(false)
  const escolheu = useRef(false)

  return (
    <Tooltip.Provider delayDuration={80} skipDelayDuration={300}>
      <aside className="ms-barra" aria-label="Conversas" data-tour="mensagens-lista">
        <h1 className="sr-only">Mensagens</h1>
        <Popover.Root open={buscando} onOpenChange={setBuscando}>
          <ComNome nome="Buscar conversa ou amigo">
            <Popover.Trigger
              type="button"
              className="ms-barra-botao"
              aria-label="Buscar conversa ou amigo"
            >
              <Search aria-hidden="true" size={20} strokeWidth={1.8} />
            </Popover.Trigger>
          </ComNome>
          <Flutuante
            side="right"
            align="start"
            className="ms ms-busca-flutua"
            aria-label="Buscar conversa ou amigo"
            onCloseAutoFocus={(e) => {
              // De volta à lupa, o foco abriria o nome dela por cima da conversa escolhida.
              if (escolheu.current) e.preventDefault()
              escolheu.current = false
            }}
          >
            <BuscaDeConversas
              ativa={ativa}
              meuId={meuId}
              aoAbrir={() => {
                escolheu.current = true
                setBuscando(false)
              }}
            />
          </Flutuante>
        </Popover.Root>
        <ComNome nome="Novo grupo">
          <Link
            to="/mensagens/novo-grupo"
            className="ms-barra-botao"
            aria-label="Novo grupo"
            aria-current={ativa === 'novo-grupo' ? 'page' : undefined}
          >
            <Plus aria-hidden="true" size={22} strokeWidth={1.8} />
          </Link>
        </ComNome>

        <div className="ms-barra-rola">
          {erro && (
            <button type="button" className="ms-texto" onClick={tentarDeNovo}>
              Tentar de novo
            </button>
          )}
          <ul>
            {conversas.map((c) => (
              <ItemDaConversa key={c.id} conversa={c} meuId={meuId} ativa={c.id === ativa} />
            ))}
          </ul>
          {semConversa.length > 0 && (
            <ul aria-label="Amigos sem conversa">
              {semConversa.map((a) => (
                <ItemDoAmigo key={a.userId} amigo={a} />
              ))}
            </ul>
          )}
        </div>

        <div className="ms-barra-pe">
          <BotaoDoSom />
          <BotaoDosAvisos meuId={meuId} />
        </div>
      </aside>
    </Tooltip.Provider>
  )
}

function ComNome({ nome, children }: { nome: string; children: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={8}
          collisionPadding={8}
          className="ms-nome-flutua"
        >
          {nome}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

function ItemDaConversa({
  conversa,
  meuId,
  ativa,
}: {
  conversa: Conversa
  meuId: string
  ativa: boolean
}) {
  const nome = nomeDaConversa(conversa, meuId)
  const naoLidas = naoLidasDe(conversa)
  const situacao = [
    conversa.isMentioned && 'mencionaram você',
    naoLidas > 0 && (conversa.unread === 0 ? 'nova' : `${naoLidas} não lidas`),
    conversa.isMuted && 'silenciada',
  ].filter(Boolean)

  return (
    <li>
      <ComNome nome={nome}>
        <Link
          to={linkDaConversa(conversa.id)}
          className="ms-barra-item"
          aria-current={ativa ? 'page' : undefined}
          aria-label={[nome, ...situacao].join(', ')}
        >
          <AvatarDaConversa conversa={conversa} meuId={meuId} />
          {naoLidas > 0 ? (
            <span
              className={cn(
                'ms-conta',
                conversa.isMuted && !conversa.isMentioned && 'ms-conta-muda',
              )}
            >
              {conversa.isMentioned
                ? '@'
                : conversa.unread === 0
                  ? '!'
                  : naoLidas > 99
                    ? '99+'
                    : naoLidas}
            </span>
          ) : (
            conversa.isMuted && (
              <span className="ms-barra-muda">
                <BellOff aria-hidden="true" size={12} strokeWidth={2.2} />
              </span>
            )
          )}
        </Link>
      </ComNome>
    </li>
  )
}

function ItemDoAmigo({ amigo }: { amigo: Amigo }) {
  const { abrindo, abrir } = useAbrirAmigo(amigo.userId)
  const nome = amigo.alias || amigo.name || amigo.nick
  return (
    <li>
      <ComNome nome={nome}>
        <button
          type="button"
          className="ms-barra-item"
          aria-label={nome}
          disabled={abrindo}
          onClick={abrir}
        >
          <Avatar nome={nome} url={amigo.avatarUrl} />
        </button>
      </ComNome>
    </li>
  )
}
