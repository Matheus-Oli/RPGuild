import { useQueryClient } from '@tanstack/react-query'
import { BellRing } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import { Button } from '@/components/ui/button'
import { resolverTeste } from '@/features/fichas/rolagens/modo'
import { definicaoDoSistema } from '@/features/fichas/sistemas/registro'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import { useFicha, useFichas } from '@/lib/api/fichas'
import { isApiError } from '@/lib/api/problem'
import { chaveDoFeedDaBandeja, encerrarPedido } from '@/lib/api/rolagens'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { BANDEJA_LIVRE, bonusDoTeste } from './regras'
import { useEnviarPelaBandeja } from './useEnviarPelaBandeja'

interface CardDoPedidoProps {
  campanha: DetalheDaCampanha
  meuId: string | undefined
  /** A ficha aberta na tela, se for da pessoa: é com ela que o chamado responde. */
  fichaId?: string
}

/** Sistema sem catálogo: os testes saem só do `data`. */
const semCatalogo = () => undefined

/**
 * "O mestre pediu: <teste>", no topo da bandeja, para todos: os chamados com "aguardando" ou o
 * resultado. O chamado que ainda não rolou tem o botão com o próprio bônus (vale em qualquer modo
 * da mesa). O mestre vê a CD, ✓ ou ✗ de cada um e "Encerrar pedido". Some quando o pedido encerra.
 */
export function CardDoPedido({ campanha, meuId, fichaId }: CardDoPedidoProps) {
  const queryClient = useQueryClient()
  const mestre = campanha.role === 'gm'
  const pedido = (campanha.tray ?? BANDEJA_LIVRE).rollRequest
  const eu = pedido?.targets.find((t) => t.userId === meuId)
  const pendente = !!eu && !eu.roll

  // A ficha com que o chamado responde: a aberta na tela, se for dele; senão, a primeira dele.
  const fichas = useFichas(campanha.id)
  const minhas = (fichas.data ?? []).filter((f) => f.owner.userId === meuId)
  const minha = minhas.find((f) => f.id === fichaId) ?? minhas[0] ?? null
  const ficha = useFicha(pendente && minha ? minha.id : '')
  const def = definicaoDoSistema(campanha.system.slug)
  const lidos = useMemo(
    () => (def && ficha.data ? def.lerDados(ficha.data.data) : undefined),
    [def, ficha.data],
  )
  // O conteúdo do sistema (catálogo) que os bônus usam; o sistema da campanha não muda.
  const catalogo = (def?.useCatalogo ?? semCatalogo)(lidos)
  const teste = useMemo(() => {
    if (!def || lidos === undefined || !pedido) return null
    return (
      def
        .testes(lidos, catalogo)
        .find((t) => t.categoria === pedido.check.type && t.key === pedido.check.key) ?? null
    )
  }, [def, lidos, catalogo, pedido])
  const { enviar, rolando, erro, segundos, aguardando } = useEnviarPelaBandeja(campanha.id)
  const [encerrando, setEncerrando] = useState(false)

  if (!pedido || pedido.status !== 'open') return null

  const responder = () => {
    if (!teste || !minha) return
    const resolvido = resolverTeste(teste, 'normal')
    void enviar({
      characterId: minha.id,
      description: resolvido.descricao,
      formula: teste.formula,
      mode: resolvido.mode,
      visibility: 'public',
      check: { type: pedido.check.type, key: pedido.check.key },
      rollRequestId: pedido.id,
    })
  }

  const encerrar = async () => {
    setEncerrando(true)
    try {
      await encerrarPedido(campanha.id, pedido.id)
      queryClient.setQueryData<DetalheDaCampanha>(chaveDaCampanha(campanha.id), (c) =>
        c?.tray?.rollRequest?.id === pedido.id
          ? { ...c, tray: { ...c.tray, rollRequest: null } }
          : c,
      )
      void queryClient.invalidateQueries({ queryKey: chaveDoFeedDaBandeja(campanha.id) })
    } catch (e) {
      // Encerrado no meio (todos rolaram, outra aba): só busca de novo.
      avisar(
        isApiError(e) && (e.status === 404 || e.status === 409)
          ? 'Este pedido já foi encerrado.'
          : 'Não foi possível encerrar o pedido. Tente de novo.',
        'erro',
      )
      void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanha.id), exact: true })
    } finally {
      setEncerrando(false)
    }
  }

  const temCd = mestre && typeof pedido.dc === 'number'
  return (
    <section className="bj-ped" aria-label={`Pedido do mestre: ${pedido.check.label}`}>
      <div className="bj-ped-cab">
        <span className="bj-ped-ico" aria-hidden="true">
          <BellRing size={18} strokeWidth={1.8} />
        </span>
        <div>
          <small>{pedido.blind ? 'O mestre pediu um teste cego' : 'O mestre pediu'}</small>
          <b>{pedido.check.label}</b>
        </div>
        {temCd && (
          <span className="bj-ped-cd num" title="Só você vê a CD">
            CD {pedido.dc}
          </span>
        )}
      </div>
      <ul className="bj-ped-l" aria-live="polite" aria-label="Quem foi chamado">
        {pedido.targets.map((t) => {
          const feito = !!t.roll
          const resultado = temCd && feito ? (t.success ? 'passou' : 'falhou') : null
          return (
            <li key={t.userId} className={cn(feito ? 'feito' : 'espera', resultado)}>
              <Avatar nome={t.name} url={t.avatarUrl} className="bj-ped-av" />
              <span className="bj-ped-n">
                {t.name}
                {t.userId === meuId && ' (você)'}
              </span>
              <span className="bj-ped-r num">
                {feito ? (t.roll?.total ?? (pedido.blind ? 'escondido' : '?')) : 'aguardando'}
                {resultado && (
                  <span aria-label={resultado === 'passou' ? ', passou' : ', falhou'}>
                    {resultado === 'passou' ? ' ✓' : ' ✗'}
                  </span>
                )}
              </span>
            </li>
          )
        })}
      </ul>

      {pendente && pedido.blind && (
        <p className="bj-vazio">
          Teste cego: só você vê o resultado. Você pode revelar depois, no histórico.
        </p>
      )}
      {pendente &&
        (!minha ? (
          <p className="bj-vazio">Você precisa de uma ficha nesta campanha para responder.</p>
        ) : (
          <Button
            type="button"
            className="bj-rolar"
            disabled={!teste || rolando || aguardando}
            onClick={responder}
          >
            {aguardando
              ? `AGUARDE ${segundos}s`
              : teste
                ? `ROLAR ${teste.label.toUpperCase()} (${bonusDoTeste(teste)})`
                : 'CARREGANDO A FICHA…'}
          </Button>
        ))}
      {erro && (
        <p className="bj-erro" role="alert">
          {erro}
        </p>
      )}
      {mestre && (
        <button
          type="button"
          className="bj-link bj-ped-fim"
          disabled={encerrando}
          onClick={() => void encerrar()}
        >
          Encerrar pedido
        </button>
      )}
    </section>
  )
}
