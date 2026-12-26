import { useQueryClient } from '@tanstack/react-query'
import { UserMinus } from 'lucide-react'
import { useState } from 'react'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { AreaDeTexto, AvisoDoFormulario } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import type { Membro, Pessoa } from '@/lib/api/campanhas'
import { ERRO_DE_CONEXAO } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import {
  chaveDosPedidosDeSaida,
  recusarPedidoDeSaida,
  usePedidosDeSaida,
  type PedidoDeSaida,
} from '@/lib/api/saida'
import { avisar } from '@/lib/avisos'
import { quandoFoi } from '@/lib/datas'
import { iniciais } from '@/lib/pessoas'

const MOTIVO_MAXIMO = 500

function AvatarDoCartao({ pessoa }: { pessoa: Pessoa }) {
  return (
    <LinkDaPessoa foto nick={pessoa.nick} className="cf-av">
      {pessoa.avatarUrl ? (
        <img src={pessoa.avatarUrl} alt="" className="size-full object-cover" />
      ) : (
        iniciais(pessoa.name)
      )}
    </LinkDaPessoa>
  )
}

interface JogadoresNaMesaProps {
  membros: Membro[] | undefined
  onRemover: (jogador: Pessoa) => void
}

/** JOGADORES NA MESA: cada um com "Remover", que abre o fluxo de remoção. */
export function JogadoresNaMesa({ membros, onRemover }: JogadoresNaMesaProps) {
  const jogadores = (membros ?? []).filter((m) => m.role === 'player')
  return (
    <div className="cartao flex flex-col gap-2.5 p-6 max-lg:p-[18px]">
      <span className="text-xs font-semibold tracking-[0.16em] text-muted-foreground">
        JOGADORES NA MESA
      </span>
      {jogadores.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
          {jogadores.map((j) => (
            <li key={j.userId} className="cf-jog">
              <AvatarDoCartao pessoa={j} />
              <span className="min-w-0 flex-auto leading-5">
                <LinkDaPessoa nick={j.nick} className="font-bold break-words">
                  {j.name}
                </LinkDaPessoa>
                <br />
                <span className="text-sm text-muted-foreground">@{j.nick}</span>
              </span>
              <button
                type="button"
                className="cf-remover"
                aria-label={`Remover ${j.name} da campanha`}
                aria-haspopup="dialog"
                onClick={() => onRemover(j)}
              >
                <UserMinus aria-hidden="true" size={15} strokeWidth={1.8} /> Remover
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <span className="text-muted-foreground">
          {membros ? 'Ninguém na mesa ainda.' : 'Carregando…'}
        </span>
      )}
    </div>
  )
}

interface PedidoProps {
  campanhaId: string
  pedido: PedidoDeSaida
  onAprovar: (jogador: Pessoa) => void
}

function Pedido({ campanhaId, pedido, onAprovar }: PedidoProps) {
  const queryClient = useQueryClient()
  const [recusando, setRecusando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const recusar = async () => {
    if (motivo.trim().length > MOTIVO_MAXIMO) {
      setErro(`Use até ${MOTIVO_MAXIMO} caracteres.`)
      return
    }
    setErro(null)
    setEnviando(true)
    try {
      await recusarPedidoDeSaida(campanhaId, pedido.id, motivo.trim() || null)
      avisar(`Pedido de ${pedido.player.name} recusado.`)
    } catch (e) {
      // 409: o jogador cancelou o pedido (ou ele já foi respondido); a lista nova mostra como ficou.
      if (!(isApiError(e) && e.status === 409)) {
        setErro(
          isApiError(e)
            ? (e.problem.detail ?? e.problem.title ?? ERRO_DE_CONEXAO)
            : ERRO_DE_CONEXAO,
        )
        setEnviando(false)
        return
      }
    }
    void queryClient.invalidateQueries({ queryKey: chaveDosPedidosDeSaida(campanhaId) })
  }

  return (
    <div className="cf-pedido">
      <div className="flex items-center gap-2.5">
        <AvatarDoCartao pessoa={pedido.player} />
        <span className="min-w-0 leading-5">
          <LinkDaPessoa nick={pedido.player.nick} className="font-bold break-words">
            {pedido.player.name}
          </LinkDaPessoa>
          <br />
          <span className="text-sm text-muted-foreground">{quandoFoi(pedido.createdAt)}</span>
        </span>
      </div>
      {pedido.message && (
        <p className="m-0 rounded-xl bg-[rgb(var(--papiro-escuro-rgb)/0.4)] px-3 py-2.5 leading-6 break-words whitespace-pre-line">
          “{pedido.message}”
        </p>
      )}
      {recusando ? (
        <div className="flex flex-col gap-2.5">
          <label htmlFor={`rec-${pedido.id}`} className="font-semibold">
            Motivo <span className="font-medium text-muted-foreground">(opcional)</span>
          </label>
          <AreaDeTexto
            id={`rec-${pedido.id}`}
            className="min-h-20"
            placeholder="O jogador recebe o motivo no aviso"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            autoFocus
          />
          {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
          <div className="flex gap-2">
            <Button
              type="button"
              size="linha"
              className="flex-1"
              disabled={enviando}
              onClick={() => {
                setRecusando(false)
                setMotivo('')
                setErro(null)
              }}
            >
              VOLTAR
            </Button>
            <Button
              type="button"
              size="linha"
              variant="perigo"
              className="flex-1"
              disabled={enviando}
              onClick={() => void recusar()}
            >
              {enviando ? 'RECUSANDO…' : 'CONFIRMAR RECUSA'}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button
            type="button"
            size="linha"
            className="flex-1"
            aria-haspopup="dialog"
            onClick={() => onAprovar(pedido.player)}
          >
            APROVAR SAÍDA
          </Button>
          <Button
            type="button"
            size="linha"
            variant="perigo"
            className="flex-1"
            onClick={() => setRecusando(true)}
          >
            RECUSAR
          </Button>
        </div>
      )}
    </div>
  )
}

interface SolicitacoesDeSaidaProps {
  campanhaId: string
  onAprovar: (jogador: Pessoa) => void
}

/** SOLICITAÇÕES DE SAÍDA (N): só aparece quando há pedido pendente. */
export function SolicitacoesDeSaida({ campanhaId, onAprovar }: SolicitacoesDeSaidaProps) {
  const pedidos = usePedidosDeSaida(campanhaId, true)
  const lista = pedidos.data ?? []
  if (pedidos.isError && !pedidos.data) {
    return (
      <div className="cartao flex flex-col gap-2.5 p-6 max-lg:p-[18px]">
        <span className="text-xs font-semibold tracking-[0.16em] text-muted-foreground">
          SOLICITAÇÕES DE SAÍDA
        </span>
        <span className="text-muted-foreground">
          Não foi possível carregar as solicitações. Tente de novo.
        </span>
      </div>
    )
  }
  if (lista.length === 0) return null
  return (
    <div className="cartao flex flex-col gap-3.5 p-6 max-lg:p-[18px]">
      <div className="flex items-center gap-2.5">
        <span className="text-xs font-semibold tracking-[0.16em] text-muted-foreground">
          SOLICITAÇÕES DE SAÍDA
        </span>
        <span className="rl-contagem tabular-nums">{lista.length}</span>
      </div>
      {lista.map((p) => (
        <Pedido key={p.id} campanhaId={campanhaId} pedido={p} onAprovar={onAprovar} />
      ))}
    </div>
  )
}
