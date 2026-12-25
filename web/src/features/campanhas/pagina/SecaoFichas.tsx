import { ChevronRight, Plus } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useCelular } from '@/lib/useCelular'
import { ModalNovaFicha } from '@/features/fichas/ModalNovaFicha'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { useFichas, useProntos, type FichaDaLista } from '@/lib/api/fichas'
import { iniciais } from '@/lib/pessoas'
import { cn } from '@/lib/utils'
import { bateComABusca } from '../regras'
import { Abas, CampoDeBusca } from './Abas'
import { moverLuz } from './luz'
import { ProntosDaMesa } from './ProntosDaMesa'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'

/** O Bestiário pronto do Fabula Ultima (passo 19): carrega só quando o mestre abre. */
const Bestiario = lazy(() =>
  import('@/features/fichas/sistemas/fu/bestiario/Bestiario').then((m) => ({
    default: m.Bestiario,
  })),
)

type AbaDeFichas = 'minhas' | 'outras' | 'prontos'

function CartaoDaFicha({
  ficha,
  campanhaId,
  dono,
}: {
  ficha: FichaDaLista
  campanhaId: string
  /** "Você" nas minhas; nas outras, o jogador com o rótulo. */
  dono: 'eu' | 'jogador'
}) {
  return (
    <Link
      to={`/campanhas/${campanhaId}/fichas/${ficha.id}`}
      className="fx"
      onPointerMove={moverLuz}
    >
      <span aria-hidden="true" className={cn('fx-av', ficha.isNpc && 'npc')}>
        {ficha.portraitUrl ? (
          <img src={ficha.portraitUrl} alt="" className="size-full object-cover" />
        ) : (
          iniciais(ficha.name)
        )}
      </span>
      <span className="flex min-w-0 flex-col items-start gap-1 leading-6">
        <b className="max-w-full truncate text-lg">{ficha.name}</b>
        {(ficha.isNpc || ficha.isReady) && (
          <span className="fx-selo">{ficha.isReady ? 'Personagem pronto' : 'Ficha de NPC'}</span>
        )}
      </span>
      <span className="fx-dono">
        <span className="leading-5">
          {dono === 'jogador' && (
            <span className="block text-xs font-semibold tracking-[0.14em] text-muted-foreground">
              JOGADOR
            </span>
          )}
          <span className="font-semibold">{dono === 'eu' ? 'Você' : ficha.owner.name}</span>
        </span>
      </span>
      <span className="fx-seta">
        <ChevronRight aria-hidden="true" size={20} strokeWidth={1.8} />
      </span>
    </Link>
  )
}

interface SecaoFichasProps {
  detalhe: DetalheDaCampanha
  meuId: string | undefined
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
}

/**
 * Fichas da campanha. O mestre vê "Minhas fichas" (os NPCs), "Outras fichas" (as dos jogadores) e
 * "Para os jogadores" (os personagens prontos); o jogador, as dele e, se o mestre deixou alguma, as
 * "Prontas para usar". As outras fichas são privadas.
 */
export function SecaoFichas({ detalhe, meuId, aberta, onAlternar }: SecaoFichasProps) {
  const mestre = detalhe.role === 'gm'
  const fichas = useFichas(detalhe.id)
  const prontos = useProntos(detalhe.id)
  const [abaEscolhida, setAba] = useState<AbaDeFichas>('minhas')
  const [busca, setBusca] = useState('')
  const [criando, setCriando] = useState<'ficha' | 'pronto' | null>(null)
  const [bestiario, setBestiario] = useState(false)
  const temBestiario = mestre && detalhe.system.slug === 'fu'
  const celular = useCelular()
  // No celular o campo divide a linha com o Bestiário, e o texto comprido seria cortado.
  const dica =
    temBestiario && celular
      ? 'Filtrar'
      : mestre
        ? 'Filtrar por nome ou jogador'
        : 'Filtrar por nome'

  const todas = fichas.data ?? []
  const minhas = mestre ? todas.filter((f) => f.owner.userId === meuId && !f.isReady) : todas
  const outras = mestre ? todas.filter((f) => f.owner.userId !== meuId) : []
  const osProntos = prontos.data ?? []
  // A aba do jogador só existe enquanto houver um personagem pronto para ele ver.
  const temProntos = mestre || osProntos.length > 0
  const aba = abaEscolhida === 'prontos' && !temProntos ? 'minhas' : abaEscolhida
  const naAba = mestre && aba === 'outras' ? outras : minhas
  const termo = busca.trim()
  const visiveis = naAba.filter(
    (f) =>
      !termo ||
      bateComABusca({ name: f.name, nick: f.owner.nick }, termo) ||
      bateComABusca(f.owner, termo),
  )
  const prontosVisiveis = osProntos.filter(
    (p) =>
      !termo ||
      bateComABusca({ name: p.name, nick: p.takenBy?.nick ?? '' }, termo) ||
      (!!p.takenBy && bateComABusca(p.takenBy, termo)),
  )
  const naAbaDeMinhas = aba === 'minhas'
  const lista = aba === 'prontos' ? prontos : fichas

  return (
    <Secao id="fichas" titulo="Fichas" aberta={aberta} onAlternar={onAlternar}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {temProntos ? (
          <Abas
            rotulo="Filtrar fichas"
            abas={[
              { id: 'minhas', rotulo: 'Minhas fichas', contagem: minhas.length },
              ...(mestre
                ? [{ id: 'outras' as const, rotulo: 'Outras fichas', contagem: outras.length }]
                : []),
              {
                id: 'prontos',
                rotulo: mestre ? 'Para os jogadores' : 'Prontas para usar',
                contagem: osProntos.length,
              },
            ]}
            atual={aba}
            onTrocar={setAba}
          />
        ) : (
          <span />
        )}
        <div className="flex min-w-0 items-center gap-2 max-lg:w-full">
          <CampoDeBusca
            id="fx-busca"
            className="min-w-0 lg:w-80"
            rotulo="Filtrar fichas"
            placeholder={dica}
            valor={busca}
            onMudar={setBusca}
          />
          {temBestiario && (
            <Button
              type="button"
              className="shrink-0 max-sm:px-4"
              aria-haspopup="dialog"
              onClick={() => setBestiario(true)}
            >
              Bestiário
            </Button>
          )}
        </div>
      </div>

      {lista.isError && !lista.data && (
        <p className="m-0 text-muted-foreground">
          Não foi possível carregar as fichas. Tente de novo.
        </p>
      )}
      {aba === 'prontos' && prontos.data && (
        <ProntosDaMesa
          campanha={detalhe}
          meuId={meuId}
          todos={osProntos}
          visiveis={prontosVisiveis}
          aoCriar={mestre && !termo ? () => setCriando('pronto') : undefined}
        />
      )}
      {aba !== 'prontos' && fichas.data && (
        <div
          key={`${aba}-${termo}`}
          className="fx-lista grid grid-cols-[repeat(auto-fill,minmax(420px,1fr))] gap-3 max-lg:grid-cols-1"
        >
          {visiveis.map((f) => (
            <CartaoDaFicha
              key={f.id}
              ficha={f}
              campanhaId={detalhe.id}
              dono={naAbaDeMinhas ? 'eu' : 'jogador'}
            />
          ))}
          {naAbaDeMinhas && !termo && (
            <button
              type="button"
              className="fx-novo"
              aria-haspopup="dialog"
              onClick={() => setCriando('ficha')}
            >
              <span className="fx-novo-ico">
                <Plus aria-hidden="true" size={22} strokeWidth={1.6} />
              </span>
              <span className="leading-[22px]">
                <b>Nova ficha</b>
                <br />
                <span className="text-[15px] text-muted-foreground">
                  {mestre ? 'NPC ou personagem pronto' : 'Criar ficha'}
                </span>
              </span>
            </button>
          )}
        </div>
      )}
      {lista.data && (aba === 'prontos' ? prontosVisiveis : visiveis).length === 0 && termo && (
        <div className="cartao border-dashed px-5 py-8 text-center text-muted-foreground">
          <b className="text-tinta">Nenhuma ficha encontrada</b>
          <br />
          Nada bate com “{termo}” nesta aba.
        </div>
      )}
      <ModalNovaFicha
        campanha={detalhe}
        aberto={criando !== null}
        pronto={criando === 'pronto'}
        onFechar={() => setCriando(null)}
      />
      {temBestiario && bestiario && (
        <Suspense fallback={null}>
          <Bestiario campanha={detalhe} aberto onFechar={() => setBestiario(false)} />
        </Suspense>
      )}
    </Secao>
  )
}
