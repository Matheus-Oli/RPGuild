import { useQueryClient } from '@tanstack/react-query'
import { Ellipsis, Lock, LockOpen, Pencil, Plus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { MenuSuspenso } from '@/features/fichas/MenuSuspenso'
import { ModalDoMapaMental } from '@/features/mapa-mental/ModalDoMapaMental'
import { ModalExcluirMapa } from '@/features/mapa-mental/ModalExcluirMapa'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  apagarMapaMental,
  chaveDosMapasMentais,
  criarMapaMental,
  editarMapaMental,
  useMapasMentais,
  type MapaMentalNaLista,
} from '@/lib/api/mapasMentais'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'

/** O ⋯ do cartão: renomear, travar e excluir sem abrir o mapa. */
function AcoesDoMapa({
  campanhaId,
  mapa,
  mestre,
}: {
  campanhaId: string
  mapa: MapaMentalNaLista
  mestre: boolean
}) {
  const queryClient = useQueryClient()
  const botao = useRef<HTMLButtonElement>(null)
  const [menu, setMenu] = useState(false)
  const [renomeando, setRenomeando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)

  const recarregar = () =>
    queryClient.invalidateQueries({ queryKey: chaveDosMapasMentais(campanhaId), exact: true })

  const mudar = async (mudanca: { name?: string; locked?: boolean }) => {
    await editarMapaMental(campanhaId, mapa.id, mudanca)
    await recarregar()
  }

  /** O item do menu some ao ser escolhido: o foco volta para o ⋯, e o modal o devolve para lá. */
  const escolher = (acao: () => void) => () => {
    botao.current?.focus()
    acao()
  }

  const alternarTrava = () =>
    void mudar({ locked: !mapa.locked }).catch((e: unknown) => avisar(mensagemDoErro(e), 'erro'))

  return (
    <div className="mm-cartao-acoes">
      <button
        ref={botao}
        type="button"
        className="fx-mais"
        aria-label={`Opções do mapa ${mapa.name}`}
        aria-haspopup="menu"
        aria-expanded={menu}
        onClick={() => setMenu((m) => !m)}
      >
        <Ellipsis aria-hidden="true" size={18} strokeWidth={2} />
      </button>
      <MenuSuspenso
        aberto={menu}
        onFechar={() => setMenu(false)}
        aDireita
        rotulo={`Opções do mapa ${mapa.name}`}
      >
        <button type="button" role="menuitem" onClick={escolher(() => setRenomeando(true))}>
          <Pencil aria-hidden="true" size={16} strokeWidth={1.8} /> Renomear
        </button>
        {mestre && (
          <>
            <button type="button" role="menuitem" onClick={escolher(alternarTrava)}>
              {mapa.locked ? (
                <LockOpen aria-hidden="true" size={16} strokeWidth={1.8} />
              ) : (
                <Lock aria-hidden="true" size={16} strokeWidth={1.8} />
              )}
              {mapa.locked ? 'Deixar os jogadores editarem' : 'Travar para os jogadores'}
            </button>
            <button
              type="button"
              role="menuitem"
              className="perigo"
              onClick={escolher(() => setExcluindo(true))}
            >
              <Trash2 aria-hidden="true" size={16} strokeWidth={1.8} /> Excluir mapa
            </button>
          </>
        )}
      </MenuSuspenso>
      {renomeando && (
        <ModalDoMapaMental
          nomeAtual={mapa.name}
          aoSalvar={(name) => mudar({ name })}
          onFechar={() => setRenomeando(false)}
        />
      )}
      <ModalExcluirMapa
        aberto={excluindo}
        onFechar={() => setExcluindo(false)}
        nome={mapa.name}
        onConfirmar={async () => {
          await apagarMapaMental(campanhaId, mapa.id)
          await recarregar()
        }}
      />
    </div>
  )
}

function Cartao({
  campanhaId,
  mapa,
  mestre,
}: {
  campanhaId: string
  mapa: MapaMentalNaLista
  mestre: boolean
}) {
  // Num mapa travado, o jogador só lê: nem o nome ele muda.
  const comAcoes = mestre || !mapa.locked
  const itens = mapa.nodeCount
  return (
    <li className="relative">
      <Link
        to={`/campanhas/${campanhaId}/mapas-mentais/${mapa.id}`}
        className={cn('mm-cartao', comAcoes && 'com-acoes')}
      >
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
      {comAcoes && <AcoesDoMapa campanhaId={campanhaId} mapa={mapa} mestre={mestre} />}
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
            <Cartao key={m.id} campanhaId={detalhe.id} mapa={m} mestre={detalhe.role === 'gm'} />
          ))}
        </ul>
      )}
      {criando && <ModalDoMapaMental aoSalvar={criar} onFechar={() => setCriando(false)} />}
    </Secao>
  )
}
