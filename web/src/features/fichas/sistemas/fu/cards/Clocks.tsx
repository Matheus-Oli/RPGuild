import { FaixaDeClocks } from '@/features/campanhas/clocks/FaixaDeClocks'
import { ListaDeClocks } from '@/features/campanhas/clocks/ListaDeClocks'
import { useClocks } from '@/lib/api/clocks'
import { useFu } from '../useFu'

/**
 * Os Clocks da campanha na ficha, ao vivo: o jogador só vê (os visíveis); o mestre também preenche
 * e apaga seções daqui. Criar fica na página da campanha.
 */
export function Clocks() {
  const { ficha, mestre } = useFu()
  const clocks = useClocks(ficha.campaignId)
  const lista = clocks.data ?? []
  if (clocks.isPending) return <p className="m-0 text-muted-foreground">Carregando…</p>
  if (clocks.isError)
    return <p className="m-0 text-muted-foreground">Não foi possível carregar os relógios.</p>
  if (!lista.length)
    return (
      <p className="m-0 text-muted-foreground">
        {mestre
          ? 'Nenhum relógio. Crie na seção Relógios da campanha.'
          : 'Nenhum relógio à vista. Quando o mestre criar um, ele aparece aqui.'}
      </p>
    )
  return <ListaDeClocks campanhaId={ficha.campaignId} clocks={lista} mestre={mestre} compacta />
}

/** Os mesmos Clocks na faixa que fica à vista ao rolar a ficha. */
export function FaixaDoTopo() {
  const { ficha } = useFu()
  return <FaixaDeClocks campanhaId={ficha.campaignId} />
}
