import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { useBandejaEscolhida } from '@/components/comum/bandejaDeDados'
import { Dados3D, type Dados3DHandle } from '@/components/comum/Dados3D'
import { EfeitoDoMomento } from '@/features/rolagens/EfeitoDoMomento'
import type { Momento } from '@/features/rolagens/resultado'
import { reduzMovimento } from '@/lib/movimento'

type Fase = 'parado' | 'rolando' | 'fim'

/** Força do arremesso no clique (1 = padrão da biblioteca). */
const FORCA = 2.4

/** No celular a bandeja fica com até 340px (abaixo do corte `md`): os dados encolhem como no pote. */
const CELULAR = '(max-width: 767.98px)'
const ESCALA_NO_CELULAR = 0.75

function assinarCelular(avisar: () => void) {
  const media = window.matchMedia(CELULAR)
  media.addEventListener('change', avisar)
  return () => media.removeEventListener('change', avisar)
}

const ehCelular = () => window.matchMedia(CELULAR).matches

const sortearD20 = () => 1 + Math.floor(Math.random() * 20)

interface Efeito {
  momento: Momento
  origens: { x: number; y: number }[]
}

/** Como no aviso: um 20 em qualquer dos dois é crítico; os dois em 1, falha crítica. */
function efeitoDe([a, b]: [number, number], pontos: Efeito['origens']): Efeito | null {
  if (!pontos.length) return null
  if (a === 20 || b === 20)
    return { momento: 'critico', origens: pontos.filter((_, i) => [a, b][i] === 20) }
  return a === 1 && b === 1 ? { momento: 'falha', origens: pontos } : null
}

/** O aviso embaixo da bandeja: o mesmo do protótipo (convite, resultado, 20 natural, falha crítica). */
function aviso(fase: Fase, [a, b]: [number, number]) {
  if (fase === 'rolando') return null
  if (fase === 'parado')
    return { texto: 'CLIQUE PARA ROLAR 2D20', fundo: 'rgba(18,18,18,.72)', cor: '#e7dcd0' }
  if (a === 20 || b === 20)
    return {
      texto: `${a} + ${b} = ${a + b} · TEM 20!`,
      fundo: 'rgba(201,150,58,.95)',
      cor: '#121212',
    }
  if (a === 1 && b === 1)
    return { texto: '1 + 1 = 2 · FALHA CRÍTICA', fundo: 'rgba(122,18,18,.95)', cor: '#e7dcd0' }
  return {
    texto: `${a} + ${b} = ${a + b} · ROLAR DE NOVO`,
    fundo: 'rgba(18,18,18,.72)',
    cor: '#e7dcd0',
  }
}

/**
 * Rolagens, na Início: 2d20 em 3D caindo na bandeja a cada clique (ou Enter/Espaço). Aqui não há
 * API, então o próprio front sorteia e passa o resultado com `@` (no módulo Rolagens, o resultado
 * vem do servidor).
 */
export function BandejaDeDados() {
  const bandeja = useBandejaEscolhida()
  const { formato } = bandeja
  const dadosRef = useRef<Dados3DHandle>(null)
  const [fase, setFase] = useState<Fase>('parado')
  const [resultado, setResultado] = useState<[number, number]>([20, 20])
  const [efeito, setEfeito] = useState<Efeito | null>(null)
  const celular = useSyncExternalStore(assinarCelular, ehCelular, () => false)

  const rolar = async () => {
    if (fase === 'rolando') return
    const novo: [number, number] = [sortearD20(), sortearD20()]
    setResultado(novo)
    setEfeito(null)
    if (reduzMovimento() || !dadosRef.current) {
      setFase('fim')
      return
    }
    setFase('rolando')
    try {
      await dadosRef.current.rolar(`2d20@${novo[0]},${novo[1]}`)
      setEfeito(efeitoDe(novo, dadosRef.current?.onde() ?? []))
    } catch {
      // sem WebGL ou sem a biblioteca: mostra só o resultado
    }
    setFase('fim')
  }

  const tecla = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!e.repeat) void rolar()
    }
  }

  const a = aviso(fase, resultado)
  const camada = efeito && (
    <EfeitoDoMomento {...efeito} limite={formato.contorno} className="bandeja-dados" />
  )

  return (
    <div
      className="vis-in rol-area flex justify-center"
      role="button"
      tabIndex={0}
      aria-label="Rolar 2d20"
      onClick={() => void rolar()}
      onKeyDown={tecla}
      style={{ touchAction: 'manipulation', userSelect: 'none', WebkitUserSelect: 'none' }}
    >
      <div className="[container-type:inline-size] relative w-full max-w-[340px] md:max-w-[500px]">
        <img
          src={bandeja.src}
          alt={`Bandeja de dados (${formato.nome.toLowerCase()}, ${bandeja.nome.toLowerCase()})`}
          loading="lazy"
          width={formato.largura}
          height={formato.altura}
          style={{ aspectRatio: `${formato.largura} / ${formato.altura}` }}
          className="bandeja-img block h-auto w-full"
        />
        {efeito?.momento === 'falha' && camada}
        <Dados3D
          ref={dadosRef}
          className="bandeja-dados"
          limite={formato.contorno}
          folga={formato.folga}
          reducao={formato.reducao}
          forca={FORCA}
          escala={celular ? ESCALA_NO_CELULAR : 1}
        />
        {efeito?.momento === 'critico' && camada}
        <span role="status" aria-live="polite" className="sr-only">
          {fase === 'fim'
            ? `Resultado: ${resultado[0]} e ${resultado[1]}, total ${resultado[0] + resultado[1]}`
            : ''}
        </span>
        {a && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[86%] left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center overflow-hidden rounded-full font-cinzel font-bold whitespace-nowrap"
            style={{
              fontSize: 'max(10px, 2.6cqw)',
              height: '2.3em',
              padding: '0 1.1em',
              background: a.fundo,
              color: a.cor,
            }}
          >
            {a.texto}
          </span>
        )}
      </div>
    </div>
  )
}
