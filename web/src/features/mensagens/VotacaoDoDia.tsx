import { useQueryClient } from '@tanstack/react-query'
import { CalendarCheck, CalendarDays, Check, HelpCircle, X } from 'lucide-react'
import { useState } from 'react'
import { ModalSessao } from '@/features/sessoes/ModalSessao'
import { dataEHoraLocais } from '@/features/sessoes/regras'
import { useCampanha, useMembros } from '@/lib/api/campanhas'
import {
  encerrarVotacao,
  trocarMensagem,
  votar,
  type Conversa,
  type Mensagem,
  type RespostaDaVotacao,
  type VotacaoDoDia as Votacao,
} from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { avisar } from '@/lib/avisos'
import { cartaoDeData, hora } from '@/lib/datas'
import { cn } from '@/lib/utils'
import { primeiroNome } from './textos'

const RESPOSTAS = [
  { valor: 'yes', rotulo: 'Posso', plural: 'Podem', icone: Check },
  { valor: 'maybe', rotulo: 'Talvez', plural: 'Talvez', icone: HelpCircle },
  { valor: 'no', rotulo: 'Não posso', plural: 'Não podem', icone: X },
] as const

const quantos = (o: Votacao['options'][number], r: RespostaDaVotacao) =>
  o.votes.filter((v) => v.answer === r).length

/** As datas com mais "posso" (o "talvez" desempata), entre as que ainda não passaram. */
function melhoresDe(votacao: Votacao, agora = Date.now()): number[] {
  const pontos = votacao.options.map((o) =>
    Date.parse(o.startsAt) > agora ? quantos(o, 'yes') * 1000 + quantos(o, 'maybe') : 0,
  )
  const maior = Math.max(...pontos)
  return maior === 0 ? [] : pontos.flatMap((p, i) => (p === maior ? [i] : []))
}

interface VotacaoDoDiaProps {
  conversa: Conversa
  mensagem: Mensagem & { poll: Votacao }
  meuId: string
}

/** Cada um marca se pode em cada data; o melhor dia fica em destaque e o mestre marca a sessão. */
export function VotacaoDoDia({ conversa, mensagem, meuId }: VotacaoDoDiaProps) {
  const queryClient = useQueryClient()
  const { poll } = mensagem
  const campanhaId = conversa.campaignId ?? ''
  const campanha = useCampanha(campanhaId)
  const souMestre = campanha.data?.gm.userId === meuId
  const membros = useMembros(campanhaId, souMestre)
  /** A data que o mestre está marcando; o modal continua montado para a saída dele aparecer. */
  const [marcando, setMarcando] = useState<{ data: string; aberto: boolean } | null>(null)

  const aberta = !poll.closedAt && conversa.canSend
  const melhores = melhoresDe(poll)
  const responderam = new Set(poll.options.flatMap((o) => o.votes.map((v) => v.userId)))
  const faltam = conversa.members.filter((m) => !responderam.has(m.userId))

  const gravar = async (acao: () => Promise<Mensagem>) => {
    try {
      trocarMensagem(queryClient, conversa.id, await acao())
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
    }
  }

  return (
    <div className="ms-votacao">
      <p className="ms-votacao-titulo">
        <CalendarDays aria-hidden="true" size={19} strokeWidth={1.8} />
        <b>Melhor dia da sessão</b>
        {poll.closedAt && <span>Encerrada</span>}
      </p>
      <ul>
        {poll.options.map((o, i) => {
          const data = cartaoDeData(o.startsAt)
          const minha = o.votes.find((v) => v.userId === meuId)?.answer
          const melhor = melhores.includes(i)
          return (
            <li key={o.startsAt} className={cn(melhor && 'ms-melhor')}>
              <span className="ms-votacao-data">
                <small>{data.semana}</small>
                <b className="num">{data.dia}</b>
                <small>{data.mes}</small>
              </span>
              <div className="ms-votacao-txt">
                <span>
                  <b className="num">{hora(new Date(o.startsAt))}</b>
                  {melhor && <em>{melhores.length > 1 ? 'Empatado' : 'Melhor dia'}</em>}
                </span>
                {o.votes.length === 0 && <small>Ninguém respondeu ainda</small>}
                {RESPOSTAS.map((r) => {
                  const nomes = o.votes
                    .filter((v) => v.answer === r.valor)
                    .map((v) => (v.userId === meuId ? 'você' : primeiroNome(v.name)))
                  return (
                    nomes.length > 0 && (
                      <small key={r.valor}>
                        {r.plural}: {nomes.join(', ')}
                      </small>
                    )
                  )
                })}
              </div>
              {aberta && (
                <div
                  className="ms-votacao-votos"
                  role="group"
                  aria-label={`Você pode ${data.dia} de ${data.mes}?`}
                >
                  {RESPOSTAS.map(({ valor, rotulo, icone: Icone }) => (
                    <button
                      key={valor}
                      type="button"
                      aria-label={rotulo}
                      title={rotulo}
                      aria-pressed={minha === valor}
                      className={`ms-voto-${valor}`}
                      onClick={() =>
                        void gravar(() =>
                          votar(conversa.id, mensagem.id, i, minha === valor ? null : valor),
                        )
                      }
                    >
                      <Icone aria-hidden="true" size={18} strokeWidth={2.4} />
                    </button>
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <p className="ms-votacao-faltam">
        {faltam.length === 0
          ? 'Todos responderam.'
          : faltam.length === conversa.members.length
            ? 'Marque em cada data se você pode.'
            : `Falta responder: ${faltam
                .map((m) => (m.userId === meuId ? 'você' : primeiroNome(m.name)))
                .join(', ')}.`}
      </p>
      {conversa.canSend && (souMestre || mensagem.author.userId === meuId) && (
        <div className="ms-votacao-acoes">
          {souMestre && !poll.closedAt && melhores.length > 0 && (
            <button
              type="button"
              className="ms-votacao-marcar"
              onClick={() =>
                setMarcando({ data: poll.options[melhores[0]].startsAt, aberto: true })
              }
            >
              <CalendarCheck aria-hidden="true" size={18} strokeWidth={1.8} /> Marcar a sessão
            </button>
          )}
          <button
            type="button"
            className="ms-texto"
            onClick={() =>
              void gravar(() => encerrarVotacao(conversa.id, mensagem.id, !poll.closedAt))
            }
          >
            {poll.closedAt ? 'Reabrir' : 'Encerrar votação'}
          </button>
        </div>
      )}
      {marcando && membros.data && (
        <ModalSessao
          aberto={marcando.aberto}
          onFechar={() => setMarcando({ ...marcando, aberto: false })}
          campanhaId={campanhaId}
          dataInicial={dataEHoraLocais(marcando.data).date}
          horaInicial={dataEHoraLocais(marcando.data).time}
          convidadosIniciais={membros.data.filter((m) => m.role === 'player').map((m) => m.userId)}
          onSalva={() => {
            if (!poll.closedAt) void gravar(() => encerrarVotacao(conversa.id, mensagem.id, true))
          }}
        />
      )}
    </div>
  )
}
