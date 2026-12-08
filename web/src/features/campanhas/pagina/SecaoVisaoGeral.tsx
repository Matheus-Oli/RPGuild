import { ArrowRight, CalendarPlus } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha, ProximaSessao } from '@/lib/api/campanhas'
import { diaDoMes, diasAte, horarioDaSessao, quandoFoi } from '@/lib/datas'
import { iniciais } from '@/lib/pessoas'
import { cn } from '@/lib/utils'
import { FilaDeAvatares } from '../comum'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'
import {
  COR_DA_RESPOSTA,
  fraseDaAtividade,
  horasDeMesa,
  RESPOSTA_CURTA,
  resumoDasRespostas,
} from './textos'

function CartaoDaProxima({ proxima }: { proxima: ProximaSessao }) {
  const dias = Math.max(0, diasAte(proxima.start))
  const resumo = resumoDasRespostas(proxima)
  return (
    <Link
      to={`/agenda?sessao=${encodeURIComponent(proxima.id)}`}
      className="cartao camp-link flex flex-auto flex-col gap-3.5 border-vinho p-6 max-lg:p-5"
    >
      <span className="rotulo-cartao">PRÓXIMA SESSÃO</span>
      <span className="flex items-baseline gap-2.5">
        {dias === 0 ? (
          <b className="text-[44px] leading-[46px] text-vinho">Hoje</b>
        ) : (
          <>
            <b className="text-[44px] leading-[46px] text-vinho tabular-nums">{dias}</b>
            <span className="text-xl font-semibold">{dias === 1 ? 'dia' : 'dias'}</span>
          </>
        )}
      </span>
      <span className="leading-[22px]">
        <b className="break-words">{proxima.title}</b>
        <br />
        <span className="text-muted-foreground tabular-nums">
          {horarioDaSessao(proxima.start, proxima.end)}
        </span>
      </span>
      <span className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[rgb(18_18_18/0.12)] pt-3">
        {proxima.invitees.length > 0 ? (
          <>
            <FilaDeAvatares
              itens={proxima.invitees.map((c) => ({
                pessoa: c,
                detalhe: RESPOSTA_CURTA[c.status].toLowerCase(),
                anel: COR_DA_RESPOSTA[c.status],
              }))}
            />
            <span className="text-sm text-muted-foreground tabular-nums">{resumo}</span>
          </>
        ) : (
          <span className="text-sm text-muted-foreground">Ninguém convidado ainda.</span>
        )}
      </span>
    </Link>
  )
}

interface SecaoVisaoGeralProps {
  detalhe: DetalheDaCampanha
  meuId: string | undefined
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
  irPara: (id: IdDaSecao) => void
  /** Abre o modal de marcar sessão (o mestre, quando não há próxima). */
  onMarcarSessao: () => void
}

export function SecaoVisaoGeral({
  detalhe,
  meuId,
  aberta,
  onAlternar,
  irPara,
  onMarcarSessao,
}: SecaoVisaoGeralProps) {
  const mestre = detalhe.role === 'gm'
  const { lastSession, nextSession, journal, stats, recentActivity } = detalhe

  return (
    <Secao
      id="visao"
      titulo="Visão geral"
      aberta={aberta}
      onAlternar={onAlternar}
      acoes={
        mestre && (
          <Button type="button" size="linha" onClick={() => irPara('configuracoes')}>
            EDITAR
          </Button>
        )
      }
    >
      <div className="grid grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)] items-stretch gap-6 max-lg:grid-cols-1 max-lg:gap-4">
        <div className="flex flex-col gap-6 max-lg:gap-4">
          <div className="cartao flex flex-col gap-[18px] p-7 max-lg:p-5">
            {detalhe.description ? (
              <p className="m-0 text-[19px] leading-[30px] break-words whitespace-pre-line max-lg:text-[17px] max-lg:leading-[27px]">
                {detalhe.description}
              </p>
            ) : (
              <p className="m-0 text-muted-foreground">
                {mestre
                  ? 'A campanha ainda não tem descrição. Escreva uma em EDITAR.'
                  : 'A campanha ainda não tem descrição.'}
              </p>
            )}
          </div>
          {/* Sem sessão jogada, o cartão aparece só com o link do diário. */}
          {(lastSession || journal) && (
            <div className="cartao flex flex-auto flex-col gap-3 p-7 max-lg:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <span className="rotulo-cartao">
                  {lastSession ? 'ONDE PARAMOS' : 'DIÁRIO DA CAMPANHA'}
                </span>
                <span className="text-[15px] text-muted-foreground tabular-nums">
                  {lastSession
                    ? `${lastSession.title} · ${diaDoMes(lastSession.start)}`
                    : journal?.title}
                </span>
              </div>
              {lastSession?.summary && (
                <p className="m-0 leading-[27px] break-words whitespace-pre-line">
                  {lastSession.summary}
                </p>
              )}
              {journal && (
                <Link
                  to={`/campanhas/${detalhe.id}/documentos/${journal.id}`}
                  className="mt-auto inline-flex items-center gap-1.5 self-start font-semibold text-azul-escuro no-underline"
                >
                  Ler o diário da campanha
                  <ArrowRight aria-hidden="true" size={16} strokeWidth={1.8} />
                </Link>
              )}
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-6 max-lg:gap-4">
          {nextSession ? (
            <CartaoDaProxima proxima={nextSession} />
          ) : (
            <div className="cartao flex flex-auto flex-col gap-2.5 border-dashed border-[rgb(18_18_18/0.35)] p-6 max-lg:p-5">
              <span className="rotulo-cartao">PRÓXIMA SESSÃO</span>
              <b className="text-xl leading-[26px]">Nada marcado ainda</b>
              {lastSession && (
                <span className="text-[15px] leading-[21px] text-muted-foreground">
                  A última foi a {lastSession.title}, em {diaDoMes(lastSession.start)}.
                </span>
              )}
              {mestre && (
                <Button
                  type="button"
                  size="linha"
                  className="self-start"
                  aria-haspopup="dialog"
                  onClick={onMarcarSessao}
                >
                  <CalendarPlus aria-hidden="true" size={15} strokeWidth={1.8} /> MARCAR SESSÃO
                </Button>
              )}
            </div>
          )}
          <div className="grid grid-cols-3 gap-3">
            <div className="stat">
              <b className="tabular-nums">{stats.sessionsPlayed}</b>
              <span>{stats.sessionsPlayed === 1 ? 'sessão jogada' : 'sessões jogadas'}</span>
            </div>
            <div className="stat">
              <b className="tabular-nums">{horasDeMesa(stats.hoursPlayed)}</b>
              <span>de mesa</span>
            </div>
            <div className="stat">
              <b className="tabular-nums">{stats.documents}</b>
              <span>{stats.documents === 1 ? 'documento' : 'documentos'}</span>
            </div>
          </div>
        </aside>
      </div>

      <div className="cartao mt-2 flex flex-col gap-1.5 p-6 max-lg:p-5">
        <span className="rotulo-cartao">ATIVIDADE RECENTE</span>
        <span className="text-[13px] text-muted-foreground">
          Só o que foi marcado como público aparece aqui.
        </span>
        {recentActivity.length > 0 ? (
          <ul className="ativ-faixa">
            {recentActivity.map((a) => {
              const eu = !!meuId && a.author.userId === meuId
              return (
                <li key={a.id} className="ativ">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex size-8 flex-none items-center justify-center overflow-hidden rounded-full text-xs font-bold',
                      eu ? 'bg-tinta text-papiro' : 'bg-papiro-escuro text-tinta',
                    )}
                  >
                    {a.author.avatarUrl ? (
                      <img src={a.author.avatarUrl} alt="" className="size-full object-cover" />
                    ) : (
                      iniciais(a.author.name)
                    )}
                  </span>
                  <span className="min-w-0 flex-auto leading-[22px] break-words">
                    <b>{eu ? 'Você' : a.author.name}</b> {fraseDaAtividade(a)}
                    <br />
                    <span className="text-sm text-muted-foreground">{quandoFoi(a.createdAt)}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="m-0 mt-1.5 text-muted-foreground">Nada por aqui ainda.</p>
        )}
      </div>
    </Secao>
  )
}
