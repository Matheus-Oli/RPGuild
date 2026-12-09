import { lazy, Suspense, useEffect, useRef } from 'react'
import type { PaperCrumpleState } from '@/components/reactbits/PaperCrumple'

// O PaperCrumple traz o three.js: só é baixado quando a Início monta, fora do pacote principal.
const PaperCrumple = lazy(() => import('@/components/reactbits/PaperCrumple'))

const DIARIO = '/img/inicio/diario-de-rowan.webp'

/**
 * Documentos, na Início: o mapa da cripta (parado, atrás) e o diário de Rowan,
 * que amassa com o PaperCrumple do React Bits ao segurar e arrastar.
 */
export function DiarioAmassavel() {
  const somRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    const som = new Audio('/audio/efeitos/papel-amassando.mp3')
    som.preload = 'auto'
    somRef.current = som
    return () => {
      som.pause()
      somRef.current = null
    }
  }, [])

  // Som de papel quando a pessoa segura o diário.
  const aoMudar = (estado: PaperCrumpleState) => {
    const som = somRef.current
    if (estado !== 'holding' || !som) return
    som.currentTime = 0
    som.volume = 0.85
    void som.play().catch(() => {})
  }

  return (
    <div
      className="vis-in relative"
      role="group"
      aria-label="Duas folhas de anotações de RPG: um mapa da cripta e o diário de Rowan. Segure e arraste o diário para amassar."
    >
      <div
        aria-hidden="true"
        className="absolute top-[6%] left-[4%] box-border flex aspect-[1/1.3] w-[52%] -rotate-7 flex-col gap-[6%] p-[6%] md:w-1/2"
        style={{
          background: 'linear-gradient(160deg, #eadcbf, #d6c299)',
          boxShadow: '0 14px 30px rgba(18,18,18,.22)',
        }}
      >
        <div className="font-display text-[13px] font-bold text-vinho md:text-[15px]">
          Mapa da cripta
        </div>
        <svg viewBox="0 0 200 150" className="block h-auto w-full" aria-hidden="true">
          <g fill="none" stroke="#3a2410" strokeWidth="2" strokeLinejoin="round">
            <rect x="14" y="14" width="56" height="40" />
            <rect x="96" y="10" width="78" height="52" />
            <rect x="38" y="84" width="64" height="50" />
            <rect x="132" y="88" width="48" height="44" />
            <path d="M70 34h26M136 62v26M70 54l-16 30M102 108h30" />
          </g>
          <g fill="none" stroke="#7a1212" strokeWidth="2" strokeDasharray="4 4">
            <path d="M26 34c30 0 50 14 70 4s40 20 50 50 20 18 20 18" />
          </g>
          <path
            d="M158 102l12 12M170 102l-12 12"
            stroke="#7a1212"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="135" cy="35" r="7" fill="none" stroke="#3a2410" strokeWidth="1.5" />
        </svg>
        <div className="text-[13px] leading-[1.35] text-[#3a2410] italic md:text-[15px]">
          X = altar selado.
          <br />
          Corredor leste desaba.
        </div>
      </div>
      <Suspense
        fallback={
          <div className="relative flex h-[560px] items-center justify-center">
            <img src={DIARIO} alt="" className="h-auto w-[min(320px,100%)]" />
          </div>
        }
      >
        <PaperCrumple
          src={DIARIO}
          alt="Diário de Rowan, sessão 12: anotações sobre a cripta"
          width={320}
          height={400}
          sceneHeight={560}
          releaseBehavior="restore"
          crumpleAmount={0.85}
          crumpleDuration={0.55}
          releaseDuration={0.4}
          foldCount={6}
          foldSharpness={0.6}
          wrinkleDepth={0.65}
          creaseStrength={0.18}
          paperColor="#f4f0e8"
          paperTexture={0.08}
          draggable
          returnToOrigin
          onStateChange={aoMudar}
        />
      </Suspense>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 -bottom-1 left-0 text-center font-display text-[13px] font-bold tracking-[0.18em] text-[rgb(var(--tinta-rgb)/0.55)]"
      >
        SEGURE E ARRASTE O DIÁRIO
      </div>
    </div>
  )
}
