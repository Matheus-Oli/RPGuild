import { Lock, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { ModalDoMapaMental } from '@/features/mapa-mental/ModalDoMapaMental'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { criarMapaMental, useMapasMentais, type MapaMentalNaLista } from '@/lib/api/mapasMentais'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'

function Cartao({ campanhaId, mapa }: { campanhaId: string; mapa: MapaMentalNaLista }) {
  const itens = mapa.nodeCount
  return (
    <li>
      <Link to={`/campanhas/${campanhaId}/mapas-mentais/${mapa.id}`} className="mm-cartao">
        <span className="mm-cartao-nome">
          {mapa.name}
          {mapa.locked && (
            <Lock
              role="img"
              aria-label="Travado pelo mestre"
              size={15}
              strokeWidth={1.8}
              className="flex-none"
            />
          )}
        </span>
        {mapa.branches.length > 0 ? (
          <span className="mm-ramos">
            {mapa.branches.map((ramo, i) => (
              <span key={i} className="mm-ramo">
                {ramo}
              </span>
            ))}
          </span>
        ) : (
          <span className="text-muted-foreground">
            {itens > 1 ? 'Só desenhos por enquanto.' : 'Ainda vazio. Abra para começar.'}
          </span>
        )}
        {mapa.branches.length > 0 && (
          <span className="mt-auto text-[15px] leading-5 text-muted-foreground tabular-nums">
            {itens} {itens === 1 ? 'item' : 'itens'}
          </span>
        )}
      </Link>
    </li>
  )
}

/** Os mapas mentais que a mesa monta junto. Qualquer um cria; cada um abre em tela cheia. */
export function SecaoMapasMentais({
  detalhe,
  aberta,
  onAlternar,
}: {
  detalhe: DetalheDaCampanha
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
}) {
  const navigate = useNavigate()
  const mapas = useMapasMentais(detalhe.id)
  const [criando, setCriando] = useState(false)
  const lista = mapas.data ?? []

  const criar = async (nome: string) => {
    const novo = await criarMapaMental(detalhe.id, nome)
    void navigate(`/campanhas/${detalhe.id}/mapas-mentais/${novo.id}`)
  }

  return (
    <Secao
      id="mapas-mentais"
      titulo="Mapas mentais"
      aberta={aberta}
      onAlternar={onAlternar}
      info={lista.length ? lista.length : undefined}
      acoes={
        <Button type="button" size="linha" onClick={() => setCriando(true)}>
          <Plus aria-hidden="true" size={15} strokeWidth={1.8} />
          NOVO MAPA MENTAL
        </Button>
      }
    >
      {mapas.isPending && <p className="m-0 text-muted-foreground">Carregando…</p>}
      {mapas.isError && (
        <p className="m-0 text-muted-foreground">
          Não foi possível carregar os mapas mentais.{' '}
          <button type="button" className="bj-link" onClick={() => void mapas.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {mapas.isSuccess && !lista.length && (
        <p className="m-0 text-muted-foreground">
          Nenhum mapa mental ainda. Crie um para juntar pistas, facções e ideias: todos da mesa
          editam juntos.
        </p>
      )}
      {lista.length > 0 && (
        <ul className="mm-lista">
          {lista.map((m) => (
            <Cartao key={m.id} campanhaId={detalhe.id} mapa={m} />
          ))}
        </ul>
      )}
      {criando && <ModalDoMapaMental aoSalvar={criar} onFechar={() => setCriando(false)} />}
    </Secao>
  )
}
