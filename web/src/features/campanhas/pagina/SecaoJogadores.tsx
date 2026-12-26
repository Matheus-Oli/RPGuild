import { useQueries } from '@tanstack/react-query'
import { ChevronRight, UserPlus } from 'lucide-react'
import { useState, type PointerEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { FecharModal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha, Membro, Pessoa } from '@/lib/api/campanhas'
import { consultaDaFicha, useFichas, type Ficha, type FichaDaLista } from '@/lib/api/fichas'
import { linkDoPerfil, useAmizadeCom } from '@/lib/api/usuarios'
import { mesEAno } from '@/lib/datas'
import { useArrastarParaRolar } from '@/lib/useArrastarParaRolar'
import { iniciais } from '@/lib/pessoas'
import { cn } from '@/lib/utils'
import { BotaoDeAmizade } from '@/features/taberna/BotaoDeAmizade'
import { MinhaFotoNaCampanha } from './MinhaFotoNaCampanha'
import { ModalConvidar } from './ModalConvidar'
import { ModalEditarJogador } from './ModalEditarJogador'
import { fichaMaisRecente, useResumoDaFicha, type ResumoDaFicha } from './resumoDaFicha'

/** Os sistemas em que o mestre edita PV, nível, XP e dinheiro do jogador pelo EDITAR. */
const SISTEMAS_EDITAVEIS = ['dnd2024', 'coc', 'fu']
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'
import { COR_DA_RESPOSTA, RESPOSTA_CURTA, RESPOSTA_LONGA, respostaDe } from './textos'

/** Sem ficha, em outro sistema ou enquanto carrega: classe, nível e PV ficam "—". */
const SEM_DADO = '—'

/** Leva o brilho do card para onde o cursor está. */
function moverLuz(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`)
  el.style.setProperty('--my', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`)
}

/** Quem aparece no card: o personagem (nome e retrato da ficha), ou a pessoa se não tem ficha. */
const rostoDe = (membro: Membro, personagem: FichaDaLista | undefined) =>
  personagem
    ? { nome: personagem.name, foto: personagem.portraitUrl }
    : { nome: membro.name, foto: membro.avatarUrl }

function AvatarDoJogador({
  nome,
  foto,
  cor,
}: {
  nome: string
  foto: string | null
  cor: string | null
}) {
  return (
    <span className="jg-av" aria-hidden="true">
      {foto ? <img src={foto} alt="" /> : iniciais(nome)}
      {cor && <span className="jg-st" style={{ background: cor }} />}
    </span>
  )
}

/** O convite de amizade de um membro da campanha (some para si mesmo e enquanto a Taberna carrega). */
function AmizadeDoMembro({ membro, meuId }: { membro: Pessoa; meuId: string | undefined }) {
  const amizade = useAmizadeCom(membro.userId, meuId)
  return <BotaoDeAmizade nick={membro.nick} amizade={amizade} />
}

/**
 * Card de um membro na visão do jogador: nome e avatar abrem o perfil; embaixo, a amizade. No meu
 * (também o do mestre, na visão dele), a foto abre a troca dela nesta campanha.
 */
function CardLeve({
  campanha,
  membro,
  cor,
  meuId,
  papel,
  children,
}: {
  campanha: DetalheDaCampanha
  membro: Membro
  cor: string | null
  meuId: string | undefined
  /** "Mestre" no card do mestre; nos jogadores, o @nick. */
  papel?: string
  children?: ReactNode
}) {
  const avatar = <AvatarDoJogador nome={membro.name} foto={membro.avatarUrl} cor={cor} />
  return (
    <div className="jg jg-leve">
      <div className="jg-topo">
        {membro.userId === meuId ? (
          <MinhaFotoNaCampanha campanha={campanha} membro={membro}>
            {avatar}
          </MinhaFotoNaCampanha>
        ) : (
          <LinkDaPessoa foto nick={membro.nick}>
            {avatar}
          </LinkDaPessoa>
        )}
        <span className="jg-txt">
          <b>
            <LinkDaPessoa nick={membro.nick}>{membro.name}</LinkDaPessoa>
          </b>
          <i>{papel ?? `@${membro.nick}`}</i>
        </span>
      </div>
      {children}
      <AmizadeDoMembro membro={membro} meuId={meuId} />
    </div>
  )
}

const classeENivel = (resumo: ResumoDaFicha | null) =>
  resumo?.linha ?? `${resumo?.classe || SEM_DADO} · nível ${resumo?.nivel ?? SEM_DADO}`

const linkDaFicha = (fichas: FichaDaLista[] | undefined, campanhaId: string, userId: string) => {
  const ficha = fichaMaisRecente(fichas, userId)
  return ficha ? `/campanhas/${campanhaId}/fichas/${ficha.id}` : null
}

/** A barra de PV, cheia na proporção atual / máximo (vazia sem resumo). */
function BarraDePV({ resumo, className }: { resumo: ResumoDaFicha | null; className?: string }) {
  return (
    <span className={cn('jg-barra', className)}>
      {resumo && <span style={{ width: `${resumo.pvPct}%`, background: resumo.pvCor }} />}
    </span>
  )
}

/** Painel do jogador selecionado (só o mestre): presença, última rolagem e desde quando joga. */
function PainelDoJogador({
  membro,
  detalhe,
  aberto,
  onFechar,
  onRemover,
  ficha,
  fichaAberta,
  personagem,
  meuId,
}: {
  meuId: string | undefined
  membro: Membro | null
  detalhe: DetalheDaCampanha
  /** Link da ficha do jogador, se ele tiver uma. */
  ficha: string | null
  /** O detalhe dessa ficha (para classe, nível e PV), se já chegou. */
  fichaAberta: Ficha | undefined
  /** A ficha mais recente do jogador: o painel mostra o personagem, não a pessoa. */
  personagem: FichaDaLista | undefined
  aberto: boolean
  onFechar: () => void
  onRemover: (jogador: Pessoa) => void
}) {
  const resposta = membro ? respostaDe(detalhe.nextSession, membro.userId) : null
  const cor = resposta ? COR_DA_RESPOSTA[resposta] : null
  const presenca = membro?.attendance
  const rolagem = membro?.lastRoll
  const resumo = useResumoDaFicha(fichaAberta, detalhe.system.slug)
  const rosto = membro ? rostoDe(membro, personagem) : null
  const [editando, setEditando] = useState(false)

  return (
    <div
      id="jg-detalhe"
      className={cn('jg-painel', aberto && 'aberta')}
      aria-hidden={!aberto}
      inert={!aberto}
    >
      {fichaAberta && (
        <ModalEditarJogador
          aberto={editando}
          onFechar={() => setEditando(false)}
          ficha={fichaAberta}
          sistema={detalhe.system.slug}
        />
      )}
      <div>
        <div className="jg-painel-in">
          {membro && (
            <div className="relative mt-1 grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)] gap-8 rounded-[18px] border border-azul-escuro bg-papiro p-6 max-lg:grid-cols-1 max-lg:gap-[18px] max-lg:px-[18px] max-lg:py-5">
              <FecharModal
                onClick={onFechar}
                rotulo="Fechar detalhes"
                className="top-3.5 right-3.5 bg-[rgb(var(--papiro-escuro-rgb)/0.45)]"
              />
              <div className="flex items-start gap-4">
                <LinkDaPessoa
                  foto
                  nick={membro.nick}
                  className="flex size-[72px] flex-none items-center justify-center overflow-hidden rounded-full border-[3px] border-papiro bg-papiro-escuro text-[22px] font-bold shadow-[0_0_0_2px_var(--azul-escuro)]"
                >
                  {rosto?.foto ? (
                    <img src={rosto.foto} alt="" className="size-full object-cover" />
                  ) : (
                    iniciais(rosto?.nome ?? membro.name)
                  )}
                </LinkDaPessoa>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <h3 className="m-0 pr-9 font-cinzel text-2xl leading-[30px] font-bold break-words max-lg:text-[21px] max-lg:leading-[26px]">
                    <LinkDaPessoa nick={membro.nick}>{rosto?.nome ?? membro.name}</LinkDaPessoa>
                  </h3>
                  <span className="text-muted-foreground">{classeENivel(resumo)}</span>
                  <span className="text-[15px] leading-5 text-muted-foreground">
                    Jogado por{' '}
                    <LinkDaPessoa nick={membro.nick} className="font-bold text-tinta">
                      @{membro.nick}
                    </LinkDaPessoa>{' '}
                    · na mesa desde {mesEAno(membro.joinedAt)}
                  </span>
                  {resposta && cor && (
                    <span
                      className="mt-1 inline-flex min-h-7 items-center gap-2 self-start rounded-full border px-3 py-0.5 text-sm leading-5 font-semibold"
                      style={{ borderColor: cor, color: cor }}
                    >
                      <span className="size-2 flex-none rounded-full" style={{ background: cor }} />
                      {RESPOSTA_LONGA[resposta]}
                    </span>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-2.5">
                    {ficha && (
                      <Button asChild size="linha">
                        <Link to={ficha}>ABRIR FICHA</Link>
                      </Button>
                    )}
                    {fichaAberta && SISTEMAS_EDITAVEIS.includes(detalhe.system.slug) && (
                      <Button
                        type="button"
                        size="linha"
                        aria-haspopup="dialog"
                        onClick={() => setEditando(true)}
                      >
                        EDITAR
                      </Button>
                    )}
                    <Button asChild size="linha">
                      <Link to={linkDoPerfil(membro.nick)}>VER PERFIL</Link>
                    </Button>
                    <Button
                      type="button"
                      size="linha"
                      variant="perigo"
                      aria-haspopup="dialog"
                      onClick={() => onRemover(membro)}
                    >
                      REMOVER
                    </Button>
                    <AmizadeDoMembro membro={membro} meuId={meuId} />
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-[18px]">
                <div className="flex flex-col gap-2">
                  <span className="rotulo-cartao">PONTOS DE VIDA</span>
                  <span className="text-[30px] leading-[34px] font-bold tabular-nums">
                    {resumo ? (
                      <>
                        {resumo.pvAtual}{' '}
                        <span className="text-lg font-medium text-muted-foreground">
                          / {resumo.pvMaximo}
                        </span>
                      </>
                    ) : (
                      SEM_DADO
                    )}
                  </span>
                  <BarraDePV resumo={resumo} className="h-2.5" />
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

/**
 * O card de um jogador na visão do mestre: abre o painel dele. O @nick abre o perfil e, sem ficha, a
 * foto e o nome também (com ficha, os dois são do personagem).
 */
function CardDoJogador({
  membro,
  detalhe,
  ficha,
  personagem,
  escolhido,
  onEscolher,
}: {
  membro: Membro
  detalhe: DetalheDaCampanha
  ficha: Ficha | undefined
  /** A ficha mais recente do jogador (da lista): nome e retrato do personagem. */
  personagem: FichaDaLista | undefined
  escolhido: boolean
  onEscolher: () => void
}) {
  const resposta = respostaDe(detalhe.nextSession, membro.userId)
  const cor = resposta ? COR_DA_RESPOSTA[resposta] : null
  const resumo = useResumoDaFicha(ficha, detalhe.system.slug)
  const rosto = rostoDe(membro, personagem)
  const avatar = <AvatarDoJogador nome={rosto.nome} foto={rosto.foto} cor={cor} />
  return (
    <div className={cn('jg', escolhido && 'sel')} onPointerMove={moverLuz}>
      <button
        type="button"
        className="jg-abre"
        aria-label={`Detalhes de ${rosto.nome}`}
        onClick={onEscolher}
        aria-expanded={escolhido}
        aria-controls="jg-detalhe"
      />
      <span className="jg-topo">
        {personagem ? (
          avatar
        ) : (
          <LinkDaPessoa foto nick={membro.nick}>
            {avatar}
          </LinkDaPessoa>
        )}
        <span className="jg-txt">
          <b>
            {personagem ? rosto.nome : <LinkDaPessoa nick={membro.nick}>{rosto.nome}</LinkDaPessoa>}
          </b>
          <i>{classeENivel(resumo)}</i>
        </span>
        <span className="jg-seta">
          <ChevronRight aria-hidden="true" size={18} strokeWidth={1.8} />
        </span>
      </span>
      <span className="jg-pv">
        <span className="jg-pv-rot">
          <span>Pontos de vida</span>
          <span className="tabular-nums">
            {resumo ? `${resumo.pvAtual} / ${resumo.pvMaximo}` : SEM_DADO}
          </span>
        </span>
        <BarraDePV resumo={resumo} />
      </span>
      <span className="jg-rodape">
        <LinkDaPessoa nick={membro.nick} className="min-w-0 truncate">
          @{membro.nick}
        </LinkDaPessoa>
        {resposta && cor && (
          <span className="font-semibold" style={{ color: cor }}>
            {RESPOSTA_CURTA[resposta]}
          </span>
        )}
      </span>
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
  const [faixa, setFaixa] = useState<HTMLDivElement | null>(null)
  useArrastarParaRolar(faixa)

  const jogadores = (membros ?? []).filter((m) => m.role === 'player')
  // O jogador vê o mestre também, para abrir o perfil e pedir amizade; o mestre, para trocar a foto.
  const mestreDaMesa = (membros ?? []).find((m) => m.role === 'gm')
  // Só o mestre busca o detalhe da ficha mais recente de cada jogador (as fichas são privadas).
  const idsDasFichas = mestre
    ? jogadores.flatMap((j) => fichaMaisRecente(fichas.data, j.userId)?.id ?? [])
    : []
  const detalhesDasFichas = useQueries({
    queries: idsDasFichas.map(consultaDaFicha),
    combine: (resultados) => resultados.map((r) => r.data),
  })
  const fichaDe = (userId: string) => {
    const id = fichaMaisRecente(fichas.data, userId)?.id
    return id ? detalhesDasFichas[idsDasFichas.indexOf(id)] : undefined
  }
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
      {(jogadores.length > 0 || mestreDaMesa) && (
        <div className="jg-faixa" ref={setFaixa}>
          {/* O mestre vem primeiro, na mesma faixa dos jogadores. */}
          {mestreDaMesa && (
            <CardLeve
              campanha={detalhe}
              membro={mestreDaMesa}
              cor={null}
              meuId={meuId}
              papel={mestre ? 'Mestre · você' : `Mestre · @${mestreDaMesa.nick}`}
            />
          )}
          {jogadores.map((j) => {
            const resposta = respostaDe(detalhe.nextSession, j.userId)
            const cor = resposta ? COR_DA_RESPOSTA[resposta] : null
            if (!mestre) {
              return (
                <CardLeve key={j.userId} campanha={detalhe} membro={j} cor={cor} meuId={meuId}>
                  {j.userId === meuId && minhaFicha && (
                    <Button asChild size="linha" className="self-start">
                      <Link to={minhaFicha}>ABRIR FICHA</Link>
                    </Button>
                  )}
                </CardLeve>
              )
            }
            const escolhido = selecionado === j.userId
            return (
              <CardDoJogador
                key={j.userId}
                membro={j}
                detalhe={detalhe}
                ficha={fichaDe(j.userId)}
                personagem={fichaMaisRecente(fichas.data, j.userId)}
                escolhido={escolhido}
                onEscolher={() => setSelecionado(escolhido ? null : j.userId)}
              />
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
          meuId={meuId}
          ficha={painel ? linkDaFicha(fichas.data, detalhe.id, painel.userId) : null}
          fichaAberta={painel ? fichaDe(painel.userId) : undefined}
          personagem={painel ? fichaMaisRecente(fichas.data, painel.userId) : undefined}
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
