import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { useClocks } from '@/lib/api/clocks'
import { ListaDeClocks } from '../clocks/ListaDeClocks'
import { ModalDoClock } from '../clocks/ModalDoClock'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'

/**
 * Fabula Ultima: os Clocks da campanha (livro básico, p. 52 a 55), ao vivo para todos. Só o mestre
 * cria e mexe; o jogador vê os visíveis.
 */
export function SecaoClocks({
  detalhe,
  aberta,
  onAlternar,
}: {
  detalhe: DetalheDaCampanha
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
}) {
  const mestre = detalhe.role === 'gm'
  const clocks = useClocks(detalhe.id)
  const [criando, setCriando] = useState(false)
  const lista = clocks.data ?? []

  return (
    <Secao
      id="clocks"
      titulo="Relógios"
      aberta={aberta}
      onAlternar={onAlternar}
      info={lista.length ? lista.length : undefined}
      acoes={
        mestre && (
          <Button type="button" size="linha" onClick={() => setCriando(true)}>
            <Plus aria-hidden="true" size={15} strokeWidth={1.8} />
            NOVO RELÓGIO
          </Button>
        )
      }
    >
      {clocks.isPending && <p className="m-0 text-muted-foreground">Carregando…</p>}
      {clocks.isError && (
        <p className="m-0 text-muted-foreground">
          Não foi possível carregar os relógios.{' '}
          <button type="button" className="bj-link" onClick={() => void clocks.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {clocks.isSuccess && !lista.length && (
        <p className="m-0 text-muted-foreground">
          {mestre
            ? 'Nenhum relógio ainda. Crie um para acompanhar um objetivo ou um perigo da cena: todos veem ele mudar na hora.'
            : 'Nenhum relógio à vista. Quando o mestre criar um, ele aparece aqui.'}
        </p>
      )}
      {lista.length > 0 && <ListaDeClocks campanhaId={detalhe.id} clocks={lista} mestre={mestre} />}
      {criando && (
        <ModalDoClock campanhaId={detalhe.id} clock={null} onFechar={() => setCriando(false)} />
      )}
    </Secao>
  )
}
