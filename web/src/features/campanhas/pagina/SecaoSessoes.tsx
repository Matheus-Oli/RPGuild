import { CalendarDays, CalendarPlus, ChevronRight, Clock, Pencil, XCircle } from 'lucide-react'
import { useState, type PointerEvent } from 'react'
import { Link } from 'react-router'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha, RespostaDaSessao } from '@/lib/api/campanhas'
import { useSessoesDaCampanha, type ConvidadoDaSessao, type Sessao } from '@/lib/api/sessoes'
import {
  cartaoDeData,
  diasAte,
  faixaDeHoras,
  haQuantosDias,
  horarioCompletoDaSessao,
} from '@/lib/datas'
import { iniciais } from '@/lib/pessoas'
import { ModalCancelarSessao } from '@/features/sessoes/ModalCancelarSessao'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'
import { COR_DA_RESPOSTA, RESPOSTA_CURTA, resumoDasRespostas } from './textos'

/** Leva o brilho do cartão para onde o cursor está. */
function moverLuz(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`)
  el.style.setProperty('--my', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`)
}

/** "PRÓXIMA · EM 4 DIAS". */
function rotuloDaProxima(inicio: string): string {
  const dias = diasAte(inicio)
  if (dias <= 0) return 'PRÓXIMA · HOJE'
  return dias === 1 ? 'PRÓXIMA · AMANHÃ' : `PRÓXIMA · EM ${dias} DIAS`
}

const agendaDaSessao = (id: string) => `/agenda?sessao=${encodeURIComponent(id)}`

function CartaoDeData({ inicio, compacto = false }: { inicio: string; compacto?: boolean }) {
  const { semana, dia, mes } = cartaoDeData(inicio)
  if (compacto) {
    return (
      <span className="w-14 flex-none rounded-xl border border-[rgb(var(--tinta-rgb)/0.2)] py-1 text-center tabular-nums">
        <span className="block text-xs font-semibold tracking-[0.16em] text-muted-foreground">
          {semana}
        </span>
        <span className="block text-[22px] leading-[26px] font-bold">{dia}</span>
        <span className="block text-xs font-semibold tracking-[0.16em] text-muted-foreground">
          {mes}
        </span>
      </span>
    )
  }
  return (
    <div className="ps-data w-[104px] flex-none rounded-2xl bg-vinho pt-3 pb-3.5 text-center text-papiro tabular-nums shadow-[0_10px_22px_rgb(var(--vinho-rgb)/0.25)]">
      <span className="block text-[13px] font-bold tracking-[0.2em]">{semana}</span>
      <span className="block text-5xl leading-[52px] font-bold">{dia}</span>
      <span className="block text-[13px] font-bold tracking-[0.2em]">{mes}</span>
    </div>
  )
}

function Resposta({ status }: { status: RespostaDaSessao }) {
  const cor = COR_DA_RESPOSTA[status]
  return (
    <span
      className="inline-flex h-[26px] flex-none items-center gap-1.5 rounded-full border px-2.5 text-[13px] font-semibold"
      style={{
        borderColor: cor,
        color: status === 'pending' ? 'var(--muted-foreground)' : cor,
      }}
    >
      <span className="size-[7px] rounded-full" style={{ background: cor }} />
      {RESPOSTA_CURTA[status]}
    </span>
  )
}

function QuemVai({ convidado }: { convidado: ConvidadoDaSessao }) {
  return (
    <li className="rsvp">
      <LinkDaPessoa
        foto
        nick={convidado.nick}
        className="cf-av"
        style={{ boxShadow: `0 0 0 2px ${COR_DA_RESPOSTA[convidado.status]}` }}
      >
        {convidado.avatarUrl ? (
          <img src={convidado.avatarUrl} alt="" className="size-full object-cover" />
        ) : (
          iniciais(convidado.name)
        )}
      </LinkDaPessoa>
      <span className="min-w-0 flex-auto leading-5 break-words">
        <LinkDaPessoa nick={convidado.nick} className="font-bold">
          {convidado.name}
        </LinkDaPessoa>
        {convidado.reason && (
          <>
            <br />
            <span className="text-sm text-muted-foreground">“{convidado.reason}”</span>
          </>
        )}
      </span>
      <Resposta status={convidado.status} />
    </li>
  )
}

interface CartaoDaProximaProps {
  sessao: Sessao
  mestre: boolean
  onEditar: (sessao: Sessao) => void
  onCancelar: (sessao: Sessao) => void
}

function CartaoDaProxima({ sessao, mestre, onEditar, onCancelar }: CartaoDaProximaProps) {
  return (
    <div
      className="ps grid grid-cols-[auto_minmax(0,1fr)_minmax(280px,0.9fr)] items-start gap-7 rounded-[18px] border border-vinho bg-papiro p-6 max-xl:grid-cols-[auto_minmax(0,1fr)] max-lg:gap-5 max-lg:p-5 max-sm:grid-cols-1"
      onPointerMove={moverLuz}
    >
      <CartaoDeData inicio={sessao.start} />
      <div className="flex min-w-0 flex-col gap-2.5">
        <span className="inline-flex items-center gap-2 text-[13px] font-bold tracking-[0.16em] text-vinho">
          <span className="size-2 rounded-full bg-vinho" />
          {rotuloDaProxima(sessao.start)}
        </span>
        <h3 className="m-0 font-cinzel text-[28px] leading-[34px] font-bold break-words max-lg:text-[23px] max-lg:leading-[29px]">
          {sessao.title}
        </h3>
        <span className="flex items-center gap-2 text-muted-foreground tabular-nums">
          <Clock aria-hidden="true" size={17} strokeWidth={1.7} className="flex-none" />
          {horarioCompletoDaSessao(sessao.start, sessao.end)}
        </span>
        {sessao.description && (
          <p className="m-0 mt-1 rounded-xl bg-[rgb(var(--papiro-escuro-rgb)/0.35)] px-3.5 py-3 leading-6 break-words whitespace-pre-line">
            <span className="rotulo-cartao">RECADO DO MESTRE</span>
            <br />
            {sessao.description}
          </p>
        )}
        <div className="mt-1.5 flex flex-wrap gap-2.5">
          <Button asChild size="linha">
            <Link to={agendaDaSessao(sessao.id)}>VER NA AGENDA</Link>
          </Button>
          {mestre && (
            <>
              <Button type="button" size="linha" onClick={() => onEditar(sessao)}>
                <Pencil aria-hidden="true" size={14} strokeWidth={1.8} /> EDITAR SESSÃO
              </Button>
              <Button
                type="button"
                size="linha"
                variant="perigo"
                onClick={() => onCancelar(sessao)}
              >
                <XCircle aria-hidden="true" size={14} strokeWidth={1.8} /> CANCELAR SESSÃO
              </Button>
            </>
          )}
        </div>
      </div>
      {/* No PC, a coluna não cresce a linha (contain: size): fica da altura da parte da esquerda e a
          lista rola por dentro, sem barra. Empilhada (telas menores), a lista para em 360px. */}
      <div className="flex min-w-0 flex-col gap-2 border-l border-[rgb(var(--tinta-rgb)/0.12)] pl-6 max-xl:col-span-full max-xl:border-t max-xl:border-l-0 max-xl:pt-4 max-xl:pl-0 max-sm:col-auto xl:self-stretch xl:[contain:size]">
        <div className="flex items-baseline justify-between gap-2.5">
          <span className="rotulo-cartao">QUEM VAI</span>
          {sessao.invitees.length > 0 && (
            <span className="text-sm text-muted-foreground tabular-nums">
              {resumoDasRespostas(sessao)}
            </span>
          )}
        </div>
        {sessao.invitees.length > 0 ? (
          <ul className="sem-barra m-0 -mx-2.5 min-h-0 list-none overflow-y-auto overscroll-contain p-0 max-xl:max-h-[360px] xl:flex-auto">
            {sessao.invitees.map((c) => (
              <QuemVai key={c.userId} convidado={c} />
            ))}
          </ul>
        ) : (
          <span className="text-[15px] text-muted-foreground">Ninguém convidado ainda.</span>
        )}
      </div>
    </div>
  )
}

function LinhaDaSessao({ sessao }: { sessao: Sessao }) {
  const { responseCounts: c } = sessao
  const ninguemRespondeu = c.going + c.maybe + c.notGoing === 0
  const nota =
    sessao.invitees.length === 0
      ? 'ninguém convidado'
      : ninguemRespondeu
        ? 'aguardando respostas'
        : resumoDasRespostas(sessao)
  return (
    <Link to={agendaDaSessao(sessao.id)} className="ps-linha">
      <CartaoDeData inicio={sessao.start} compacto />
      <span className="min-w-0 flex-auto leading-[22px]">
        <b className="break-words">{sessao.title}</b>
        <br />
        <span className="text-[15px] text-muted-foreground tabular-nums">
          {faixaDeHoras(sessao.start, sessao.end)}
        </span>
      </span>
      <span className="flex-none text-sm text-muted-foreground tabular-nums max-sm:hidden">
        {nota}
      </span>
      <span className="seta">
        <ChevronRight aria-hidden="true" size={18} strokeWidth={1.8} />
      </span>
    </Link>
  )
}

interface SecaoSessoesProps {
  detalhe: DetalheDaCampanha
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
  onMarcar: () => void
  onEditar: (sessao: Sessao) => void
}

/** Próximas sessões: a primeira em destaque (com quem vai) e as seguintes compactas. */
export function SecaoSessoes({
  detalhe,
  aberta,
  onAlternar,
  onMarcar,
  onEditar,
}: SecaoSessoesProps) {
  const mestre = detalhe.role === 'gm'
  const sessoes = useSessoesDaCampanha(detalhe.id)
  const [cancelando, setCancelando] = useState<Sessao | null>(null)
  const [cancelarAberto, setCancelarAberto] = useState(false)

  const [proxima, ...seguintes] = sessoes.data ?? []
  const ultima = detalhe.lastSession

  return (
    <Secao
      id="sessoes"
      titulo="Próximas sessões"
      aberta={aberta}
      onAlternar={onAlternar}
      acoes={
        mestre &&
        proxima && (
          <Button type="button" size="linha" aria-haspopup="dialog" onClick={onMarcar}>
            <CalendarPlus aria-hidden="true" size={15} strokeWidth={1.8} /> MARCAR SESSÃO
          </Button>
        )
      }
    >
      {sessoes.isError && !sessoes.data && (
        <p className="m-0 text-muted-foreground">
          Não foi possível carregar as sessões. Tente de novo.
        </p>
      )}
      {sessoes.data && !proxima && (
        <div className="cartao flex flex-col items-center gap-3.5 border-dashed border-[rgb(var(--tinta-rgb)/0.35)] px-6 py-10 text-center max-lg:px-[18px] max-lg:py-8">
          <span
            aria-hidden="true"
            className="flex size-[72px] items-center justify-center rounded-2xl border border-[rgb(var(--tinta-rgb)/0.35)] text-muted-foreground"
          >
            <CalendarDays size={32} strokeWidth={1.4} />
          </span>
          <h3 className="m-0 font-cinzel text-[22px] leading-7 font-bold">
            Nenhuma sessão marcada
          </h3>
          <p className="m-0 max-w-[480px] text-muted-foreground">
            {ultima && (
              <>
                A última foi a <b className="text-tinta">{ultima.title}</b>,{' '}
                {haQuantosDias(ultima.start)}.{' '}
              </>
            )}
            {mestre
              ? 'Marque a próxima e os jogadores recebem o convite na agenda e no sininho.'
              : 'Assim que o mestre marcar a próxima, ela aparece aqui e você recebe um aviso.'}
          </p>
          {mestre && (
            <div className="mt-1 flex flex-wrap justify-center gap-2.5">
              <Button type="button" aria-haspopup="dialog" onClick={onMarcar}>
                <CalendarPlus aria-hidden="true" size={16} strokeWidth={1.8} /> MARCAR SESSÃO
              </Button>
              <Button asChild>
                <Link to="/agenda">ABRIR AGENDA</Link>
              </Button>
            </div>
          )}
        </div>
      )}
      {proxima && (
        <CartaoDaProxima
          sessao={proxima}
          mestre={mestre}
          onEditar={onEditar}
          onCancelar={(s) => {
            setCancelando(s)
            setCancelarAberto(true)
          }}
        />
      )}
      {seguintes.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <span className="rotulo-cartao">DEPOIS DISSO</span>
          {seguintes.map((s) => (
            <LinhaDaSessao key={s.id} sessao={s} />
          ))}
        </div>
      )}
      {mestre && (
        <ModalCancelarSessao
          sessao={cancelando}
          aberto={cancelarAberto}
          onFechar={() => setCancelarAberto(false)}
        />
      )}
    </Secao>
  )
}
