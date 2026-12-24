import { siglaDoSistema } from '@/features/campanhas/textos'
import { useTextoQueCabe } from '@/features/fichas/componentes/useTextoQueCabe'
import { useEstatisticasDeRolagem, type EstatisticaDoSistema } from '@/lib/api/estatisticas'

/** Como cada sistema chama os extremos: [críticos, falhas críticas]. */
const NOMES: Record<string, [string, string]> = {
  dnd2024: ['20 natural', '1 natural'],
  coc: ['Críticos', 'Desastres'],
}
const NOMES_PADRAO: [string, string] = ['Críticos', 'Falhas críticas']

const numero = (n: number) => n.toLocaleString('pt-BR')

function Numero({ rotulo, valor }: { rotulo: string; valor: number | null }) {
  const valorRef = useTextoQueCabe<HTMLElement>()
  return (
    <div className="flex min-w-0 flex-col-reverse justify-end px-2 text-center first:pl-0 last:pr-0">
      <dt className="text-[15px] leading-5 text-muted-foreground">{rotulo}</dt>
      <dd
        ref={valorRef}
        className="m-0 text-[28px] leading-9 font-bold num lg:text-[34px] lg:leading-11"
      >
        {valor === null ? '–' : numero(valor)}
      </dd>
    </div>
  )
}

function DoSistema({ linha }: { linha: EstatisticaDoSistema }) {
  const [criticos, falhas] = NOMES[linha.system.slug] ?? NOMES_PADRAO
  const partes: [string, number][] = [
    ['Rolagens', linha.total],
    [criticos, linha.criticals],
    [falhas, linha.fumbles],
  ]
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-0.5 border-t py-2.5 last:pb-0">
      <b className="font-semibold">{siglaDoSistema(linha.system)}</b>
      <span className="flex flex-wrap gap-x-4 text-[16px] text-muted-foreground">
        {partes.map(([nome, n]) => (
          <span key={nome} className="whitespace-nowrap">
            {nome}: <b className="font-semibold text-tinta num">{numero(n)}</b>
          </span>
        ))}
      </span>
    </li>
  )
}

/**
 * Quantas rolagens a pessoa já fez, somadas e por sistema. No perfil de outra pessoa, some enquanto
 * ela não tiver nenhuma. Se a busca falhar (ou a API no ar ainda não tiver a rota), não aparece.
 */
export function EstatisticasDeRolagem({ nick, meu }: { nick: string; meu?: boolean }) {
  const { data, isError } = useEstatisticasDeRolagem(nick)
  if (isError || (!meu && !data?.length)) return null

  const somar = (campo: 'total' | 'criticals' | 'fumbles') =>
    data ? data.reduce((soma, s) => soma + s[campo], 0) : null

  return (
    <section
      aria-labelledby="pf-rolagens"
      data-tour="perfil-rolagens"
      className="flex flex-col gap-4 rounded-[18px] border bg-papiro p-5 lg:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="pf-rolagens" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          Rolagens
        </h2>
        {meu && (
          <span className="text-[15px] leading-5 text-muted-foreground">
            {data?.length === 0
              ? 'Role os dados numa campanha e a contagem começa aqui.'
              : 'Contagem desde dezembro de 2026. As escondidas só entram depois de reveladas.'}
          </span>
        )}
      </div>
      <dl className="m-0 grid grid-cols-3 divide-x">
        <Numero rotulo="Rolagens" valor={somar('total')} />
        <Numero rotulo="Críticos" valor={somar('criticals')} />
        <Numero rotulo="Falhas críticas" valor={somar('fumbles')} />
      </dl>
      {!!data?.length && (
        <ul className="m-0 flex list-none flex-col p-0">
          {data.map((linha) => (
            <DoSistema key={linha.system.slug} linha={linha} />
          ))}
        </ul>
      )}
    </section>
  )
}
