import { Escolha } from '@/components/comum/Escolha'
import type { Criacao, ParteDaCriacao, TipoDeCriacao } from '@/lib/api/homebrew'
import { useFichaAberta } from '../contexto'
import { opcoesDaCampanha, remendoDasPartes, useHomebrewDaCampanha } from '../homebrew'
import { useEdicao } from './edicao'

/**
 * "Arma da campanha…": as criações do mestre para pôr na ficha, ao lado dos outros botões de
 * adicionar. Some quando não há nenhuma ou quando quem vê não pode editar.
 */
export function DaCampanha({
  rotulo,
  tipos,
  partes,
}: {
  rotulo: string
  tipos: TipoDeCriacao[]
  /** O que a criação põe na ficha (o mesmo do "Dar para…"). */
  partes: (c: Criacao) => ParteDaCriacao[]
}) {
  const { ficha, mudarDados } = useFichaAberta<object>()
  const editavel = useEdicao()
  const criacoes = useHomebrewDaCampanha(ficha.campaignId, ...tipos)
  if (!editavel || !criacoes.length) return null
  return (
    <Escolha
      rotulo={rotulo}
      acao
      compacta
      placeholder={`${rotulo}…`}
      valor=""
      opcoes={opcoesDaCampanha(criacoes).map((o) => ({ ...o, grupo: undefined }))}
      aoMudar={(id) => {
        const c = criacoes.find((x) => x.id === id)
        if (c) mudarDados((d) => remendoDasPartes(d, partes(c)))
      }}
    />
  )
}
