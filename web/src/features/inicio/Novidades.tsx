import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { MicOff, Swords, CloudRain, Flame, Network, Map, Backpack, ChartNoAxesColumn, EyeOff, Moon, FileDown, Bell, Smartphone } from 'lucide-react'
import { useBandejaEscolhida } from '@/components/comum/bandejaDeDados'
import { Dados3D, type Dados3DHandle } from '@/components/comum/Dados3D'
import { cn } from '@/lib/utils'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export function FichasDePapel() {
  return (
    <div className="vis-in fp" role="img" aria-label="Fichas de Call of Cthulhu, D&D 2024 e Fabula Ultima">
      <img className="fp-fu" src="/img/inicio/rascunho/fu.webp" alt="" />
      <img className="fp-coc" src="/img/inicio/rascunho/coc.webp" alt="" />
      <img className="fp-dnd" src="/img/inicio/rascunho/dnd.webp" alt="" />
    </div>
  )
}

export function TelaDaSessao() {
  return (
    <div className="vis-in cam" role="img" aria-label="Grupo, mapa e bandeja lado a lado no Modo sessão">
      <div className="cam-palco">
        <img className="cam-mapa" src="/img/inicio/rascunho/p-mapa.webp" alt="" />
        <img className="cam-grupo" src="/img/inicio/rascunho/p-grupo.webp" alt="" />
        <img className="cam-bandeja" src="/img/inicio/rascunho/p-bandeja.webp" alt="" />
      </div>
    </div>
  )
}

const CORES = ['dourado', 'vinho', 'safira', 'esmeralda', 'ametista', 'obsidiana']
export function FaixaDeDados() {
  return (
    <div className="fd">
      {CORES.map((c) => <img key={c} src={`/img/dados/d20-${c}.webp`} alt="" />)}
    </div>
  )
}

const PESSOAS = [
  { n: 'Ana', s: 'AN', c: '#2f6db0' },
  { n: 'Pedro', s: 'PE', c: '#b3541e' },
  { n: 'Marina', s: 'MA', c: '#2f7d4a' },
  { n: 'Caio', s: 'CA', c: '#7a4bb0', mudo: true },
]
/** Quem está falando em cada passo da conversa. */
const FALA = [1, 1, 0, 0, 2, 2]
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
      <div className="ini-cv-voz" aria-hidden="true">
        {PESSOAS.map((p, i) => (
          <div key={p.n} className={cn('ini-cv-av', FALA[passo] === i && 'fala')} style={{ background: p.c }}>
            {p.s}
            {p.mudo && <i><MicOff size={14} /></i>}
          </div>
        ))}
      </div>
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
  [Network, 'Mapa mental', 'Um quadro livre que a mesa inteira edita ao mesmo tempo.'],
  [EyeOff, 'Rolagem escondida', 'Role só para o mestre e revele depois, se quiser.'],
  [Map, 'Mapa com alfinetes', 'Suba o mapa e marque onde cada um está.'],
  [Backpack, 'Itens do grupo', 'O mestre entrega e cada um põe na própria ficha.'],
  [FileDown, 'Baixar e importar', 'Fichas em PDF e documentos em PDF, Word ou Markdown.'],
  [ChartNoAxesColumn, 'Suas estatísticas', 'Quantos críticos você já tirou, por sistema.'],
  [Bell, 'Avisos', 'Mensagens e sessões no sininho e no aparelho.'],
  [Moon, 'Modo escuro', 'Para a sessão que passa da meia-noite.'],
  [Smartphone, 'No celular também', 'Abre no navegador, sem instalar nada.'],
] as const
export function TambemNaMesa() {
  return (
    <section className="secao-sep is-in relative mx-auto max-w-[1200px] px-5 py-14 md:px-8 md:py-24" aria-labelledby="mais-t">
      <h2 id="mais-t" className="m-0 mb-8 font-cinzel text-[26px] font-bold md:text-[30px]">E ainda tem</h2>
      <ul className="tb">
        {MAIS.map(([I, t, x]) => <li key={t}><I size={24} strokeWidth={1.6} /><div><b>{t}</b><span>{x}</span></div></li>)}
      </ul>
    </section>
  )
}

export function Chamada() {
  return (
    <section className="ch secao-sep is-in relative mx-auto max-w-[1200px]">
      <h2>Chame a mesa</h2>
      <p>De graça, em português e direto no navegador.</p>
      <Button asChild size="sm" className="font-cinzel!"><Link to="/cadastro">CRIAR CONTA →</Link></Button>
    </section>
  )
}
