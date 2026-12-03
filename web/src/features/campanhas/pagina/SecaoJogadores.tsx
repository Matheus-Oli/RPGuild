import { ChevronRight, UserPlus } from 'lucide-react'
import { useState, type PointerEvent } from 'react'
import { Link } from 'react-router'
import { FecharModal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha, Membro, Pessoa } from '@/lib/api/campanhas'
import { useFichas, type FichaDaLista } from '@/lib/api/fichas'
import { mesEAno } from '@/lib/datas'
import { iniciais } from '@/lib/pessoas'
import { cn } from '@/lib/utils'
import { ModalConvidar } from './ModalConvidar'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'
import { COR_DA_RESPOSTA, RESPOSTA_CURTA, RESPOSTA_LONGA, respostaDe } from './textos'

/** Classe, nível e PV vêm do Conteúdo D&D: por enquanto, "—". */
const SEM_DADO = '—'

/** Leva o brilho do card para onde o cursor está. */
function moverLuz(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`)
  el.style.setProperty('--my', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`)
}

function AvatarDoJogador({ membro, cor }: { membro: Membro; cor: string | null }) {
  return (
    <span className="jg-av" aria-hidden="true">
      {membro.avatarUrl ? <img src={membro.avatarUrl} alt="" /> : iniciais(membro.name)}
      {cor && <span className="jg-st" style={{ background: cor }} />}
    </span>
  )
}

const classeENivel = `${SEM_DADO} · nível ${SEM_DADO}`

/** A ficha mais recente da pessoa (a lista já vem com as atualizadas por último primeiro). */
const linkDaFicha = (fichas: FichaDaLista[] | undefined, campanhaId: string, userId: string) => {
  const ficha = fichas?.find((f) => f.owner.userId === userId)
  return ficha ? `/campanhas/${campanhaId}/fichas/${ficha.id}` : null
}

/** Painel do jogador selecionado (só o mestre): presença, última rolagem e desde quando joga. */
function PainelDoJogador({
  membro,
  detalhe,
  aberto,
  onFechar,
  onRemover,
  ficha,
}: {
  membro: Membro | null
  detalhe: DetalheDaCampanha
  /** Link da ficha do jogador, se ele tiver uma. */
  ficha: string | null
  aberto: boolean
  onFechar: () => void
  onRemover: (jogador: Pessoa) => void
}) {
  const resposta = membro ? respostaDe(detalhe.nextSession, membro.userId) : null
  const cor = resposta ? COR_DA_RESPOSTA[resposta] : null
  const presenca = membro?.attendance
  const rolagem = membro?.lastRoll

  return (
    <div
      id="jg-detalhe"
      className={cn('jg-painel', aberto && 'aberta')}
      aria-hidden={!aberto}
      inert={!aberto}
    >
      <div>
        <div className="jg-painel-in">
          {membro && (
            <div className="relative mt-1 grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)] gap-8 rounded-[18px] border border-azul-escuro bg-papiro p-6 max-lg:grid-cols-1 max-lg:gap-[18px] max-lg:px-[18px] max-lg:py-5">
              <FecharModal
                onClick={onFechar}
                rotulo="Fechar detalhes"
                className="top-3.5 right-3.5 bg-[rgb(200_184_155/0.45)]"
              />
              <div className="flex items-start gap-4">
                <span
                  aria-hidden="true"
                  className="flex size-[72px] flex-none items-center justify-center overflow-hidden rounded-full border-[3px] border-papiro bg-papiro-escuro text-[22px] font-bold shadow-[0_0_0_2px_var(--azul-escuro)]"
                >
                  {membro.avatarUrl ? (
                    <img src={membro.avatarUrl} alt="" className="size-full object-cover" />
                  ) : (
                    iniciais(membro.name)
                  )}
                </span>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <h3 className="m-0 pr-9 font-cinzel text-2xl leading-[30px] font-bold break-words max-lg:text-[21px] max-lg:leading-[26px]">
                    {membro.name}
                  </h3>
                  <span className="text-muted-foreground">{classeENivel}</span>
                  <span className="text-[15px] leading-5 text-muted-foreground">
                    Jogado por <b className="text-tinta">@{membro.nick}</b> · na mesa desde{' '}
                    {mesEAno(membro.joinedAt)}
                  </span>
                  {resposta && cor && (
                    <span
                      className="mt-1 inline-flex h-7 items-center gap-2 self-start rounded-full border px-3 text-sm font-semibold"
                      style={{ borderColor: cor, color: cor }}
                    >
                      <span className="size-2 rounded-full" style={{ background: cor }} />
                      {RESPOSTA_LONGA[resposta]}
                    </span>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-2.5">
                    {ficha && (
                      <Button asChild size="linha">
                        <Link to={ficha}>ABRIR FICHA</Link>
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="linha"
                      variant="perigo"
                      aria-haspopup="dialog"
                      onClick={() => onRemover(membro)}
                    >
                      REMOVER
                    </Button>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-[18px]">
                <div className="flex flex-col gap-2">
                  <span className="rotulo-cartao">PONTOS DE VIDA</span>
                  <span className="text-[30px] leading-[34px] font-bold tabular-nums">
                    {SEM_DADO}
                  </span>
                  <span className="jg-barra h-2.5" />
                </div>
                <div className="flex flex-col gap-2">
                  <span className="rotulo-cartao">PRESENÇA</span>
                  <span className="text-[15px] text-muted-foreground tabular-nums">
                    {presenca && presenca.total > 0
                      ? `${presenca.attended} de ${presenca.total} sessões`
                      : 'Nenhuma sessão jogada ainda'}
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="rotulo-cartao">ÚLTIMA ROLAGEM</span>
                {rolagem ? (
                  <span className="flex items-baseline justify-between gap-2.5">
                    <span className="min-w-0 break-words">{rolagem.description}</span>
                    <b
                      className={cn(
                        'text-[28px] leading-8 tabular-nums',
                        rolagem.total >= 20 && 'text-azul-escuro',
                        rolagem.total <= 7 && 'text-vinho',
                      )}
                    >
                      {rolagem.total}
                    </b>
                  </span>
                ) : (
                  <span className="text-muted-foreground">Nenhuma rolagem nos últimos 7 dias</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

interface SecaoJogadoresProps {
  detalhe: DetalheDaCampanha
  membros: Membro[] | undefined
  erroNosMembros: boolean
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
  /** Abre o fluxo de remoção do jogador. */
  onRemover: (jogador: Pessoa) => void
  meuId: string | undefined
}

export function SecaoJogadores({
  detalhe,
  membros,
  erroNosMembros,
  aberta,
  onAlternar,
  onRemover,
  meuId,
}: SecaoJogadoresProps) {
  const mestre = detalhe.role === 'gm'
  const fichas = useFichas(detalhe.id)
  const minhaFicha = meuId ? linkDaFicha(fichas.data, detalhe.id, meuId) : null
  const [selecionado, setSelecionado] = useState<string | null>(null)
  const [convidarAberto, setConvidarAberto] = useState(false)

  const jogadores = (membros ?? []).filter((m) => m.role === 'player')
  const sel = jogadores.find((j) => j.userId === selecionado) ?? null
  // O painel fica com o último jogador enquanto fecha, para não sumir no meio da animação.
  const [ultimo, setUltimo] = useState<Membro | null>(null)
  if (sel && sel !== ultimo) setUltimo(sel)
  const painel = sel ?? ultimo

  return (
    <Secao
      id="jogadores"
      titulo="Jogadores"
      aberta={aberta}
      onAlternar={onAlternar}
      info={membros ? `${jogadores.length} na mesa` : undefined}
      acoes={
        mestre && (
          <Button
            type="button"
            size="linha"
            aria-haspopup="dialog"
            onClick={() => setConvidarAberto(true)}
          >
            <UserPlus aria-hidden="true" size={15} strokeWidth={1.8} /> CONVIDAR
          </Button>
        )
      }
    >
      {erroNosMembros && !membros && (
        <p className="m-0 text-muted-foreground">
          Não foi possível carregar os jogadores. Tente de novo.
        </p>
      )}
      {membros && jogadores.length === 0 && (
        <p className="m-0 text-muted-foreground">
          {mestre
            ? 'Ninguém na mesa ainda. Convide amigos da Taberna para jogar.'
            : 'Ninguém na mesa ainda.'}
        </p>
      )}
      {jogadores.length > 0 && (
        <div className="jg-faixa">
          {jogadores.map((j) => {
            const resposta = respostaDe(detalhe.nextSession, j.userId)
            const cor = resposta ? COR_DA_RESPOSTA[resposta] : null
            if (!mestre) {
              return (
                <div key={j.userId} className="jg jg-leve">
                  <span className="jg-topo">
                    <AvatarDoJogador membro={j} cor={cor} />
                    <span className="jg-txt">
                      <b>{j.name}</b>
                      <i>@{j.nick}</i>
                    </span>
                  </span>
                  {j.userId === meuId && minhaFicha && (
                    <Button asChild size="linha" className="self-start">
                      <Link to={minhaFicha}>ABRIR FICHA</Link>
                    </Button>
                  )}
                </div>
              )
            }
            const escolhido = selecionado === j.userId
            return (
              <button
                key={j.userId}
                type="button"
                className={cn('jg', escolhido && 'sel')}
                onClick={() => setSelecionado(escolhido ? null : j.userId)}
                onPointerMove={moverLuz}
                aria-expanded={escolhido}
                aria-controls="jg-detalhe"
              >
                <span className="jg-topo">
                  <AvatarDoJogador membro={j} cor={cor} />
                  <span className="jg-txt">
                    <b>{j.name}</b>
                    <i>{classeENivel}</i>
                  </span>
                  <span className="jg-seta">
                    <ChevronRight aria-hidden="true" size={18} strokeWidth={1.8} />
                  </span>
                </span>
                <span className="jg-pv">
                  <span className="jg-pv-rot">
                    <span>Pontos de vida</span>
                    <span className="tabular-nums">{SEM_DADO}</span>
                  </span>
                  <span className="jg-barra" />
                </span>
                <span className="jg-rodape">
                  <span className="min-w-0 truncate">@{j.nick}</span>
                  {resposta && cor && (
                    <span className="font-semibold" style={{ color: cor }}>
                      {RESPOSTA_CURTA[resposta]}
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      )}
      {mestre && (
        <PainelDoJogador
          membro={painel}
          detalhe={detalhe}
          aberto={!!sel}
          onFechar={() => setSelecionado(null)}
          onRemover={onRemover}
          ficha={painel ? linkDaFicha(fichas.data, detalhe.id, painel.userId) : null}
        />
      )}
      {mestre && (
        <ModalConvidar
          campanhaId={detalhe.id}
          membros={membros ?? []}
          aberto={convidarAberto}
          onFechar={() => setConvidarAberto(false)}
        />
      )}
    </Secao>
  )
}
