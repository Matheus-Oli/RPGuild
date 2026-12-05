import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { FELTRO } from '@/components/comum/bandejaDeDados'
import { Dados3D, type Dados3DHandle } from '@/components/comum/Dados3D'
import { reduzMovimento } from '@/lib/movimento'

type Fase = 'parado' | 'segurando' | 'rolando' | 'fim'

/** Força do arremesso: de FORCA_MIN (clique rápido) a FORCA_MAX (segurando CARGA_MS ou mais). */
const FORCA_MIN = 1
const FORCA_MAX = 2.6
const CARGA_MS = 1500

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

/** O aviso embaixo da bandeja: o mesmo do protótipo (convite, resultado, 20 natural, falha crítica). */
function aviso(fase: Fase, [a, b]: [number, number]) {
  if (fase === 'rolando') return null
  if (fase === 'segurando')
    return { texto: 'SOLTE PARA LANÇAR', fundo: 'rgba(18,18,18,.72)', cor: '#e7dcd0' }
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
 * Rolagens, na Início: 2d20 em 3D caindo na bandeja. Segurar o clique (ou Enter/Espaço) deixa
 * os dados girando no centro; ao soltar, eles são lançados, mais forte quanto mais tempo seguro. Aqui não há API, então o próprio front
 * sorteia e passa o resultado com `@` (no módulo Rolagens, o resultado vem do servidor).
 */
export function BandejaDeDados() {
  const dadosRef = useRef<Dados3DHandle>(null)
  const [fase, setFase] = useState<Fase>('parado')
  const [resultado, setResultado] = useState<[number, number]>([20, 20])
  const inicioRef = useRef<number | null>(null)
  const cargaRef = useRef<HTMLSpanElement>(null)
  const celular = useSyncExternalStore(assinarCelular, ehCelular, () => false)

  // Barra de carga no aviso enquanto segura.
  useEffect(() => {
    if (fase !== 'segurando') return
    let raf = 0
    const encher = () => {
      const ini = inicioRef.current
      if (ini != null && cargaRef.current)
        cargaRef.current.style.width = `${Math.min(100, ((performance.now() - ini) / CARGA_MS) * 100)}%`
      raf = requestAnimationFrame(encher)
    }
    raf = requestAnimationFrame(encher)
    return () => cancelAnimationFrame(raf)
  }, [fase])

  const rolar = async (forca: number) => {
    const novo: [number, number] = [sortearD20(), sortearD20()]
    setResultado(novo)
    if (reduzMovimento() || !dadosRef.current) {
      setFase('fim')
      return
    }
    setFase('rolando')
    try {
      await dadosRef.current.rolar(`2d20@${novo[0]},${novo[1]}`, { forca })
    } catch {
      // sem WebGL ou sem a biblioteca: mostra só o resultado
    }
    setFase('fim')
  }

  const segurar = () => {
    if (fase === 'rolando' || fase === 'segurando') return
    inicioRef.current = performance.now()
    setFase('segurando')
    if (!reduzMovimento()) void dadosRef.current?.segurar('2d20').catch(() => {})
  }

  const soltar = () => {
    const ini = inicioRef.current
    if (ini == null) return
    inicioRef.current = null
    const carga = Math.min(1, (performance.now() - ini) / CARGA_MS)
    // começa devagar e acelera no fim da carga
    const forca = FORCA_MIN + (FORCA_MAX - FORCA_MIN) * carga * carga
    void rolar(forca)
  }

  const teclaDesce = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    if (!e.repeat) segurar()
  }

  const teclaSobe = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    soltar()
  }

  const apertar = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    segurar()
    // O soltar vale em qualquer lugar da página (o dedo ou o mouse podem sair da bandeja).
    const aoSoltar = () => {
      window.removeEventListener('pointerup', aoSoltar)
      window.removeEventListener('pointercancel', aoSoltar)
      soltar()
    }
    window.addEventListener('pointerup', aoSoltar)
    window.addEventListener('pointercancel', aoSoltar)
  }

  const a = aviso(fase, resultado)

  return (
    <div
      className="vis-in rol-area flex justify-center"
      role="button"
      tabIndex={0}
      aria-label="Rolar 2d20: segure e solte; quanto mais tempo segurar, mais forte o lançamento"
      onPointerDown={apertar}
      onKeyDown={teclaDesce}
      onKeyUp={teclaSobe}
      onContextMenu={(e) => e.preventDefault()}
      style={{ touchAction: 'manipulation', userSelect: 'none', WebkitUserSelect: 'none' }}
    >
      <div className="[container-type:inline-size] relative w-full max-w-[340px] md:max-w-[500px]">
        <img
          src="/img/inicio/bandeja-de-dados.webp"
          alt="Bandeja de dados hexagonal com forro vermelho"
          loading="lazy"
          width={1059}
          height={884}
          className="bandeja-img block h-auto w-full"
        />
        <Dados3D
          ref={dadosRef}
          className="bandeja-dados"
          limite={FELTRO}
          forca={1.5}
          escala={celular ? ESCALA_NO_CELULAR : 1}
        />
        <span role="status" aria-live="polite" className="sr-only">
          {fase === 'fim'
            ? `Resultado: ${resultado[0]} e ${resultado[1]}, total ${resultado[0] + resultado[1]}`
            : ''}
        </span>
        {a && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[86%] left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center overflow-hidden rounded-full font-display font-bold whitespace-nowrap"
            style={{
              fontSize: 'max(10px, 2.6cqw)',
              height: '2.3em',
              padding: '0 1.1em',
              background: a.fundo,
              color: a.cor,
            }}
          >
            {fase === 'segurando' && (
              <span
                ref={cargaRef}
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-0 bg-[rgba(201,150,58,.9)]"
              />
            )}
            <span className="relative">{a.texto}</span>
          </span>
        )}
      </div>
    </div>
  )
}
