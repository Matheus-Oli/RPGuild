import { useId } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import {
  escondidaDaMesa,
  etiquetaDaVisibilidade,
  semValores,
  useFeedDaBandeja,
  type PedidoDeTeste,
  type Rolagem,
} from '@/lib/api/rolagens'
import { REGRA, temRegra } from '@/features/fichas/sistemas/coc/regrasDaMesa'
import { useOpcoesDeRegras } from '@/lib/api/campanhas'
import { quandoFoi } from '@/lib/datas'
import { cn } from '@/lib/utils'
import { BotaoAplicarNoClock } from './AplicarNoClock'
import { BotaoRevelar } from './BotaoRevelar'
import { fonteDaRolagem, fontesDoPedido } from './clockFu'
import { Faces } from './Faces'
import { useMinimizada } from './estado'
import { TituloMinimizavel } from './TituloMinimizavel'
import { comNivel, NOME_CURTO_DO_NIVEL, resultadoDoOposto } from './niveis'
import { ehPedidoFu, empatouNoOposto, resultadoDoPedidoFu, textoDaResposta } from './pedidoFu'
import { resultadoDaRolagem } from './resultado'
import { formulaDaRolagem, naturalDaRolagem, quantosDados, testeDaRolagem } from './regras'

function LinhaDaRolagem({ rolagem, clocksDe }: { rolagem: Rolagem; clocksDe?: string }) {
  const etiqueta = etiquetaDaVisibilidade(rolagem)
  // A rolagem escondida, para quem não pode ver, vem sem valores: nada de número inventado.
  const sem = semValores(rolagem)
  const natural = sem ? null : naturalDaRolagem(rolagem)
  const resultado = sem ? null : resultadoDaRolagem(rolagem)
  return (
    <li className={cn('bj-h', escondidaDaMesa(rolagem) && 'oculta')}>
      <LinkDaPessoa foto nick={rolagem.author.nick}>
        <Avatar nome={rolagem.author.name} url={rolagem.author.avatarUrl} className="bj-h-av" />
      </LinkDaPessoa>
      <div>
        <div>
          <LinkDaPessoa nick={rolagem.author.nick} className="font-bold">
            {rolagem.author.name}
          </LinkDaPessoa>{' '}
          · {testeDaRolagem(rolagem)}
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
        {resultado && (
          <small className={cn('bj-h-nivel', resultado.classe)}>{resultado.texto}</small>
        )}
        {!sem && rolagem.check?.pushNote && (
          <small className="bj-h-nota">“{rolagem.check.pushNote}”</small>
        )}
        {clocksDe && !sem && (
          <BotaoAplicarNoClock
            campanhaId={clocksDe}
            fontes={[fonteDaRolagem(rolagem)].filter((f) => f !== null)}
            className="bj-h-clock"
          />
        )}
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

/**
 * Pedido encerrado: só uma linha de texto ("Pedido · Percepção — Rowan 18 · Selene 7"). No Call of
 * Cthulhu, com o nível de cada um ("Rowan 18 Difícil") e, no oposto, quem venceu.
 */
function LinhaDoPedido({
  pedido,
  lutaSemVencedor,
  aoRepetir,
  clocksDe,
}: {
  pedido: PedidoDeTeste
  lutaSemVencedor: boolean
  aoRepetir?: (pedido: PedidoDeTeste) => void
  clocksDe?: string
}) {
  const fu = ehPedidoFu(pedido)
  const resultados = pedido.targets
    .map((t) => {
      const valor = t.roll ? (t.roll.total ?? '?') : '—'
      const c = t.roll?.check
      if (fu && t.roll)
        return `${t.name} ${textoDaResposta(pedido, t.userId, t.roll, t.success) ?? '?'}`
      return comNivel(c)
        ? `${t.name} ${valor} ${NOME_CURTO_DO_NIVEL[c.level]}`
        : `${t.name} ${valor}`
    })
    .join(' · ')
  const oposto = fu ? resultadoDoPedidoFu(pedido) : resultadoDoOposto(pedido, { lutaSemVencedor })
  return (
    <li className="bj-h bj-h-pedido">
      <div>
        <div>
          <b>Pedido</b> · {pedido.check.label}
          {pedido.check.second && ` + ${pedido.check.second.label}`}
          {pedido.check.opposed && ` × ${pedido.check.opposed.label}`} — {resultados}
          {oposto && ` · ${oposto}`}
        </div>
        {aoRepetir && empatouNoOposto(pedido) && (
          <button type="button" className="bj-link" onClick={() => aoRepetir(pedido)}>
            Pedir de novo
          </button>
        )}
        {clocksDe && fu && (
          <BotaoAplicarNoClock
            campanhaId={clocksDe}
            fontes={fontesDoPedido(pedido)}
            className="bj-h-clock"
          />
        )}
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
export function FeedDaBandeja({
  campanhaId,
  aoRepetir,
  clocks,
}: {
  campanhaId: string
  /** Só o mestre: pede de novo um Opposed do Fabula Ultima que empatou. */
  aoRepetir?: (pedido: PedidoDeTeste) => void
  /** Fabula Ultima, só o mestre: o "Aplicar num Clock" nos Checks. */
  clocks?: boolean
}) {
  const clocksDe = clocks ? campanhaId : undefined
  const feed = useFeedDaBandeja(campanhaId, true)
  const lutaSemVencedor = temRegra(useOpcoesDeRegras(campanhaId), REGRA.lutaSemVencedor)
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
            <LinhaDaRolagem key={item.roll.id} rolagem={item.roll} clocksDe={clocksDe} />
          ) : (
            <LinhaDoPedido
              key={`p-${item.rollRequest.id}`}
              pedido={item.rollRequest}
              lutaSemVencedor={lutaSemVencedor}
              aoRepetir={aoRepetir}
              clocksDe={clocksDe}
            />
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
