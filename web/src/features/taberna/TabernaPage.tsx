import { useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { Button } from '@/components/ui/button'
import {
  chaveDosPedidos,
  useAmigos,
  usePedidos,
  type PedidoEnviado,
  type Pedidos,
} from '@/lib/api/taberna'
import { avisar } from '@/lib/avisos'
import { LinkDeConvite } from '@/features/links-de-convite/LinkDeConvite'
import { FormDoPedido } from './FormDoPedido'
import { LinhaVazia } from './LinhaDaTaberna'
import { LinhaDeAmigo, LinhaEnviada, LinhaRecebida } from './Linhas'
import { SecaoRecolhivel } from './SecaoRecolhivel'

/** Os amigos abrem um pouco depois da página, para subirem um a um. */
const ABRIR_AMIGOS_MS = 900
/** Quanto tempo o pedido recém-enviado fica com o destaque de chegada. */
const CHEGADA_MS = 1700
const ERRO_DA_LISTA = 'Não foi possível carregar. Tente de novo.'

type Secao = 'recebidos' | 'enviados' | 'amigos'

export function TabernaPage() {
  const queryClient = useQueryClient()
  const amigos = useAmigos()
  const pedidos = usePedidos()
  const [formAberto, setFormAberto] = useState(false)
  const [abertas, setAbertas] = useState<Record<Secao, boolean>>({
    recebidos: true,
    enviados: true,
    amigos: false,
  })
  const [chegou, setChegou] = useState<string | null>(null)
  const fimDaChegada = useRef(0)

  useEffect(() => {
    const t = window.setTimeout(() => setAbertas((a) => ({ ...a, amigos: true })), ABRIR_AMIGOS_MS)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => () => window.clearTimeout(fimDaChegada.current), [])

  const alternar = (secao: Secao) => () => setAbertas((a) => ({ ...a, [secao]: !a[secao] }))

  const aoEnviar = (pedido: PedidoEnviado) => {
    setFormAberto(false)
    setAbertas((a) => ({ ...a, enviados: true }))
    queryClient.setQueryData<Pedidos>(chaveDosPedidos, (p) =>
      p ? { ...p, sent: [pedido, ...p.sent.filter((s) => s.id !== pedido.id)] } : p,
    )
    void queryClient.invalidateQueries({ queryKey: chaveDosPedidos })
    setChegou(pedido.id)
    window.clearTimeout(fimDaChegada.current)
    fimDaChegada.current = window.setTimeout(() => setChegou(null), CHEGADA_MS)
    avisar(`Pedido de amizade enviado para @${pedido.to.nick}.`)
  }

  const recebidos = pedidos.data?.received
  const enviados = pedidos.data?.sent
  const listaDeAmigos = amigos.data

  return (
    <Pagina>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6 border-b pb-6">
        <div className="flex flex-col gap-2">
          <TituloDaPagina>Taberna</TituloDaPagina>
          <p className="m-0 max-w-[640px] text-muted-foreground">
            Na taberna é onde você faz novas conexões ou remove alguém da sua lista.
          </p>
        </div>
        <Button type="button" onClick={() => setFormAberto(true)}>
          <Plus aria-hidden="true" size={18} strokeWidth={1.6} /> ENVIAR SOLICITAÇÃO
        </Button>
      </div>

      <FormDoPedido
        aberto={formAberto}
        onFechar={() => setFormAberto(false)}
        onEnviado={aoEnviar}
      />

      <section
        aria-labelledby="tb-link"
        className="mb-8 flex flex-col gap-2.5 rounded-[18px] border bg-papiro p-6 max-lg:p-[18px]"
      >
        <h2 id="tb-link" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          Seu link de amizade
        </h2>
        <LinkDeConvite />
      </section>

      <div className="mb-8 grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-7 lg:mb-10 lg:gap-6">
        <SecaoRecolhivel
          id="lista-recebidos"
          titulo="Pedidos recebidos"
          total={recebidos?.length}
          aberta={abertas.recebidos}
          onAlternar={alternar('recebidos')}
          atraso={80}
        >
          {pedidos.isError && !recebidos && <LinhaVazia>{ERRO_DA_LISTA}</LinhaVazia>}
          {recebidos?.map((p) => (
            <LinhaRecebida key={p.id} pedido={p} />
          ))}
          {recebidos?.length === 0 && <LinhaVazia>Nenhum pedido novo.</LinhaVazia>}
        </SecaoRecolhivel>
        <SecaoRecolhivel
          id="lista-enviados"
          titulo="Pedidos enviados"
          total={enviados?.length}
          aberta={abertas.enviados}
          onAlternar={alternar('enviados')}
          atraso={160}
        >
          {pedidos.isError && !enviados && <LinhaVazia>{ERRO_DA_LISTA}</LinhaVazia>}
          {enviados?.map((p) => (
            <LinhaEnviada key={p.id} pedido={p} chegou={p.id === chegou} />
          ))}
          {enviados?.length === 0 && <LinhaVazia>Nenhum pedido aguardando resposta.</LinhaVazia>}
        </SecaoRecolhivel>
      </div>

      <SecaoRecolhivel
        id="lista-amigos"
        titulo="Amigos"
        total={listaDeAmigos?.length}
        aberta={abertas.amigos}
        onAlternar={alternar('amigos')}
        atraso={240}
      >
        {amigos.isError && !listaDeAmigos && <LinhaVazia>{ERRO_DA_LISTA}</LinhaVazia>}
        {listaDeAmigos?.map((a, i) => (
          <LinhaDeAmigo key={a.userId} amigo={a} atraso={abertas.amigos ? 120 + i * 90 : 0} />
        ))}
        {listaDeAmigos?.length === 0 && (
          <LinhaVazia>
            Você ainda não tem amigos na Taberna. Envie uma solicitação para começar.
          </LinhaVazia>
        )}
      </SecaoRecolhivel>
    </Pagina>
  )
}
