import { Check } from 'lucide-react'
import { useEffect, useRef, type CSSProperties } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { useAcoesDasNotificacoes, useNaoLidas, useNotificacoes } from '@/lib/api/notificacoes'
import type { Notificacao } from '@/lib/tempo-real/sininho'
import { cn } from '@/lib/utils'
import { ItemDaNotificacao } from './ItemDaNotificacao'

interface PainelDeNotificacoesProps {
  aberto: boolean
  /** Já abriu alguma vez: daí em diante a lista fica buscada (e em dia pelo tempo real). */
  carregar: boolean
  /** No celular, o painel se alinha mais para a direita (o sino fica antes do menu). */
  celular?: boolean
  fechar: () => void
}

/** O painel do sininho: só as não lidas, as mais novas primeiro, de 20 em 20. */
export function PainelDeNotificacoes({
  aberto,
  carregar,
  celular = false,
  fechar,
}: PainelDeNotificacoesProps) {
  const naoLidas = useNaoLidas()
  const lista = useNotificacoes(carregar)
  const { ler, lerTodas, apagar } = useAcoesDasNotificacoes()
  const itens = lista.data?.pages.flatMap((p) => p.items) ?? []
  const vazia = lista.isSuccess && itens.length === 0 && !lista.hasNextPage

  const rolagem = useRef<HTMLDivElement>(null)
  const fim = useRef<HTMLLIElement>(null)
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = lista

  // Rolou até o fim: busca a próxima página.
  useEffect(() => {
    const alvo = fim.current
    if (!aberto || !alvo || !hasNextPage) return
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada?.isIntersecting && !isFetchingNextPage) void fetchNextPage()
      },
      { root: rolagem.current, rootMargin: '0px 0px 80px 0px' },
    )
    observador.observe(alvo)
    return () => observador.disconnect()
  }, [aberto, hasNextPage, isFetchingNextPage, fetchNextPage])

  const abrirAviso = (notificacao: Notificacao, temLink: boolean) => {
    ler(notificacao)
    if (temLink) fechar()
  }

  return (
    <div
      className={cn('np', aberto && 'aberta')}
      role="dialog"
      aria-label="Notificações"
      aria-hidden={!aberto}
      inert={!aberto}
      style={{ '--np-dir': celular ? '-52px' : '-10px' } as CSSProperties}
    >
      <div className="flex items-center gap-2.5 px-5 pt-[18px] pb-1">
        <span className="font-display text-lg font-bold text-tinta">Notificações</span>
        {naoLidas > 0 && (
          <span className="h-[22px] rounded-full bg-vinho px-[9px] text-xs leading-[22px] font-bold text-papiro tabular-nums">
            {naoLidas} {naoLidas === 1 ? 'nova' : 'novas'}
          </span>
        )}
      </div>
      <div className="flex items-center justify-end px-5 pb-3">
        <button
          type="button"
          onClick={lerTodas}
          disabled={naoLidas === 0 && itens.length === 0}
          className="np-link"
        >
          <Check aria-hidden="true" size={15} strokeWidth={2.2} />
          Marcar todas como lidas
        </button>
      </div>

      <AreaDeRolagem
        ref={rolagem}
        rotulo="Lista de notificações"
        className="border-t border-[rgb(var(--tinta-rgb)/0.12)]"
      >
        <ul className="m-0 list-none p-1.5">
          {itens.map((n, i) => (
            <ItemDaNotificacao
              key={n.id}
              notificacao={n}
              indice={i}
              aoLer={abrirAviso}
              aoApagar={apagar}
            />
          ))}

          {lista.isPending && carregar && (
            <li className="px-5 py-9 text-center text-[rgb(var(--tinta-rgb)/0.72)]">Carregando…</li>
          )}

          {lista.isError && !lista.data && (
            <li className="flex flex-col items-center gap-2 px-5 py-9 text-center text-[rgb(var(--tinta-rgb)/0.72)]">
              Não deu para carregar as notificações.
              <button type="button" className="np-link" onClick={() => void lista.refetch()}>
                Tentar de novo
              </button>
            </li>
          )}

          {vazia && (
            <li className="flex flex-col items-center gap-2 px-5 py-9 text-center text-[rgb(var(--tinta-rgb)/0.72)]">
              <span className="flex size-11 items-center justify-center rounded-full bg-[rgb(var(--azul-escuro-rgb)/0.12)] text-azul-escuro">
                <Check aria-hidden="true" size={22} strokeWidth={2.2} />
              </span>
              <span className="font-semibold text-tinta">Tudo em dia!</span>
              <span className="text-[15px]">Nenhuma notificação nova.</span>
            </li>
          )}

          {hasNextPage && (
            <li ref={fim} className="flex justify-center py-2">
              <button
                type="button"
                className="np-link"
                disabled={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
              >
                {isFetchingNextPage ? 'Carregando…' : 'Carregar mais'}
              </button>
            </li>
          )}
        </ul>
      </AreaDeRolagem>

      <div className="border-t border-[rgb(var(--tinta-rgb)/0.12)] px-5 py-3 text-sm text-[rgb(var(--tinta-rgb)/0.65)]">
        Arraste uma notificação para a esquerda para removê-la.
      </div>
    </div>
  )
}
