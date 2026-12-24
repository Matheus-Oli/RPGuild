import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Swords, CloudRain, Flame } from 'lucide-react'
import CircularGallery from '@/components/reactbits/CircularGallery'
import { useTema } from '@/lib/tema'
import { Iphone } from '@/components/magicui/iphone'
import { reduzMovimento } from '@/lib/movimento'
import { useBandejaEscolhida } from '@/components/comum/bandejaDeDados'
import { Dados3D, type Dados3DHandle } from '@/components/comum/Dados3D'
import { cn } from '@/lib/utils'

export function FichasDePapel() {
  return (
    <div className="vis-in fp" role="img" aria-label="Fichas de Call of Cthulhu, D&D 2024 e Fabula Ultima">
      <img className="fp-fu" src="/img/inicio/rascunho/fu.webp" alt="" />
      <img className="fp-coc" src="/img/inicio/rascunho/coc.webp" alt="" />
      <img className="fp-dnd" src="/img/inicio/rascunho/dnd.webp" alt="" />
    </div>
  )
}

/** Fatias que dão a espessura do aparelho: metal claro no meio, escuro nas quinas. */
const FATIAS = Array.from({ length: 15 }, (_, i) => i)
const METAL = ['#3a3835', '#6b6660', '#98918a', '#aaa39b', '#b5aea6', '#b9b2aa', '#bcb5ad', '#bcb5ad', '#b9b2aa', '#b5aea6', '#aaa39b', '#98918a', '#6b6660', '#4a4743', '#2a2826']
function Celular({ src, className }: { src: string; className: string }) {
  return (
    <div className={`cel3 ${className}`}>
      {FATIAS.map((i) => (
        <i key={i} className="cel3-fatia" style={{ background: METAL[i], transform: `translateZ(${-i * 1.7}px)` }}>
          {i > 4 && i < 10 && <b />}
        </i>
      ))}
      <Iphone src={src} className="cel3-frente" />
      <i className="cel3-vidro" />
    </div>
  )
}

export function TelaDaSessao() {
  return (
    <div className="vis-in cam" role="img" aria-label="Mapa da campanha, com o grupo e a bandeja em dois celulares">
      <div className="cam-palco">
        <img className="cam-mapa" src="/img/inicio/rascunho/mapa-mundo.webp" alt="" />
        <i className="cam-sombra cam-sombra-g" />
        <i className="cam-sombra cam-sombra-b" />
        <Celular className="cam-grupo" src="/img/inicio/rascunho/cel-grupo.webp" />
        <Celular className="cam-bandeja" src="/img/inicio/rascunho/cel-bandeja.webp" />
      </div>
    </div>
  )
}

const Globo = lazy(() => import('./GloboDaVoz'))
export function MesaNoMundo() {
  const ref = useRef<HTMLDivElement>(null)
  const [perto, setPerto] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const obs = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setPerto(true); obs.disconnect() } }, { rootMargin: '300px' })
    obs.observe(ref.current)
    return () => obs.disconnect()
  }, [])
  return <div ref={ref} className="vis-in gv" aria-hidden="true">{perto && <Suspense fallback={null}><Globo parado={reduzMovimento()} /></Suspense>}</div>
}

const CORES = ['dourado', 'vinho', 'safira', 'esmeralda', 'ametista', 'obsidiana']
export function FaixaDeDados() {
  return (
    <div className="fd">
      {CORES.map((c) => <img key={c} src={`/img/dados/d20-${c}.webp`} alt="" />)}
    </div>
  )
}

const TEMPOS = [500, 1500, 1500, 0, 900]

export function MesaConversando() {
  const ref = useRef<HTMLDivElement>(null)
  const dados = useRef<Dados3DHandle>(null)
  const bandeja = useBandejaEscolhida()
  const [passo, setPasso] = useState(0)
  const [valor, setValor] = useState<number | null>(null)
  const [som, setSom] = useState(false)
  const rolando = useRef(false)

  const rolar = async (n = 1 + Math.floor(Math.random() * 20)) => {
    if (rolando.current) return
    rolando.current = true
    setValor(null)
    try {
      await dados.current?.rolar(`1d20@${n}`)
    } catch { /* sem WebGL: só o resultado */ }
    setValor(n)
    rolando.current = false
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let vivo = true
    const espera = (ms: number) => new Promise((ok) => window.setTimeout(ok, ms))
    const contar = async () => {
      for (let i = 0; i < TEMPOS.length; i++) {
        await espera(TEMPOS[i])
        if (!vivo) return
        setPasso(i + 1)
        if (i === 2) await rolar(20)
      }
    }
    const obs = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting)) return
      obs.disconnect()
      void contar()
    }, { threshold: 0.45 })
    obs.observe(el)
    return () => { vivo = false; obs.disconnect() }
  }, [])

  const f = bandeja.formato
  return (
    <div ref={ref} className="vis-in ini-cv">
      <div className="ini-cv-chat">
        <p className={cn('ini-cv-b', passo >= 1 && 'on')} style={{ '--c': '#b3541e' } as CSSProperties}><b>Pedro</b>A ponte caiu. Quem pula primeiro?</p>
        <p className={cn('ini-cv-b', passo >= 2 && 'on')} style={{ '--c': '#2f6db0' } as CSSProperties}><b>Ana</b>Eu! Segura a corda.</p>
        <button type="button" className={cn('ini-cv-rola', passo >= 3 && 'on')} aria-label="Rolar 1d20 de novo"
          onClick={() => { setSom(true); void rolar() }}>
          <span className="ini-cv-bandeja">
            <img src={bandeja.src} alt="" width={f.largura} height={f.altura} />
            <Dados3D ref={dados} className="bandeja-dados" limite={f.contorno} folga={f.folga} reducao={f.reducao} forca={1.8} escala={0.72} sons={som} />
          </span>
          <span className="ini-cv-res">
            <small>Ana rolou</small><b>Atletismo</b>
            <strong className={cn(valor !== null && 'on', valor === 20 && 'vinte')}>{valor === null ? '' : valor + 5}</strong>
            <small>{valor === null ? 'Rolando…' : valor === 20 ? '20 natural!' : `${valor} + 5`}</small>
          </span>
        </button>
        <p className={cn('ini-cv-b', passo >= 5 && 'on')} style={{ '--c': '#2f7d4a' } as CSSProperties}><b>Marina</b>Passou com sobra!</p>
      </div>
    </div>
  )
}

const onda = (n: number, k: number) => Array.from({ length: n }, (_, i) => 22 + Math.abs(Math.sin(i * k) * 48 + Math.sin(i * k * 2.7) * 30))
const FAIXAS = [
  { n: 'Batalha', q: 'Tocando na mesa', I: Swords, k: 0.43, o: 46 },
  { n: 'Chuva na floresta', q: 'Por cima', I: CloudRain, k: 0.91, o: 38 },
  { n: 'Fogueira', q: 'Por cima', I: Flame, k: 0.67, o: 34 },
]
export function TrilhaDaMesa() {
  return (
    <div className="vis-in tr" aria-hidden="true">
      {FAIXAS.map(({ n, q, I, k, o }, i) => (
        <div key={n} className={`tr-f tr-${i}`}>
          <span className="tr-i"><I size={i ? 22 : 28} strokeWidth={1.7} /></span>
          <span className="tr-t"><b>{n}</b><small>{q}</small></span>
          <span className="tr-o">
            {onda(o, k).map((h, j) => <i key={j} style={{ height: `${h}%`, animationDelay: `${-(j * 137) % 1300}ms` }} />)}
          </span>
        </div>
      ))}
    </div>
  )
}

const MAIS = [
  ['mapa', 'Mapa com alfinetes', 'Suba o mapa e marque onde cada um está.'],
  ['mental', 'Mapa mental', 'Um quadro livre que a mesa inteira edita ao mesmo tempo.'],
  ['escondida', 'Rolagem escondida', 'Só você e o mestre veem o resultado. Dá para revelar depois.'],
  ['itens', 'Itens do mestre', 'O mestre deixa o item disponível e cada um pega para a própria ficha.'],
  ['ficha', 'Baixar a ficha', 'Em PDF, Word ou Markdown.'],
  ['perfil', 'Suas estatísticas', 'Quantos críticos você já tirou, por sistema.'],
  ['avisos', 'Avisos', 'Mensagens e sessões no sininho e no aparelho.'],
  ['sessao', 'Modo escuro', 'Para a sessão que passa da meia-noite.'],
] as const
export function TambemNaMesa() {
  const escuro = useTema((t) => t.tema) === 'escuro'
  const [cel] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768)
  const itens = useMemo(() => MAIS.map(([id, text, description]) => ({ image: `/img/inicio/rascunho/tela-${id}.webp`, text, description, alt: text })), [])
  return (
    <section className="secao-sep is-in relative mx-auto max-w-[1200px] pt-14 md:pt-24" aria-labelledby="mais-t">
      <h2 id="mais-t" className="m-0 px-5 text-center font-cinzel text-[26px] font-bold md:text-[34px]">E ainda tem</h2>
      <p className="mx-auto mt-3 mb-0 max-w-[560px] px-5 text-center text-[19px] text-[rgb(var(--tinta-rgb)/0.75)]">Arraste para o lado e clique numa tela para ver de perto.</p>
      <div className="orb-galeria">
        <CircularGallery items={itens} itemAspect={4 / 3} itemSize={cel ? 0.9 : 0.86} bend={cel ? 1.2 : 2.4} gap={0.16} wave={0.5} borderRadius={0.04} shadow={0.3}
          font={`700 ${cel ? 19 : 26}px "EB Garamond"`} textColor={escuro ? '#ece3d6' : '#121212'} autoScroll={reduzMovimento() ? 0 : 0.25} />
      </div>
    </section>
  )
}
