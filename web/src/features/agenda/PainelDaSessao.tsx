import { useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Info, Pencil, XCircle } from 'lucide-react'
import { Fragment, useState } from 'react'
import { Link } from 'react-router'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Avatar } from '@/components/comum/Avatar'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { AreaDeTexto, AvisoDoFormulario } from '@/components/comum/Campos'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import {
  chaveDaSessao,
  invalidarSessoes,
  responderSessao,
  type MinhaResposta,
  type Sessao,
} from '@/lib/api/sessoes'
import { avisar } from '@/lib/avisos'
import { dataDaSessao, faixaDeHoras } from '@/lib/datas'
import { cn } from '@/lib/utils'
import { rotuloDaDuracao, textoOuNulo } from '@/features/sessoes/regras'
import { IconeConflito } from './Icones'
import { MOTIVO_MAXIMO, STATUS_DO_CONVIDADO } from './regras'

const OPCOES: { valor: MinhaResposta; texto: string }[] = [
  { valor: 'going', texto: 'Vou' },
  { valor: 'maybe', texto: 'Talvez' },
  { valor: 'not_going', texto: 'Não vou' },
]

const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

interface ResponderProps {
  sessao: Sessao
  /** 409 (a sessão passou, foi cancelada ou mudou): o painel mostra o texto da API. */
  onRecusada: (texto: string) => void
  /** Resposta salva: o painel fecha. */
  onRespondida: () => void
}

/** O motivo opcional e Vou / Talvez / Não vou: tocar numa opção já salva e fecha o painel. */
function Responder({ sessao, onRecusada, onRespondida }: ResponderProps) {
  const queryClient = useQueryClient()
  const minha = sessao.myResponse
  const [escolha, setEscolha] = useState<MinhaResposta | null>(
    minha && minha.status !== 'pending' ? minha.status : null,
  )
  const [motivo, setMotivo] = useState(minha?.reason ?? '')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const responder = async (valor: MinhaResposta) => {
    setEscolha(valor)
    setErro(null)
    setSalvando(true)
    let salvou = false
    try {
      const nova = await responderSessao(sessao.id, valor, textoOuNulo(motivo))
      queryClient.setQueryData(chaveDaSessao(sessao.id), nova)
      avisar('Resposta salva.')
      salvou = true
    } catch (e) {
      if (isApiError(e) && e.status === 409) onRecusada(mensagemDoErro(e))
      else setErro(mensagemDoErro(e))
    } finally {
      setSalvando(false)
      invalidarSessoes(queryClient, sessao.campaign.id)
    }
    if (salvou) onRespondida()
  }

  return (
    <div className="flex flex-col gap-2.5">
      <label htmlFor="ag-motivo" className="text-[15px] leading-5 text-muted-foreground">
        Motivo (opcional)
      </label>
      <AreaDeTexto
        id="ag-motivo"
        className="min-h-[72px]"
        placeholder="Chego atrasado uns 30 min"
        maxLength={MOTIVO_MAXIMO}
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
      />
      <span id="ag-resposta" className="font-semibold">
        Sua resposta
      </span>
      <div role="group" aria-labelledby="ag-resposta" aria-busy={salvando} className="flex gap-2">
        {OPCOES.map((o) => {
          const marcada = escolha === o.valor
          const cor = STATUS_DO_CONVIDADO[o.valor].cor
          return (
            <button
              key={o.valor}
              type="button"
              aria-pressed={marcada}
              disabled={salvando}
              onClick={() => void responder(o.valor)}
              className="ag-opcao"
              style={
                marcada ? { background: cor, borderColor: cor, color: 'var(--papiro)' } : undefined
              }
            >
              {o.texto}
            </button>
          )
        })}
      </div>
      {salvando && (
        <span role="status" className="text-[15px] leading-5 text-muted-foreground">
          Salvando…
        </span>
      )}
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
    </div>
  )
}

interface PainelDaSessaoProps {
  sessao: Sessao | null
  aberto: boolean
  onFechar: () => void
  /** No celular, o painel sobe de baixo (bottom sheet). */
  folha: boolean
  usuarioId: string | null
  onEditar: (sessao: Sessao) => void
  onCancelar: (sessao: Sessao) => void
}

/**
 * O detalhe da sessão (clique no calendário ou `/agenda?sessao={id}`): campanha, quando, mestre,
 * recado, conflito, convidados e, conforme quem vê, a resposta ou editar e cancelar.
 */
export function PainelDaSessao({
  sessao,
  aberto,
  onFechar,
  folha,
  usuarioId,
  onEditar,
  onCancelar,
}: PainelDaSessaoProps) {
  // O texto do 409 vale só para a sessão em que aconteceu.
  const [recusa, setRecusa] = useState<{ id: string; texto: string } | null>(null)

  const cancelada = sessao?.status === 'canceled'
  const conflitos = cancelada ? [] : (sessao?.conflictsWith ?? [])

  return (
    <Modal
      aberto={aberto}
      onFechar={onFechar}
      rotuloId="ag-painel-titulo"
      className={cn('max-w-[440px]', folha && 'ag-folha')}
    >
      <AreaDeRolagem>
        <div className="relative flex flex-col gap-4 p-6">
          <FecharModal
            onClick={onFechar}
            className="top-3 right-3 bg-[rgb(var(--papiro-escuro-rgb)/0.45)]"
          />
          {sessao && (
            <>
              <div className="flex flex-col gap-1 pr-10">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-semibold tracking-[0.16em] break-words text-vinho uppercase">
                    {sessao.campaign.name}
                  </span>
                  {cancelada && <span className="ag-selo">Cancelada</span>}
                </span>
                <h2
                  id="ag-painel-titulo"
                  // O foco vai para o título (no celular, o teclado não sobe por causa do motivo).
                  tabIndex={-1}
                  data-autofoco
                  className="m-0 font-display text-[21px] leading-7 font-bold break-words"
                >
                  {sessao.title}
                </h2>
                <span className="text-muted-foreground num">
                  {maiuscula(dataDaSessao(sessao.start))} ({rotuloDaDuracao(sessao.durationMin)})
                </span>
                <span className="text-[15px] leading-5 text-muted-foreground">
                  Mestre:{' '}
                  {sessao.isGm ? (
                    'você'
                  ) : (
                    <LinkDaPessoa nick={sessao.gm.nick}>{sessao.gm.name}</LinkDaPessoa>
                  )}
                </span>
              </div>

              {conflitos.length > 0 && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[10px] border border-terracota bg-papiro px-4 py-3"
                >
                  <span className="mt-[3px] flex text-terracota">
                    <IconeConflito tamanho={18} />
                  </span>
                  <span className="min-w-0 break-words">
                    Conflito de horário com{' '}
                    {conflitos.map((c, i) => (
                      <Fragment key={c.id}>
                        {i > 0 && (i === conflitos.length - 1 ? ' e ' : ', ')}
                        <b>
                          {c.title} ({faixaDeHoras(c.start, c.end)})
                        </b>
                      </Fragment>
                    ))}
                    .
                  </span>
                </div>
              )}

              {sessao.isPast && !cancelada && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-[10px] border border-azul bg-papiro px-4 py-3"
                >
                  <span className="mt-[3px] flex text-azul">
                    <Info aria-hidden="true" size={18} strokeWidth={1.6} />
                  </span>
                  <span>Esta sessão já aconteceu e está no histórico.</span>
                </div>
              )}

              {sessao.description && (
                <p className="m-0 break-words whitespace-pre-line text-muted-foreground">
                  {sessao.description}
                </p>
              )}

              {recusa?.id === sessao.id && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[10px] border border-vinho bg-papiro px-4 py-3"
                >
                  <span className="mt-[3px] flex text-vinho">
                    <AlertTriangle aria-hidden="true" size={18} strokeWidth={1.6} />
                  </span>
                  <span className="min-w-0">{recusa.texto}</span>
                </div>
              )}

              {sessao.canRespond && (
                <Responder
                  key={`${sessao.id}-${sessao.myResponse?.status}-${sessao.myResponse?.reason}`}
                  sessao={sessao}
                  onRecusada={(texto) => setRecusa({ id: sessao.id, texto })}
                  onRespondida={onFechar}
                />
              )}

              {sessao.isGm && !cancelada && (
                <div className="flex flex-wrap gap-2">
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
                </div>
              )}

              <div>
                <span className="font-semibold">Convidados</span>
                {sessao.invitees.length > 0 ? (
                  <ul className="m-0 mt-2 list-none p-0">
                    {sessao.invitees.map((c) => {
                      const status = STATUS_DO_CONVIDADO[c.status]
                      return (
                        <li
                          key={c.userId}
                          className="flex items-start gap-2.5 border-b py-2.5 last:border-b-0"
                        >
                          <LinkDaPessoa foto nick={c.nick}>
                            <Avatar nome={c.name} url={c.avatarUrl} className="size-8 text-xs" />
                          </LinkDaPessoa>
                          <div className="min-w-0 flex-auto break-words">
                            <div>
                              <LinkDaPessoa nick={c.nick}>{c.name}</LinkDaPessoa>
                              {c.userId === usuarioId && ' (você)'}
                            </div>
                            {c.reason && (
                              <div className="text-[15px] leading-5 text-muted-foreground">
                                “{c.reason}”
                              </div>
                            )}
                          </div>
                          <span
                            className="inline-flex h-6 flex-none items-center rounded-full border px-2.5 text-sm whitespace-nowrap num"
                            style={{ color: status.cor, borderColor: status.cor }}
                          >
                            {status.texto}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="m-0 mt-1 text-[15px] text-muted-foreground">Ninguém convidado.</p>
                )}
              </div>

              <Link
                to={`/campanhas/${sessao.campaign.id}`}
                className="font-semibold text-azul-escuro"
              >
                Abrir a campanha →
              </Link>
            </>
          )}
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
