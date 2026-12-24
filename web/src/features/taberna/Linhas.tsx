import { useQueryClient } from '@tanstack/react-query'
import { Tag, X } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { BotaoDeSegurar } from '@/components/comum/BotaoDeSegurar'
import { Button } from '@/components/ui/button'
import { BotaoDeMensagem } from '@/features/mensagens/BotaoDeMensagem'
import { ModalApelido } from '@/features/mensagens/ModalApelido'
import {
  aceitarPedido,
  cancelarPedido,
  chaveDaTaberna,
  chaveDosAmigos,
  chaveDosPedidos,
  recusarPedido,
  removerAmigo,
  type Amigo,
  type PedidoEnviado,
  type PedidoRecebido,
  type Pedidos,
} from '@/lib/api/taberna'
import { chaveDasConversas } from '@/lib/api/conversas'
import { avisar } from '@/lib/avisos'
import { quandoFoi } from '@/lib/datas'
import { LinhaDaTaberna } from './LinhaDaTaberna'
import { useSaidaDaLista } from './useSaidaDaLista'

/** "nenhuma campanha em comum", "1 campanha em comum", "3 campanhas em comum". */
function campanhasEmComum(total: number): string {
  if (total === 0) return 'nenhuma campanha em comum'
  return total === 1 ? '1 campanha em comum' : `${total} campanhas em comum`
}

/** Tira um pedido do cache na hora; a busca de novo vem depois. */
function useTirarPedido() {
  const queryClient = useQueryClient()
  return (id: string) =>
    queryClient.setQueryData<Pedidos>(chaveDosPedidos, (p) =>
      p
        ? {
            received: p.received.filter((r) => r.id !== id),
            sent: p.sent.filter((s) => s.id !== id),
          }
        : p,
    )
}

export function LinhaRecebida({ pedido }: { pedido: PedidoRecebido }) {
  const queryClient = useQueryClient()
  const tirarPedido = useTirarPedido()
  const { linha, ocupado, rodar, sair } = useSaidaDaLista()
  const { name, nick } = pedido.from

  const aceitar = () =>
    void rodar(async () => {
      await aceitarPedido(pedido.id)
      tirarPedido(pedido.id)
      void queryClient.invalidateQueries({ queryKey: chaveDaTaberna })
      avisar(`${name} agora está na sua Taberna.`)
    })

  const recusar = () =>
    sair(
      () => recusarPedido(pedido.id),
      () => {
        tirarPedido(pedido.id)
        avisar(`Pedido de ${name} recusado.`)
      },
    )

  return (
    <LinhaDaTaberna
      ref={linha}
      pessoa={pedido.from}
      detalhe={`@${nick} · ${quandoFoi(pedido.createdAt)}`}
      arrasto={{ rotulo: 'RECUSAR', icone: X, aoSoltar: recusar }}
      acoes={
        <>
          <Button type="button" size="linha" disabled={ocupado} onClick={aceitar}>
            ACEITAR
          </Button>
          <Button
            type="button"
            size="linha"
            variant="perigo"
            disabled={ocupado}
            onClick={() => void recusar()}
          >
            RECUSAR
          </Button>
        </>
      }
    />
  )
}

export function LinhaEnviada({ pedido, chegou }: { pedido: PedidoEnviado; chegou: boolean }) {
  const tirarPedido = useTirarPedido()
  const { linha, ocupado, sair } = useSaidaDaLista()
  const { name, nick } = pedido.to

  const cancelar = () =>
    sair(
      () => cancelarPedido(pedido.id),
      () => {
        tirarPedido(pedido.id)
        avisar(`Pedido para ${name} cancelado.`)
      },
    )

  return (
    <LinhaDaTaberna
      ref={linha}
      className={chegou ? 'chegou' : undefined}
      pessoa={pedido.to}
      detalhe={`@${nick} · aguardando`}
      arrasto={{ rotulo: 'CANCELAR', icone: X, aoSoltar: cancelar }}
      acoes={
        <Button
          type="button"
          size="linha"
          variant="perigo"
          disabled={ocupado}
          onClick={() => void cancelar()}
        >
          CANCELAR
        </Button>
      }
    />
  )
}

/** Amigo: sem arrastar; remover só segurando o botão (no PC e no celular). */
export function LinhaDeAmigo({ amigo, atraso }: { amigo: Amigo; atraso: number }) {
  const queryClient = useQueryClient()
  const { linha, sair } = useSaidaDaLista()
  // Trocar a key devolve o botão de segurar ao começo depois de um erro.
  const [tentativa, setTentativa] = useState(0)
  const [apelidando, setApelidando] = useState(false)

  const remover = () =>
    void sair(
      () => removerAmigo(amigo.userId),
      () => {
        queryClient.setQueryData<Amigo[]>(chaveDosAmigos, (lista) =>
          lista?.filter((a) => a.userId !== amigo.userId),
        )
        // A conversa com a pessoa fica só para leitura.
        void queryClient.invalidateQueries({ queryKey: chaveDasConversas })
        avisar(`${amigo.name} foi removido da Taberna.`)
      },
    ).then((foi) => {
      if (!foi) setTentativa((t) => t + 1)
    })

  return (
    <LinhaDaTaberna
      ref={linha}
      className="tb-amigo"
      style={{ '--d': `${atraso}ms` } as CSSProperties}
      pessoa={amigo.alias ? { ...amigo, name: amigo.alias } : amigo}
      detalhe={[
        amigo.alias && amigo.name,
        `@${amigo.nick}`,
        campanhasEmComum(amigo.campaignsInCommon),
      ]
        .filter(Boolean)
        .join(' · ')}
      acoes={
        <>
          <button
            type="button"
            className="tb-apelido"
            aria-label={`Dar um apelido a ${amigo.name}`}
            title={amigo.alias ? 'Mudar o apelido' : 'Dar um apelido'}
            onClick={() => setApelidando(true)}
          >
            <Tag aria-hidden="true" size={18} strokeWidth={1.8} />
          </button>
          <ModalApelido amigo={amigo} aberto={apelidando} aoFechar={() => setApelidando(false)} />
          <BotaoDeMensagem userId={amigo.userId} size="linha" className="h-11" />
          <BotaoDeSegurar
            key={tentativa}
            rotulo={
              <>
                <span className="hidden lg:inline">SEGURE PARA REMOVER</span>
                <span className="lg:hidden">REMOVER</span>
              </>
            }
            rotuloFeito="REMOVIDO"
            descricao={`Segure para remover ${amigo.name}`}
            onConcluir={remover}
          />
        </>
      }
    />
  )
}
