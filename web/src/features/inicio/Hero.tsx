import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { TextoEmTrechos } from '@/components/comum/TextoEmTrechos'
import { useHero } from '@/components/layout/hero'
import SideRays from '@/components/reactbits/SideRays'
import { Button } from '@/components/ui/button'
import { useUsuario } from '@/lib/api/me'
import { reduzMovimento } from '@/lib/movimento'
import { cn } from '@/lib/utils'

/** Tempos da intro completa (ms): espera, moldura abrindo, pausa e troca do título pela frase. */
const ESPERA = 250
const MOLDURA = 4000
const PAUSA = 500
const TEXTO = 1300

/** A intro completa roda uma vez por sessão; nas outras visitas, a mesma sequência em 1,5 s. */
const CHAVE_DA_INTRO = 'rpguild-intro-vista'
const INTRO_CURTA = 1500

function introJaVista() {
  try {
    return sessionStorage.getItem(CHAVE_DA_INTRO) === '1'
  } catch {
    return false
  }
}

function marcarIntroVista() {
  try {
    sessionStorage.setItem(CHAVE_DA_INTRO, '1')
  } catch {
    // Sem sessionStorage (modo privado restrito): a intro completa roda de novo.
  }
}

const limitar = (x: number) => Math.max(0, Math.min(1, x))

function alturaDoHero() {
  const tela = window.screen?.availHeight || window.innerHeight
  return Math.max(560, Math.min(window.innerHeight, tela))
}

/** "RPGuild" que se desenha na intro (contorno). */
function TituloDesenhado() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1000 170"
      className="block h-auto w-full overflow-visible select-none"
    >
      <text
        x="50%"
        y="54%"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily="'Cinzel Decorative', Cinzel, serif"
        fontWeight={700}
        fontSize={138}
        fill="transparent"
        className="th-desenho"
        stroke="#e7dcd0"
        strokeWidth={1.4}
      >
        RPGuild
      </text>
    </svg>
  )
}

export function Hero() {
  const [reduz] = useState(reduzMovimento)
  const { logado } = useUsuario()
  const [altura, setAltura] = useState(860)
  const [passou, setPassou] = useState(false)
  const [fraseVisivel, setFraseVisivel] = useState(false)
  const setAlturaDoHero = useHero((s) => s.setAltura)

  const videoRef = useRef<HTMLVideoElement>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const janelaRef = useRef<HTMLDivElement>(null)
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const dicaRef = useRef<HTMLDivElement>(null)
  const painelRef = useRef<HTMLDivElement>(null)

  // Altura do hero (uma tela) e aviso para o menu ficar transparente sobre ele.
  useLayoutEffect(() => {
    const medir = () => {
      const h = alturaDoHero()
      setAltura(h)
      setAlturaDoHero(h)
    }
    medir()
    window.addEventListener('resize', medir)
    return () => {
      window.removeEventListener('resize', medir)
      setAlturaDoHero(null)
    }
  }, [setAlturaDoHero])

  // Os raios somem quando o hero sai de baixo do menu.
  useEffect(() => {
    const medir = () => {
      const menu = window.matchMedia('(min-width: 1024px)').matches ? 84 : 72
      setPassou(window.scrollY >= altura - menu)
    }
    medir()
    window.addEventListener('scroll', medir, { passive: true })
    return () => window.removeEventListener('scroll', medir)
  }, [altura])

  // Intro: a janela em arco se abre, o título se desenha e dá lugar à frase.
  // Enquanto ela roda, a página não rola; rolar adianta a intro.
  useLayoutEffect(() => {
    const raiz = document.documentElement
    const reduz = reduzMovimento()
    const escala = introJaVista() ? INTRO_CURTA / (ESPERA + MOLDURA + PAUSA + TEXTO) : 1
    const espera = ESPERA * escala
    const moldura = MOLDURA * escala
    const pausa = PAUSA * escala
    const texto = TEXTO * escala
    const total = moldura + pausa + texto

    const aplicar = (p: number, f: number) => {
      const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
      const t = limitar(f / 0.55)
      const painel = limitar((f - 0.35) / 0.65)
      const dica = limitar((f - 0.85) / 0.15)
      if (videoRef.current)
        videoRef.current.style.transform = `scale(${(1.35 - 0.35 * ease).toFixed(4)})`
      if (scrimRef.current) scrimRef.current.style.opacity = ease.toFixed(3)
      if (janelaRef.current) {
        janelaRef.current.style.transform = `scale(${Math.pow(9, Math.pow(ease, 1.6)).toFixed(4)})`
        janelaRef.current.style.opacity = (ease > 0.9 ? Math.max(0, (1 - ease) / 0.1) : 1).toFixed(
          3,
        )
      }
      if (tituloRef.current) {
        tituloRef.current.style.transform = `translateY(calc(-50% - ${(28 * t).toFixed(1)}px)) scale(${(1 + 0.06 * t).toFixed(4)})`
        tituloRef.current.style.opacity = (1 - t).toFixed(3)
      }
      if (dicaRef.current) {
        dicaRef.current.style.opacity = dica.toFixed(3)
        dicaRef.current.style.transform = `translateY(${(8 * (1 - dica)).toFixed(1)}px)`
      }
      if (painelRef.current) {
        painelRef.current.style.opacity = painel.toFixed(3)
        painelRef.current.style.transform = `translateY(${(18 * (1 - painel)).toFixed(1)}px)`
        painelRef.current.style.pointerEvents = f > 0.35 ? 'auto' : 'none'
      }
      if (f > 0.35) setFraseVisivel(true)
    }

    if (reduz) {
      aplicar(1, 1)
      // Vídeo parado no primeiro quadro.
      videoRef.current?.pause()
      return
    }

    marcarIntroVista()

    raiz.classList.add('travado')
    window.scrollTo(0, 0)
    let inicio = performance.now() + espera
    let raf = 0
    const pular = () => {
      const agora = performance.now()
      inicio = agora - Math.max(agora - inicio, total - Math.min(700, texto))
    }
    const travar = (e: Event) => {
      e.preventDefault()
      pular()
    }
    // Qualquer tecla adianta a intro, como a rolagem; as de rolar não rolam enquanto ela roda.
    const travarTecla = (e: KeyboardEvent) => {
      if ([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'End', 'Home'].includes(e.key))
        e.preventDefault()
      pular()
    }
    const liberar = () => {
      raiz.classList.remove('travado')
      window.removeEventListener('wheel', travar)
      window.removeEventListener('touchmove', travar)
      window.removeEventListener('keydown', travarTecla)
      window.removeEventListener('pointerdown', pular)
    }
    window.addEventListener('wheel', travar, { passive: false })
    window.addEventListener('touchmove', travar, { passive: false })
    window.addEventListener('keydown', travarTecla)
    window.addEventListener('pointerdown', pular)

    const passo = (agora: number) => {
      const tempo = agora - inicio
      const p = limitar(tempo / moldura)
      const f = limitar((tempo - moldura - pausa) / texto)
      aplicar(p, f)
      if (f < 1) raf = requestAnimationFrame(passo)
      else liberar()
    }
    aplicar(0, 0)
    raf = requestAnimationFrame(passo)

    return () => {
      cancelAnimationFrame(raf)
      liberar()
    }
  }, [])

  return (
    <section
      id="topo"
      className="relative -mt-[72px] bg-escuro lg:-mt-[84px]"
      style={{ height: altura }}
      aria-label="Apresentação"
    >
      <div className="sticky top-0 overflow-hidden" style={{ height: altura }}>
        <div className="absolute inset-0 overflow-hidden">
          <video
            ref={videoRef}
            className="absolute inset-0 size-full object-cover will-change-transform"
            autoPlay={!reduz}
            muted
            loop={!reduz}
            playsInline
            preload="auto"
            aria-hidden="true"
            disablePictureInPicture
            style={{ transform: 'scale(1.35)' }}
          >
            <source src="/video/hero.webm" type="video/webm" />
            <source src="/video/hero.mp4" type="video/mp4" />
          </video>
          {/* Com "reduzir movimento", os raios nem montam. */}
          {!reduz && (
            <div
              className="absolute inset-0"
              style={{
                mixBlendMode: 'screen',
                opacity: passou ? 0 : 0.85,
                transition: 'opacity 0.6s ease',
              }}
            >
              <SideRays
                rayColor1="#FFC46B"
                rayColor2="#96c8ff"
                blend={0.4}
                origin="top-right"
                speed={2.5}
                density={5}
                sharpness={0.6}
                falloff={1.6}
              />
            </div>
          )}
          <div aria-hidden="true" className="absolute inset-0 bg-[rgb(var(--sombra-rgb)/0.18)]" />
          <div
            ref={scrimRef}
            aria-hidden="true"
            className="absolute inset-0 opacity-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(18,18,18,0.35) 0%, rgba(18,18,18,0.7) 100%)',
            }}
          />
        </div>

        <div ref={janelaRef} className="janela" aria-hidden="true" />

        <h1
          ref={tituloRef}
          aria-label="RPGuild"
          className="absolute top-1/2 right-0 left-0 z-[1] m-0 px-4 text-center font-display font-bold whitespace-nowrap text-white will-change-[transform,opacity] lg:px-6"
          style={{ transform: 'translateY(-50%)' }}
        >
          <span className="relative mx-auto block w-full lg:w-[min(100%,1040px)]">
            <TituloDesenhado />
          </span>
        </h1>

        <div
          ref={dicaRef}
          aria-hidden="true"
          className="absolute right-0 bottom-7 left-0 flex flex-col items-center gap-1.5 font-cinzel text-[13px] font-bold tracking-[0.3em] text-claro opacity-0 lg:bottom-9"
        >
          ROLE PARA EXPLORAR
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>

        <div
          ref={painelRef}
          className="absolute inset-0 z-[2] box-border flex items-center justify-center p-6 opacity-0 will-change-[transform,opacity]"
          style={{ pointerEvents: 'none' }}
        >
          <div className="relative flex w-full max-w-[820px] flex-col items-center text-center text-white">
            <p className="relative m-0 mb-3.5 font-cinzel text-[13px] font-bold tracking-[0.3em] text-claro">
              A SUA MESA DE RPG
            </p>
            <h2
              aria-label="Toda campanha em um só lugar"
              className={cn(
                'hero-frase relative m-0 font-cinzel text-[32px] leading-10 font-bold text-white lg:text-[56px] lg:leading-[64px]',
                fraseVisivel && 'on',
              )}
            >
              <TextoEmTrechos
                trechos={[
                  { texto: 'Toda', cor: '#ffffff' },
                  { texto: 'campanha', cor: '#ffffff' },
                  { texto: 'em', cor: '#e7dcd0', quebra: true },
                  { texto: 'um', cor: '#e7dcd0' },
                  { texto: 'só', cor: '#e7dcd0' },
                  { texto: 'lugar', cor: '#e7dcd0' },
                ]}
              />
            </h2>
            <div
              aria-hidden="true"
              className="relative mt-[22px] mb-[18px] flex items-center gap-2.5"
            >
              <span className="h-px w-[72px] bg-papiro" />
              <span className="size-2 rotate-45 border border-papiro" />
              <span className="h-px w-[72px] bg-papiro" />
            </div>
            <p className="relative m-0 max-w-[600px] text-[17px] leading-[27px] text-claro lg:text-xl lg:leading-8">
              Agende sessões, crie fichas, faça rolagens com histórico e guarde a lore da campanha.
              Tudo da sua mesa, antes, durante e depois da sessão.
            </p>
            <div className="relative mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
              {logado ? (
                <Button asChild size="sm" className="font-cinzel!">
                  <Link to="/campanhas">
                    ABRIR CAMPANHAS <span aria-hidden="true">→</span>
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild size="sm" className="font-cinzel!">
                    <Link to="/cadastro">
                      CRIAR CONTA <span aria-hidden="true">→</span>
                    </Link>
                  </Button>
                  <Link
                    to="/login"
                    className="font-cinzel text-[13px] font-bold tracking-[0.12em] text-claro underline-offset-4 hover:underline focus-visible:underline"
                  >
                    ENTRAR
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
