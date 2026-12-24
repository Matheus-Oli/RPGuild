import { useQueryClient } from '@tanstack/react-query'
import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { Button } from '@/components/ui/button'
import { ModalCancelarSessao } from '@/features/sessoes/ModalCancelarSessao'
import { ModalSessao } from '@/features/sessoes/ModalSessao'
import { tourDaAgenda } from '@/features/tours/definicoes/agenda'
import { TourDaTela } from '@/features/tours/TourDaTela'
import { useGrade } from '@/lib/api/campanhas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { useUsuario } from '@/lib/api/me'
import {
  chaveDaAgenda,
  ehNaoEncontrada,
  useAgenda,
  useSessao,
  type Sessao,
} from '@/lib/api/sessoes'
import { avisar } from '@/lib/avisos'
import { useEventoDoSininho, type Notificacao } from '@/lib/tempo-real/sininho'
import { CalendarioDoMes } from './CalendarioDoMes'
import { CalendarioMovel } from './CalendarioMovel'
import { Legenda, type Mesa } from './Legenda'
import { MiniMes } from './MiniMes'
import { PainelDaSessao } from './PainelDaSessao'
import {
  chaveDoDia,
  coresDasMesas,
  gradeDoMes,
  inicioDoMes,
  mesmoMes,
  sessoesPorDia,
  somarMeses,
  tituloDoMes,
} from './regras'
import { useCelular } from '@/lib/useCelular'

/** Os avisos do sininho que mexem na agenda (nº 19 a 23 e 26). */
const AVISOS_DE_SESSAO = new Set([
  'session_invite',
  'session_updated',
  'session_canceled',
  'session_uninvited',
  'session_response',
  'session_conflict',
])

const SEM_SESSOES: Sessao[] = []

export function AgendaPage() {
  const queryClient = useQueryClient()
  const celular = useCelular()
  const [params, setParams] = useSearchParams()
  const idAberto = params.get('sessao')
  const { usuario } = useUsuario()
  // Chegou por um link de sessão (e-mail, sininho): o painel abre, então o tour fica para a próxima.
  const [chegouPorLink] = useState(() => !!idAberto)

  const [hoje] = useState(() => new Date())
  const [mes, setMes] = useState(() => inicioDoMes(hoje))
  const [diaEscolhido, setDiaEscolhido] = useState(hoje)

  const { de, ate } = gradeDoMes(mes)
  const agenda = useAgenda(de, ate)
  const sessoes = agenda.data ?? SEM_SESSOES
  const porDia = useMemo(() => sessoesPorDia(sessoes), [sessoes])

  // As cores seguem a ordem da grade de campanhas; o mestre marca nas campanhas dele.
  const grade = useGrade()
  const cores = useMemo(() => coresDasMesas((grade.data ?? []).map((c) => c.id)), [grade.data])
  const mesas: Mesa[] = (grade.data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    cor: cores.get(c.id) ?? '',
  }))
  const campanhasDoMestre = (grade.data ?? [])
    .filter((c) => c.role === 'gm')
    .map((c) => ({ id: c.id, name: c.name }))
  const mestre = campanhasDoMestre.length > 0

  // O painel: a sessão da URL (?sessao=), com o que já veio no mês enquanto o detalhe chega.
  const doMes = idAberto ? sessoes.find((s) => s.id === idAberto) : undefined
  const detalhe = useSessao(idAberto, doMes)
  const [mostrada, setMostrada] = useState<Sessao | null>(null)
  if (detalhe.data && detalhe.data !== mostrada) setMostrada(detalhe.data)

  // Link dos e-mails e dos avisos: vai para o mês (e o dia) da sessão, uma vez por abertura.
  const [levada, setLevada] = useState<string | null>(null)
  if (idAberto && detalhe.data?.id === idAberto && levada !== idAberto) {
    setLevada(idAberto)
    const inicio = new Date(detalhe.data.start)
    if (inicio < de || inicio >= ate) setMes(inicioDoMes(inicio))
    setDiaEscolhido(inicio)
  }

  const [edicao, setEdicao] = useState<{ sessao: Sessao | null; aberta: boolean }>({
    sessao: null,
    aberta: false,
  })
  const [cancelamento, setCancelamento] = useState<{ sessao: Sessao | null; aberto: boolean }>({
    sessao: null,
    aberto: false,
  })
  const [marcacao, setMarcacao] = useState({ aberta: false, dia: '' })

  const abrir = (sessao: Sessao) =>
    setParams(
      (p) => {
        p.set('sessao', sessao.id)
        return p
      },
      { replace: true },
    )

  const tirarDaUrl = useCallback(
    () =>
      setParams(
        (p) => {
          p.delete('sessao')
          return p
        },
        { replace: true },
      ),
    [setParams],
  )

  const fechar = () => {
    setLevada(null)
    tirarDaUrl()
  }

  // Sessão que não existe (ou de que a pessoa não participa): avisa e tira da URL.
  const falhou = !!idAberto && detalhe.isError && !detalhe.data
  useEffect(() => {
    if (!falhou) return
    avisar(
      ehNaoEncontrada(detalhe.error) ? 'Sessão não encontrada.' : mensagemDoErro(detalhe.error),
      'erro',
    )
    tirarDaUrl()
  }, [falhou, detalhe.error, tirarDaUrl])

  // Aviso de sessão no sininho: o mês (e o painel aberto) buscam de novo.
  useEventoDoSininho('NotificationCreated', (notificacao: Notificacao) => {
    if (AVISOS_DE_SESSAO.has(notificacao.type)) {
      void queryClient.invalidateQueries({ queryKey: chaveDaAgenda })
    }
  })

  const irPara = (novo: Date, dia?: Date) => {
    setMes(inicioDoMes(novo))
    // No celular, o dia escolhido acompanha: hoje, se for o mês de hoje; senão, o dia 1.
    setDiaEscolhido(dia ?? (mesmoMes(novo, hoje) ? hoje : inicioDoMes(novo)))
  }
  const anterior = () => irPara(somarMeses(mes, -1))
  const seguinte = () => irPara(somarMeses(mes, 1))
  const irHoje = () => irPara(hoje, hoje)

  /** Depois de marcar ou editar: se a sessão caiu em outro mês, vai para ele. */
  const aoSalvar = (sessao: Sessao) => {
    const inicio = new Date(sessao.start)
    if (inicio < de || inicio >= ate) irPara(inicio, inicio)
    else setDiaEscolhido(inicio)
  }

  const legenda = <Legenda mesas={mesas} />
  const erroDoMes = agenda.isError && !agenda.data && (
    <p role="alert" className="m-0 text-muted-foreground">
      Não foi possível carregar a agenda. Tente de novo.
    </p>
  )

  return (
    <Pagina className="max-w-[1360px]">
      <TourDaTela
        tour={tourDaAgenda}
        pronto={!agenda.isPending && !grade.isPending}
        bloqueado={chegouPorLink}
      />
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6 border-b pb-6">
        <div className="flex flex-col gap-2">
          <TituloDaPagina>Agenda</TituloDaPagina>
          <p className="m-0 max-w-[800px] text-muted-foreground">
            Aqui é onde você e seus amigos combinam quando será a próxima sessão de vocês de forma
            rápida e objetiva
          </p>
        </div>
        {mestre && (
          <Button
            type="button"
            aria-haspopup="dialog"
            data-tour="agenda-marcar"
            onClick={() => setMarcacao({ aberta: true, dia: '' })}
          >
            <CalendarPlus aria-hidden="true" size={18} strokeWidth={1.6} /> MARCAR SESSÃO
          </Button>
        )}
      </div>

      {celular ? (
        <>
          {erroDoMes}
          <CalendarioMovel
            mes={mes}
            diaEscolhido={diaEscolhido}
            porDia={porDia}
            cores={cores}
            onEscolherDia={setDiaEscolhido}
            onAnterior={anterior}
            onSeguinte={seguinte}
            onHoje={irHoje}
            onAbrir={abrir}
            legenda={legenda}
          />
        </>
      ) : (
        <div className="flex flex-wrap items-start gap-8">
          <aside className="flex flex-[0_0_248px] flex-col gap-7">
            <MiniMes mes={mes} hoje={hoje} onAnterior={anterior} onSeguinte={seguinte} />
            {legenda}
          </aside>
          <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button type="button" size="linha" className="rounded-full px-5" onClick={irHoje}>
                HOJE
              </Button>
              <Button
                type="button"
                aria-label="Mês anterior"
                onClick={anterior}
                className="size-10 rounded-full p-0"
              >
                <ChevronLeft aria-hidden="true" size={18} strokeWidth={1.6} />
              </Button>
              <Button
                type="button"
                aria-label="Próximo mês"
                onClick={seguinte}
                className="size-10 rounded-full p-0"
              >
                <ChevronRight aria-hidden="true" size={18} strokeWidth={1.6} />
              </Button>
              <h2
                aria-live="polite"
                className="m-0 ml-1.5 font-cinzel text-[21px] leading-7 font-bold text-azul-escuro"
              >
                {tituloDoMes(mes)}
              </h2>
            </div>
            {erroDoMes}
            <CalendarioDoMes
              mes={mes}
              sessoes={sessoes}
              porDia={porDia}
              cores={cores}
              podeMarcar={mestre}
              onAbrir={abrir}
              onMarcarNoDia={(dia) => setMarcacao({ aberta: true, dia: chaveDoDia(dia) })}
            />
          </div>
        </div>
      )}

      <PainelDaSessao
        sessao={mostrada}
        aberto={!!idAberto && !!detalhe.data && !edicao.aberta && !cancelamento.aberto}
        onFechar={fechar}
        folha={celular}
        usuarioId={usuario?.id ?? null}
        onEditar={(sessao) => setEdicao({ sessao, aberta: true })}
        onCancelar={(sessao) => setCancelamento({ sessao, aberto: true })}
      />

      <ModalSessao
        aberto={marcacao.aberta}
        onFechar={() => setMarcacao((m) => ({ ...m, aberta: false }))}
        campanhas={campanhasDoMestre}
        dataInicial={marcacao.dia}
        onSalva={aoSalvar}
      />
      {/* Editar e cancelar saem do painel; fechar (sem cancelar) volta para ele. */}
      <ModalSessao
        aberto={edicao.aberta}
        onFechar={() => setEdicao((e) => ({ ...e, aberta: false }))}
        sessao={edicao.sessao}
        onSalva={aoSalvar}
      />
      <ModalCancelarSessao
        sessao={cancelamento.sessao}
        aberto={cancelamento.aberto}
        onFechar={() => setCancelamento((c) => ({ ...c, aberto: false }))}
        onCancelada={fechar}
      />
    </Pagina>
  )
}
