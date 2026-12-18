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
    return <p className="m-0 text-muted-foreground">Não foi possível carregar os Clocks.</p>
  if (!lista.length)
    return (
      <p className="m-0 text-muted-foreground">
        {mestre
          ? 'Nenhum Clock. Crie na seção Clocks da campanha.'
          : 'Nenhum Clock à vista. Quando o mestre criar um, ele aparece aqui.'}
      </p>
    )
  return <ListaDeClocks campanhaId={ficha.campaignId} clocks={lista} mestre={mestre} compacta />
}
