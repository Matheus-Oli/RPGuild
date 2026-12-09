import { useId } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import {
  escondidaDaMesa,
  etiquetaDaVisibilidade,
  semValores,
  useFeedDaBandeja,
  type PedidoDeTeste,
  type Rolagem,
} from '@/lib/api/rolagens'
import { quandoFoi } from '@/lib/datas'
import { cn } from '@/lib/utils'
import { BotaoRevelar } from './BotaoRevelar'
import { Faces } from './Faces'
import { useMinimizada } from './estado'
import { TituloMinimizavel } from './TituloMinimizavel'
import { formulaDaRolagem, naturalDaRolagem, quantosDados, testeDaRolagem } from './regras'

function LinhaDaRolagem({ rolagem }: { rolagem: Rolagem }) {
  const etiqueta = etiquetaDaVisibilidade(rolagem)
  // A rolagem escondida, para quem não pode ver, vem sem valores: nada de número inventado.
  const sem = semValores(rolagem)
  const natural = sem ? null : naturalDaRolagem(rolagem)
  return (
    <li className={cn('bj-h', escondidaDaMesa(rolagem) && 'oculta')}>
      <Avatar nome={rolagem.author.name} url={rolagem.author.avatarUrl} className="bj-h-av" />
      <div>
        <div>
          <b>{rolagem.author.name}</b> · {testeDaRolagem(rolagem)}
          {etiqueta && (
            <span className="bj-tag" title={etiqueta.dica}>
              {etiqueta.texto}
            </span>
          )}
          <BotaoRevelar rolagem={rolagem} />
        </div>
        <small>
          <span className="num">{formulaDaRolagem(rolagem)}</span>
          {' · '}
          {sem ? (
            <span className="bj-borra" aria-label="Valores ocultos">
              {Array.from({ length: quantosDados(rolagem) }, () => '?').join(', ')}
            </span>
          ) : (
            <Faces rolagem={rolagem} className="bj-h-faces" />
          )}
          {' · '}
          <time dateTime={rolagem.createdAt}>{quandoFoi(rolagem.createdAt)}</time>
        </small>
      </div>
      <span
        className={cn(
          'bj-h-tot num',
          sem && 'bj-borra',
          natural === 20 && 'vinte',
          natural === 1 && 'um',
        )}
        aria-label={sem ? 'Total oculto' : undefined}
      >
        {sem ? '?' : (rolagem.total ?? '—')}
      </span>
    </li>
  )
}

/** Pedido encerrado: só uma linha de texto ("Pedido · Percepção — Rowan 18 · Selene 7"). */
function LinhaDoPedido({ pedido }: { pedido: PedidoDeTeste }) {
  const resultados = pedido.targets
    .map((t) => `${t.name} ${t.roll ? (t.roll.total ?? '?') : '—'}`)
    .join(' · ')
  return (
    <li className="bj-h bj-h-pedido">
      <div>
        <div>
          <b>Pedido</b> · {pedido.check.label} — {resultados}
        </div>
        {pedido.closedAt && (
          <small>
            <time dateTime={pedido.closedAt}>{quandoFoi(pedido.closedAt)}</time>
          </small>
        )}
      </div>
    </li>
  )
}

/** "Últimas rolagens da mesa": o histórico curto da bandeja, sem animação. */
export function FeedDaBandeja({ campanhaId }: { campanhaId: string }) {
  const feed = useFeedDaBandeja(campanhaId, true)
  const itens = feed.data ?? []
  const listaId = useId()
  const minimizado = useMinimizada('historico')
  return (
    <div className="bj-hist">
      <TituloMinimizavel parte="historico" controla={listaId}>
        Últimas rolagens da mesa
      </TituloMinimizavel>
      <ul id={listaId} aria-label="Últimas rolagens da mesa" hidden={minimizado}>
        {itens.map((item) =>
          item.type === 'roll' ? (
            <LinhaDaRolagem key={item.roll.id} rolagem={item.roll} />
          ) : (
            <LinhaDoPedido key={`p-${item.rollRequest.id}`} pedido={item.rollRequest} />
          ),
        )}
        {feed.isPending && <li className="bj-h-vazio">Carregando…</li>}
        {feed.isError && (
          <li className="bj-h-vazio">
            Não foi possível carregar as rolagens.{' '}
            <button type="button" className="bj-link" onClick={() => void feed.refetch()}>
              Tentar de novo
            </button>
          </li>
        )}
        {feed.isSuccess && !itens.length && (
          <li className="bj-h-vazio">Nenhuma rolagem nos últimos 7 dias.</li>
        )}
      </ul>
    </div>
  )
}
