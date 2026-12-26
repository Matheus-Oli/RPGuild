import { ArrowRight, CalendarPlus } from 'lucide-react'
import { Link } from 'react-router'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha, ProximaSessao } from '@/lib/api/campanhas'
import { useDocumento, type ConteudoDoDocumento } from '@/lib/api/documentos'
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

/** Acima disso, o diário aparece cortado (no fim de uma palavra) com "Continuar lendo". */
const TAMANHO_DO_TRECHO = 600

type No = NonNullable<ConteudoDoDocumento['content']>[number]

/** O texto de um nó do TipTap (as quebras de linha viram `\n`). */
const textoDoNo = (no: No): string =>
  no.type === 'text'
    ? (no.text ?? '')
    : no.type === 'hardBreak'
      ? '\n'
      : (no.content ?? []).map(textoDoNo).join('')

/** O texto do documento, um bloco (parágrafo, título, item de lista) por linha. */
function textoDoDocumento(conteudo: ConteudoDoDocumento): string {
  const linhas: string[] = []
  const percorrer = (nos: No[]) => {
    for (const no of nos) {
      if (no.content?.some((f) => f.type !== 'text' && f.type !== 'hardBreak'))
        percorrer(no.content)
      else linhas.push(textoDoNo(no).trim())
    }
  }
  percorrer(conteudo.content ?? [])
  return linhas.filter(Boolean).join('\n')
}

/** O começo do texto, cortado no fim de uma palavra, ou null se ele cabe inteiro. */
function trecho(texto: string): string | null {
  if (texto.length <= TAMANHO_DO_TRECHO) return null
  const corte = texto.slice(0, TAMANHO_DO_TRECHO)
  const espaco = corte.search(/\s\S*$/)
  return `${(espaco > TAMANHO_DO_TRECHO / 2 ? corte.slice(0, espaco) : corte).trimEnd()}…`
}

/** O texto do diário da campanha (ou o começo dele, com o link para o resto). */
function TextoDoDiario({ campanhaId, diarioId }: { campanhaId: string; diarioId: string }) {
  const documento = useDocumento(diarioId)
  const link = `/campanhas/${campanhaId}/documentos/${diarioId}`
  if (documento.isPending) return <p className="m-0 text-muted-foreground">Carregando o diário…</p>
  const texto = documento.data ? textoDoDocumento(documento.data.content) : ''
  const cortado = trecho(texto)
  // Sem conseguir ler o texto, fica o link para o diário.
  if (documento.isError)
    return (
      <Link to={link} className="mt-auto self-start font-semibold text-azul-escuro no-underline">
        Abrir o diário da campanha
      </Link>
    )
  if (!texto) return <p className="m-0 text-muted-foreground">O diário ainda está em branco.</p>
  return (
    <>
      <p className="m-0 leading-[27px] break-words whitespace-pre-line">{cortado ?? texto}</p>
      {cortado && (
        <Link
          to={link}
          className="mt-auto inline-flex items-center gap-1.5 self-start font-semibold text-azul-escuro no-underline"
        >
          Continuar lendo
          <ArrowRight aria-hidden="true" size={16} strokeWidth={1.8} />
        </Link>
      )}
    </>
  )
}

function CartaoDaProxima({ proxima }: { proxima: ProximaSessao }) {
  const dias = Math.max(0, diasAte(proxima.start))
  const resumo = resumoDasRespostas(proxima)
  return (
    <div className="cartao camp-link relative flex flex-auto flex-col gap-3.5 border-vinho p-6 max-lg:p-5">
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
        <Link
          to={`/agenda?sessao=${encodeURIComponent(proxima.id)}`}
          className="link-do-cartao font-bold break-words"
        >
          {proxima.title}
        </Link>
        <br />
        <span className="text-muted-foreground tabular-nums">
          {horarioDaSessao(proxima.start, proxima.end)}
        </span>
      </span>
      <span className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[rgb(var(--tinta-rgb)/0.12)] pt-3">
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
    </div>
  )
}

interface SecaoVisaoGeralProps {
  detalhe: DetalheDaCampanha
  meuId: string | undefined
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
  /** Abre os Dados, nas Configurações (o EDITAR do mestre). */
  onEditar: () => void
  /** Abre o modal de marcar sessão (o mestre, quando não há próxima). */
  onMarcarSessao: () => void
}

export function SecaoVisaoGeral({
  detalhe,
  meuId,
  aberta,
  onAlternar,
  onEditar,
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
          <Button type="button" size="linha" onClick={onEditar}>
            EDITAR
          </Button>
        )
      }
    >
      <div className="grid grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)] items-stretch gap-6 max-lg:grid-cols-1 max-lg:gap-4">
        <div className="flex flex-col gap-6 max-lg:gap-4">
          {/* Sozinho na coluna, o cartão da descrição ocupa a altura toda, como o da direita. */}
          <div
            className={cn(
              'cartao flex flex-col gap-[18px] p-7 max-lg:p-5',
              !lastSession && !journal && 'flex-auto',
            )}
          >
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
              {journal && <TextoDoDiario campanhaId={detalhe.id} diarioId={journal.id} />}
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-6 max-lg:gap-4">
          {nextSession ? (
            <CartaoDaProxima proxima={nextSession} />
          ) : (
            <div className="cartao flex flex-auto flex-col gap-2.5 border-dashed border-[rgb(var(--tinta-rgb)/0.35)] p-6 max-lg:p-5">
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
              const nick = a.author.userId && a.author.nick
              return (
                <li key={a.id} className="ativ">
                  <LinkDaPessoa
                    foto
                    nick={nick}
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
                  </LinkDaPessoa>
                  <span className="min-w-0 flex-auto leading-[22px] break-words">
                    <LinkDaPessoa nick={nick} className="font-bold">
                      {eu ? 'Você' : a.author.name}
                    </LinkDaPessoa>{' '}
                    {fraseDaAtividade(a)}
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
