import { useQueryClient } from '@tanstack/react-query'
import { Maximize2, MapPin, Minus, Plus, X } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { useFichas, type FichaDaLista } from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  chaveDoMapa,
  colocarAlfinete,
  removerAlfinete,
  type Alfinete,
  type MapaDaCampanha,
} from '@/lib/api/mapa'
import { avisar } from '@/lib/avisos'
import { iniciais } from '@/lib/pessoas'
import { cn } from '@/lib/utils'
import { AlfineteNoMapa } from './AlfineteNoMapa'
import { useMapaLivre } from './useMapaLivre'
import { useZoomDoMapa } from './useZoomDoMapa'

export interface MapaComAlfinetesProps {
  detalhe: DetalheDaCampanha
  mapa: MapaDaCampanha & { imageUrl: string }
  meuId: string | undefined
  /**
   * No PC, a imagem cabe inteira na moldura (que ocupa o lugar que tiver), a roda do mouse amplia e
   * arrastar move o mapa. Sem isto, a imagem tem a largura da página e o zoom é só do celular.
   */
  livre?: boolean
}

/** Quanto tempo o alfinete recém-colocado fica com a animação de "espetar". */
const DURACAO_DO_ESPETAR = 700

/**
 * O mapa com os alfinetes: `acoes` (COLOCAR ALFINETE / CANCELAR) e `corpo` (a imagem, o zoom e a
 * escolha do personagem). Vai na seção da página da campanha e na janela da ficha.
 */
export function useMapaComAlfinetes({
  detalhe,
  mapa,
  meuId,
  livre = false,
}: MapaComAlfinetesProps) {
  const queryClient = useQueryClient()
  const chave = chaveDoMapa(detalhe.id)
  const fichas = useFichas(detalhe.id)
  const moldura = useRef<HTMLDivElement>(null)
  const palco = useRef<HTMLDivElement>(null)
  const zoomDoCelular = useZoomDoMapa(moldura)
  const mapaLivre = useMapaLivre(moldura, livre)
  const zoom = livre ? mapaLivre : zoomDoCelular
  const [colocando, setColocando] = useState(false)
  const [ponto, setPonto] = useState<{ x: number; y: number } | null>(null)
  const [aberto, setAberto] = useState<string | null>(null)
  const [novo, setNovo] = useState<string | null>(null)

  // O jogador coloca nas fichas dele; o mestre, nos NPCs dele.
  const minhas = (fichas.data ?? []).filter((f) => f.owner.userId === meuId)
  const comAlfinete = new Set(mapa.pins.map((p) => p.characterId))

  useEffect(() => {
    if (!novo) return
    const t = window.setTimeout(() => setNovo(null), DURACAO_DO_ESPETAR)
    return () => window.clearTimeout(t)
  }, [novo])

  const trocarAlfinete = (alfinete: Alfinete) =>
    queryClient.setQueryData<MapaDaCampanha>(
      chave,
      (m) =>
        m && {
          ...m,
          pins: m.pins.some((p) => p.characterId === alfinete.characterId)
            ? m.pins.map((p) => (p.characterId === alfinete.characterId ? alfinete : p))
            : [...m.pins, alfinete],
        },
    )

  const colocar = async (ficha: FichaDaLista, x: number, y: number) => {
    setPonto(null)
    setColocando(false)
    try {
      const alfinete = await colocarAlfinete(detalhe.id, ficha.id, x, y)
      trocarAlfinete(alfinete)
      setNovo(alfinete.characterId)
    } catch (e) {
      avisar(mensagemDoErro(e), 'erro')
      void queryClient.invalidateQueries({ queryKey: chave })
    }
  }

  // Otimista: o alfinete fica onde foi solto e volta se der erro.
  const mover = async (alfinete: Alfinete, x: number, y: number) => {
    trocarAlfinete({ ...alfinete, x, y })
    try {
      trocarAlfinete(await colocarAlfinete(detalhe.id, alfinete.characterId, x, y))
    } catch (e) {
      trocarAlfinete(alfinete)
      avisar(`Não foi possível mover o alfinete. ${mensagemDoErro(e)}`, 'erro')
    }
  }

  const remover = async (alfinete: Alfinete) => {
    setAberto(null)
    try {
      await removerAlfinete(detalhe.id, alfinete.characterId)
      queryClient.setQueryData<MapaDaCampanha>(
        chave,
        (m) => m && { ...m, pins: m.pins.filter((p) => p.characterId !== alfinete.characterId) },
      )
    } catch (e) {
      avisar(mensagemDoErro(e), 'erro')
    }
  }

  const aoClicarNoMapa = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest('.mp-pino') || mapaLivre.arrastou()) return
    setAberto(null)
    if (!colocando) return
    const caixa = palco.current?.getBoundingClientRect()
    if (!caixa) return
    const x = Math.min(1, Math.max(0, (e.clientX - caixa.left) / caixa.width))
    const y = Math.min(1, Math.max(0, (e.clientY - caixa.top) / caixa.height))
    // Uma ficha só: pula a escolha.
    if (minhas.length === 1) void colocar(minhas[0], x, y)
    else setPonto({ x, y })
  }

  const semFichas = fichas.isSuccess && minhas.length === 0
  const dicaSemFichas = 'Crie uma ficha para colocar um alfinete.'

  return {
    acoes: colocando ? (
      <Button type="button" size="linha" onClick={() => setColocando(false)}>
        <X aria-hidden="true" size={15} strokeWidth={1.8} /> CANCELAR
      </Button>
    ) : (
      <span title={semFichas ? dicaSemFichas : livre ? 'Colocar alfinete' : undefined}>
        <Button
          type="button"
          size="linha"
          disabled={!fichas.isSuccess || semFichas}
          aria-describedby={semFichas ? 'mp-dica-sem-fichas' : undefined}
          onClick={() => {
            setAberto(null)
            setColocando(true)
          }}
        >
          <MapPin aria-hidden="true" size={15} strokeWidth={1.8} />{' '}
          <span className="mp-rotulo">COLOCAR ALFINETE</span>
        </Button>
      </span>
    ),
    corpo: (
      <>
        {semFichas && (
          <span id="mp-dica-sem-fichas" className="text-[15px] text-muted-foreground">
            {dicaSemFichas}
          </span>
        )}
        {colocando && (
          <span role="status" className="mp-instrucao">
            Toque ou clique no lugar do mapa onde o alfinete vai ficar.
          </span>
        )}

        <div
          ref={moldura}
          className={cn(
            'mp-moldura',
            livre && 'livre',
            colocando && 'colocando',
            zoom.vista.escala > 1 && 'ampliada',
          )}
        >
          <div
            ref={palco}
            className="mp-palco"
            style={
              {
                ...(livre && mapaLivre.tamanho),
                transform: `translate(${zoom.vista.x}px, ${zoom.vista.y}px) scale(${zoom.vista.escala})`,
                '--mp-escala': zoom.vista.escala,
              } as CSSProperties
            }
            onClick={aoClicarNoMapa}
          >
            <img
              src={mapa.imageUrl}
              alt="Mapa da campanha"
              className="mp-imagem"
              draggable={false}
              onLoad={livre ? mapaLivre.aoCarregar : undefined}
            />
            {mapa.pins.map((alfinete) => (
              <AlfineteNoMapa
                key={alfinete.characterId}
                alfinete={alfinete}
                palco={palco}
                novo={novo === alfinete.characterId}
                aberto={aberto === alfinete.characterId}
                onAlternar={() =>
                  setAberto((a) => (a === alfinete.characterId ? null : alfinete.characterId))
                }
                onSoltar={(x, y) => void mover(alfinete, x, y)}
                onRemover={() => void remover(alfinete)}
              />
            ))}
          </div>

          <div className={cn('mp-zoom', !livre && 'lg:hidden')}>
            <button
              type="button"
              aria-label="Ampliar o mapa"
              disabled={zoom.noMaximo}
              onClick={zoom.ampliar}
            >
              <Plus aria-hidden="true" size={18} strokeWidth={2} />
            </button>
            <button
              type="button"
              aria-label="Reduzir o mapa"
              disabled={zoom.noMinimo}
              onClick={zoom.reduzir}
            >
              <Minus aria-hidden="true" size={18} strokeWidth={2} />
            </button>
            <button
              type="button"
              aria-label="Ver o mapa inteiro"
              disabled={zoom.noMinimo}
              onClick={zoom.inteiro}
            >
              <Maximize2 aria-hidden="true" size={16} strokeWidth={2} />
            </button>
          </div>
        </div>

        <Modal
          aberto={ponto !== null}
          onFechar={() => setPonto(null)}
          rotuloId="mp-escolher-titulo"
          folha
          className="max-w-[440px] gap-3.5 overflow-y-auto overscroll-contain p-7 max-lg:p-5"
        >
          <h2 id="mp-escolher-titulo" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            Qual personagem fica aqui?
          </h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {minhas.map((ficha) => (
              <li key={ficha.id}>
                <button
                  type="button"
                  className="mp-escolha"
                  onClick={() => ponto && void colocar(ficha, ponto.x, ponto.y)}
                >
                  <span className="mp-escolha-retrato" aria-hidden="true">
                    {ficha.portraitUrl ? (
                      <img src={ficha.portraitUrl} alt="" />
                    ) : (
                      iniciais(ficha.name)
                    )}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{ficha.name}</span>
                  {comAlfinete.has(ficha.id) && (
                    <span className="text-[13px] text-muted-foreground">mover para cá</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          <div className="flex justify-end">
            <Button type="button" onClick={() => setPonto(null)} data-autofoco>
              CANCELAR
            </Button>
          </div>
        </Modal>
      </>
    ),
  }
}
