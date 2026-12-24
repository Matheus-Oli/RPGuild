import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Check, Plus, Search } from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useNavigate, type Location } from 'react-router'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Avatar } from '@/components/comum/Avatar'
import { AreaDeTexto, AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { ModalSalvarAlteracoes } from '@/components/comum/ModalSalvarAlteracoes'
import { Button } from '@/components/ui/button'
import { useMembros, type Pessoa } from '@/lib/api/campanhas'
import { bateComABusca } from '@/features/campanhas/regras'
import { aplicarErrosDaApi } from '@/lib/api/formulario'
import {
  criarSessao,
  editarSessao,
  invalidarSessoes,
  mudarConvidados,
  type Sessao,
} from '@/lib/api/sessoes'
import { avisar } from '@/lib/avisos'
import { diaEHora } from '@/lib/datas'
import { cn } from '@/lib/utils'
import { useSaidaProtegida } from '@/lib/useSaidaProtegida'
import {
  DURACAO_PADRAO_EM_MIN,
  MINUTOS_DA_DURACAO,
  camposDaDuracao,
  comNomesDoFormulario,
  dataEHoraLocais,
  esquemaDaSessao,
  inicioComOffset,
  recusadosDaSessao,
  minutosDaDuracao,
  textoDoMotivoDaSessao,
  textoOuNulo,
  type DadosDoFormulario,
} from './regras'
import { Escolha } from '@/components/comum/Escolha'

export interface CampanhaDoMestre {
  id: string
  name: string
}

export interface ModalSessaoProps {
  aberto: boolean
  onFechar: () => void
  /** Campanha fixa (a da página): sem o seletor de campanha. */
  campanhaId?: string
  /** Sem `campanhaId`, as campanhas em que a pessoa é mestre, para escolher (a Agenda usa). */
  campanhas?: CampanhaDoMestre[]
  /** A sessão a editar; sem ela, o modal marca uma nova. */
  sessao?: Sessao | null
  /** Ao marcar, a data que já vem preenchida ("2026-12-06"), como no clique num dia da Agenda. */
  dataInicial?: string
  /** Ao marcar, a hora que já vem preenchida ("19:30"). */
  horaInicial?: string
  /** Ao marcar, quem já vem na sessão. */
  convidadosIniciais?: string[]
  /** Depois de gravar (a sessão como a API devolveu). */
  onSalva?: (sessao: Sessao) => void
}

const mesmosConvidados = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id) => b.includes(id))

/** Um bloco de convidados ("Na sessão" ou "Para convidar"): clicar num card muda ele de bloco. */
function BlocoDeConvidados({
  titulo,
  vazio,
  pessoas,
  marcadas = false,
  onClicar,
}: {
  titulo: string
  vazio: string
  pessoas: Pessoa[]
  marcadas?: boolean
  onClicar: (userId: string) => void
}) {
  return (
    <section className="flex flex-col gap-2" aria-label={titulo}>
      <span className="rotulo-cartao">
        {titulo.toUpperCase()} · {pessoas.length}
      </span>
      {pessoas.length === 0 ? (
        <span className="text-[15px] leading-5 text-muted-foreground">{vazio}</span>
      ) : (
        <ul className="ms-grade m-0 list-none p-0">
          {pessoas.map((p) => (
            <li key={p.userId}>
              <button
                type="button"
                aria-label={marcadas ? `Tirar ${p.name} da sessão` : `Convidar ${p.name}`}
                title={marcadas ? 'Tirar da sessão' : 'Convidar'}
                onClick={() => onClicar(p.userId)}
                className={cn('ms-pessoa', marcadas && 'marcada')}
              >
                <span className="relative flex-none">
                  <Avatar
                    nome={p.name}
                    url={p.avatarUrl}
                    className="size-12 border-2 border-papiro text-base font-bold"
                  />
                  <span className="ms-pessoa-ok">
                    {marcadas ? (
                      <Check aria-hidden="true" size={12} strokeWidth={3} />
                    ) : (
                      <Plus aria-hidden="true" size={12} strokeWidth={3} />
                    )}
                  </span>
                </span>
                <span className="flex min-w-0 flex-col leading-5">
                  <b className="truncate">{p.name}</b>
                  <span className="truncate text-sm text-muted-foreground">@{p.nick}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

interface FormularioProps extends ModalSessaoProps {
  /** Avisa quando o formulário passa a ter (ou deixa de ter) mudança não salva. */
  onSujo: (sujo: boolean) => void
  /** O Cancelar do formulário: pergunta antes, se houver mudança. */
  onPedirFechar: () => void
  /** Depois de gravar com sucesso (antes do aviso de conflito, se houver). */
  onGravou: () => void
}

function Formulario({
  aberto,
  onFechar,
  onSujo,
  onPedirFechar,
  onGravou,
  campanhaId: campanhaFixa,
  campanhas = [],
  sessao,
  dataInicial = '',
  horaInicial = '',
  convidadosIniciais = [],
  onSalva,
}: FormularioProps) {
  const queryClient = useQueryClient()
  const editando = !!sessao
  const escolhendoCampanha = !campanhaFixa && !sessao

  const inicial = sessao ? dataEHoraLocais(sessao.start) : { date: dataInicial, time: horaInicial }
  const {
    register,
    handleSubmit,
    setError,
    control,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<DadosDoFormulario>({
    resolver: zodResolver(esquemaDaSessao),
    defaultValues: {
      campaignId: sessao?.campaign.id ?? campanhaFixa ?? campanhas[0]?.id ?? '',
      title: sessao?.title ?? '',
      date: inicial.date,
      time: inicial.time,
      ...camposDaDuracao(sessao?.durationMin ?? DURACAO_PADRAO_EM_MIN),
      description: sessao?.description ?? '',
      summary: sessao?.summary ?? '',
    },
  })

  const campanhaId = useWatch({ control, name: 'campaignId' })
  // Uma sessão antiga com minutos fora dos de 15 em 15 continua com o valor dela na lista.
  const minutoAtual = sessao ? sessao.durationMin % 60 : 0
  const minutos = MINUTOS_DA_DURACAO.includes(minutoAtual)
    ? MINUTOS_DA_DURACAO
    : [...MINUTOS_DA_DURACAO, minutoAtual].sort((a, b) => a - b)

  const membros = useMembros(campanhaId, aberto && !!campanhaId)
  const jogadores = (membros.data ?? []).filter((m) => m.role === 'player')

  const idsIniciais = (sessao?.invitees ?? []).map((c) => c.userId)
  const [convidados, setConvidados] = useState<string[]>(sessao ? idsIniciais : convidadosIniciais)
  const [busca, setBusca] = useState('')
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [salva, setSalva] = useState<Sessao | null>(null)
  const [gravou, setGravou] = useState(false)

  const sujo =
    !gravou && (isDirty || !mesmosConvidados(convidados, sessao ? idsIniciais : convidadosIniciais))
  useEffect(() => onSujo(sujo), [sujo, onSujo])

  // Quem já está na sessão e saiu da campanha ainda aparece (pelo nome que a API mandou).
  const conhecidos = new Map<string, Pessoa>([
    ...(sessao?.invitees ?? []).map((c) => [c.userId, c] as const),
    ...jogadores.map((j) => [j.userId, j] as const),
  ])
  // Os cards: os jogadores da campanha e, depois, quem está convidado mas já saiu dela.
  const pessoas = [
    ...jogadores,
    ...(sessao?.invitees ?? []).filter((c) => !jogadores.some((j) => j.userId === c.userId)),
  ]
  const visiveis = pessoas.filter((p) => bateComABusca(p, busca))
  const naSessao = visiveis.filter((p) => convidados.includes(p.userId))
  const paraConvidar = visiveis.filter((p) => !convidados.includes(p.userId))

  const alternar = (id: string) =>
    setConvidados((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]))
  const todosConvidados =
    jogadores.length > 0 && jogadores.every((j) => convidados.includes(j.userId))
  const alternarTodos = () => setConvidados(todosConvidados ? [] : jogadores.map((j) => j.userId))

  const trocarCampanha = (id: string) => {
    setValue('campaignId', id)
    setConvidados([])
    setBusca('')
  }

  const gravar = async (dados: DadosDoFormulario) => {
    setErroGeral(null)
    const start = inicioComOffset(dados.date, dados.time)
    if (!start) {
      setError('date', { type: 'manual', message: 'Escolha uma data e um horário válidos.' })
      return
    }
    const comum = {
      title: dados.title.trim(),
      description: textoOuNulo(dados.description),
      start,
      durationMin: minutosDaDuracao(dados.durationH, dados.durationM),
    }
    let resultado: Sessao
    try {
      if (sessao) {
        resultado = await editarSessao(sessao.id, { ...comum, summary: textoOuNulo(dados.summary) })
        if (!mesmosConvidados(convidados, idsIniciais)) {
          resultado = await mudarConvidados(sessao.id, convidados)
        }
      } else {
        resultado = await criarSessao(dados.campaignId, { ...comum, invitees: convidados })
      }
    } catch (erro) {
      const recusados = recusadosDaSessao(erro)
      if (recusados.length > 0) {
        setErroGeral(
          recusados
            .map(
              (r) =>
                `${conhecidos.get(r.userId)?.name ?? 'Esse jogador'} ${textoDoMotivoDaSessao(r.reason)}.`,
            )
            .join(' '),
        )
      } else {
        setErroGeral(
          aplicarErrosDaApi(comNomesDoFormulario(erro), setError, [
            'title',
            'date',
            'durationH',
            'description',
            'summary',
          ]),
        )
      }
      // A edição pode ter gravado os dados e falhado nos convidados: a tela busca o que ficou.
      invalidarSessoes(queryClient, dados.campaignId)
      return
    }
    invalidarSessoes(queryClient, resultado.campaign.id)
    setGravou(true)
    onGravou()
    onSalva?.(resultado)
    if (resultado.conflictsWith.length > 0) {
      setSalva(resultado)
      return
    }
    avisar(editando ? 'Sessão atualizada.' : 'Sessão marcada.')
    onFechar()
  }

  if (salva) {
    return (
      <div className="flex flex-col gap-4">
        <h2 id="ms-titulo" className="m-0 pr-9 font-cinzel text-[21px] leading-7 font-bold">
          {editando ? 'Sessão atualizada' : 'Sessão marcada'}
        </h2>
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[10px] border border-terracota bg-papiro px-4 py-3 text-tinta"
        >
          <span className="mt-[3px] flex text-terracota">
            <AlertTriangle aria-hidden="true" size={18} strokeWidth={1.6} className="flex-none" />
          </span>
          <span className="min-w-0 leading-6">
            <b>Atenção: a sessão conflita com outro compromisso seu.</b>
            <ul className="m-0 mt-1.5 list-none p-0">
              {salva.conflictsWith.map((c) => (
                <li key={c.id} className="break-words">
                  {c.title} <span className="text-muted-foreground">({c.campaignName})</span>
                  <br />
                  <span className="text-[15px] text-muted-foreground tabular-nums">
                    {diaEHora(c.start)}
                  </span>
                </li>
              ))}
            </ul>
          </span>
        </div>
        <div className="flex justify-end">
          <Button type="button" onClick={onFechar} data-autofoco>
            ENTENDI
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form id="ms-form" noValidate onSubmit={handleSubmit(gravar)} className="flex flex-col gap-4">
      <h2 id="ms-titulo" className="m-0 pr-9 font-cinzel text-[21px] leading-7 font-bold">
        {editando ? 'Editar sessão' : 'Marcar sessão'}
      </h2>

      {escolhendoCampanha && (
        <Campo
          id="ms-camp"
          rotulo="Campanha"
          mensagem="Só aparecem as campanhas em que você é o mestre."
        >
          <Escolha
            id="ms-camp"
            rotulo="Campanha"
            valor={campanhaId}
            opcoes={campanhas.map((c) => ({ valor: c.id, rotulo: c.name }))}
            aoMudar={trocarCampanha}
          />
        </Campo>
      )}

      <Campo id="ms-tit" rotulo="Título" erro={errors.title?.message}>
        <Entrada
          id="ms-tit"
          autoComplete="off"
          placeholder="Sessão 3 · A viagem"
          invalido={!!errors.title}
          {...register('title')}
        />
      </Campo>

      <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
        <Campo id="ms-data" rotulo="Data" erro={errors.date?.message}>
          <Entrada id="ms-data" type="date" invalido={!!errors.date} {...register('date')} />
        </Campo>
        <Campo id="ms-hora" rotulo="Início" erro={errors.time?.message}>
          <Entrada id="ms-hora" type="time" invalido={!!errors.time} {...register('time')} />
        </Campo>
        <Campo id="ms-dur" rotulo="Duração" erro={errors.durationH?.message}>
          <div className="flex items-center gap-1.5">
            <Entrada
              id="ms-dur"
              type="number"
              inputMode="numeric"
              min={0}
              max={12}
              step={1}
              aria-label="Horas"
              invalido={!!errors.durationH}
              className="w-16 flex-none px-2 text-center"
              {...register('durationH')}
            />
            <span aria-hidden="true" className="text-muted-foreground">
              h
            </span>
            <Controller
              control={control}
              name="durationM"
              render={({ field }) => (
                <Escolha
                  id="ms-dur-min"
                  rotulo="Minutos"
                  compacta
                  invalida={!!errors.durationH}
                  valor={String(field.value)}
                  opcoes={minutos.map((m) => ({
                    valor: String(m),
                    rotulo: String(m).padStart(2, '0'),
                  }))}
                  aoMudar={field.onChange}
                />
              )}
            />
            <span aria-hidden="true" className="text-muted-foreground">
              min
            </span>
          </div>
        </Campo>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="ms-conv" className="font-semibold">
            Convidados
          </label>
          <span className="flex items-baseline gap-3 text-[15px] text-muted-foreground tabular-nums">
            {convidados.length} de {pessoas.length}
            {jogadores.length > 1 && (
              <button
                type="button"
                onClick={alternarTodos}
                className="cursor-pointer border-0 bg-transparent p-0 font-[inherit] font-semibold text-azul-escuro"
              >
                {todosConvidados ? 'Tirar todos' : 'Convidar todos'}
              </button>
            )}
          </span>
        </div>
        {pessoas.length > 0 && (
          <div className="relative">
            <span className="absolute top-1/2 left-3.5 flex -translate-y-1/2 text-muted-foreground">
              <Search aria-hidden="true" size={18} strokeWidth={1.6} />
            </span>
            <Entrada
              id="ms-conv"
              type="search"
              autoComplete="off"
              placeholder="Escreva o nome do jogador"
              className="pl-[42px]"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
        )}
        {membros.isPending ? (
          <span className="text-[15px] leading-5 text-muted-foreground">Carregando jogadores…</span>
        ) : pessoas.length === 0 ? (
          <span className="text-[15px] leading-5 text-muted-foreground">
            {escolhendoCampanha
              ? 'A campanha selecionada ainda não tem jogadores.'
              : 'A campanha ainda não tem jogadores.'}
          </span>
        ) : (
          <div className="ms-blocos sem-barra">
            <BlocoDeConvidados
              titulo="Na sessão"
              vazio={
                busca.trim()
                  ? `Ninguém na sessão chamado “${busca.trim()}”.`
                  : 'Ninguém convidado ainda.'
              }
              pessoas={naSessao}
              marcadas
              onClicar={alternar}
            />
            <BlocoDeConvidados
              titulo="Para convidar"
              vazio={
                busca.trim()
                  ? `Nenhum jogador fora da sessão chamado “${busca.trim()}”.`
                  : 'Todos os jogadores já estão na sessão.'
              }
              pessoas={paraConvidar}
              onClicar={alternar}
            />
          </div>
        )}
        <span className="text-[15px] leading-5 text-muted-foreground">
          {escolhendoCampanha
            ? 'Só os jogadores da campanha selecionada. Clique num card para mudar de bloco.'
            : 'Só os jogadores da campanha. Clique num card para mudar de bloco.'}
        </span>
      </div>

      <Campo
        id="ms-desc"
        rotulo="Descrição (opcional)"
        mensagem="É o recado do mestre: aparece para os convidados."
        erro={errors.description?.message}
      >
        <AreaDeTexto
          id="ms-desc"
          className="min-h-24"
          placeholder="O que o grupo precisa saber antes da sessão"
          invalido={!!errors.description}
          {...register('description')}
        />
      </Campo>

      {editando && (
        <Campo
          id="ms-resumo"
          rotulo="Resumo da sessão (opcional)"
          mensagem="É o que aparece em “Onde paramos”, depois que a sessão acontece."
          erro={errors.summary?.message}
        >
          <AreaDeTexto
            id="ms-resumo"
            className="min-h-24"
            placeholder="O que aconteceu, onde o grupo parou"
            invalido={!!errors.summary}
            {...register('summary')}
          />
        </Campo>
      )}

      {erroGeral && <AvisoDoFormulario tipo="erro">{erroGeral}</AvisoDoFormulario>}

      <div className="flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
        <Button type="button" onClick={onPedirFechar} disabled={isSubmitting}>
          CANCELAR
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'SALVANDO…' : editando ? 'SALVAR SESSÃO' : 'MARCAR SESSÃO'}
        </Button>
      </div>
    </form>
  )
}

interface PerguntaDeSaidaProps {
  editando: boolean
  /** O título da sessão (o salvo; numa sessão nova, nenhum), como no aviso dos documentos. */
  titulo: string | undefined
  sujo: boolean
  perguntando: boolean
  setPerguntando: (sim: boolean) => void
  liberado: RefObject<boolean>
  /** "Salvar e sair": com a página para onde a pessoa ia (link ou voltar), se for o caso. */
  onSalvar: (destino: Location | null) => void
  /** Fecha o modal da sessão de vez, descartando o que mudou. */
  onDescartar: () => void
}

/**
 * O "Sair sem salvar?" do modal da sessão, montado só com ele aberto: assim cada página tem no
 * máximo um bloqueio de navegação (a Agenda tem dois modais de sessão, e o React Router só
 * aceita um `useBlocker` por vez).
 */
function PerguntaDeSaida({
  editando,
  titulo,
  sujo,
  perguntando,
  setPerguntando,
  liberado,
  onSalvar,
  onDescartar,
}: PerguntaDeSaidaProps) {
  // Link interno, voltar e fechar a aba com o modal mudado também perguntam.
  const blocker = useSaidaProtegida(sujo, liberado)
  const bloqueado = blocker.state === 'blocked'

  const continuar = () => {
    setPerguntando(false)
    blocker.reset?.()
  }

  const descartar = () => {
    setPerguntando(false)
    if (bloqueado) blocker.proceed?.()
    onDescartar()
  }

  const salvarESair = () => {
    const para = bloqueado ? blocker.location : null
    setPerguntando(false)
    blocker.reset?.()
    onSalvar(para)
  }

  return (
    <ModalSalvarAlteracoes
      aberto={perguntando || bloqueado}
      pergunta="Salvar as alterações?"
      texto={
        <>
          Você mudou <b className="text-tinta">{titulo || 'a sessão'}</b> e ainda não salvou. Se
          sair agora sem salvar, as mudanças se perdem.
        </>
      }
      rotuloSalvar={editando ? 'SALVAR' : 'MARCAR'}
      salvando={false}
      onContinuar={continuar}
      onDescartar={descartar}
      onSalvar={salvarESair}
    />
  )
}

/**
 * Modal de marcar ou editar uma sessão (o "Marcar sessão" do protótipo da Agenda). Serve para a
 * página da campanha (com `campanhaId`) e para a Agenda (com `campanhas`, para escolher a
 * campanha). Com `sessao`, edita: os mesmos campos mais o resumo, e os convidados mudam pelo
 * `PUT /api/sessions/{id}/invitees`.
 */
export function ModalSessao(props: ModalSessaoProps) {
  const { aberto, onFechar } = props
  const navigate = useNavigate()
  // Cada abertura começa com um formulário novo (os campos não guardam o que ficou da anterior).
  const [versao, setVersao] = useState(0)
  const [estavaAberto, setEstavaAberto] = useState(false)
  const [sujo, setSujo] = useState(false)
  const [perguntando, setPerguntando] = useState(false)
  /** Liberado depois de salvar pelo "Salvar e sair": a troca de página segue sem perguntar. */
  const liberado = useRef(false)
  /** A página para onde a pessoa ia quando escolheu "Salvar e sair" (link ou voltar). */
  const destino = useRef<Location | null>(null)
  if (aberto !== estavaAberto) {
    setEstavaAberto(aberto)
    if (aberto) {
      setVersao((v) => v + 1)
      setSujo(false)
      setPerguntando(false)
    }
  }
  useEffect(() => {
    if (aberto) liberado.current = false
  }, [aberto])

  /** X, Esc, clique fora e Cancelar: com mudança não salva, pergunta antes de fechar. */
  const pedirParaFechar = () => {
    // Um "Salvar e sair" que não gravou (erro no formulário) não vale para o próximo salvar.
    destino.current = null
    if (sujo) setPerguntando(true)
    else onFechar()
  }

  const descartar = () => {
    setSujo(false)
    onFechar()
  }

  const salvarESair = (para: Location | null) => {
    destino.current = para
    // O formulário valida e grava; se faltar algo, ele continua aberto mostrando o erro.
    document.querySelector<HTMLFormElement>('#ms-form')?.requestSubmit()
  }

  const aoGravar = () => {
    setSujo(false)
    const para = destino.current
    destino.current = null
    if (para) {
      liberado.current = true
      onFechar()
      void navigate(`${para.pathname}${para.search}${para.hash}`)
    }
  }

  return (
    <>
      <Modal
        aberto={aberto}
        onFechar={pedirParaFechar}
        rotuloId="ms-titulo"
        className="max-w-[560px]"
      >
        <AreaDeRolagem>
          <div className="relative flex flex-col p-7 max-lg:p-5">
            <FecharModal
              onClick={pedirParaFechar}
              className="top-4 right-4 bg-[rgb(var(--papiro-escuro-rgb)/0.45)]"
            />
            <Formulario
              key={`${versao}-${props.sessao?.id ?? 'nova'}-${props.dataInicial ?? ''}`}
              {...props}
              onSujo={setSujo}
              onPedirFechar={pedirParaFechar}
              onGravou={aoGravar}
            />
          </div>
        </AreaDeRolagem>
      </Modal>
      {aberto && (
        <PerguntaDeSaida
          editando={!!props.sessao}
          titulo={props.sessao?.title}
          sujo={sujo}
          perguntando={perguntando}
          setPerguntando={setPerguntando}
          liberado={liberado}
          onSalvar={salvarESair}
          onDescartar={descartar}
        />
      )}
    </>
  )
}
