import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as EventoDoPonteiro,
  type RefObject,
} from 'react'
import type { PaperCrumpleState } from '@/components/reactbits/PaperCrumple'

// O PaperCrumple traz o three.js: é baixado quando a pessoa chega perto da orelha.
export const carregarPapel = () => import('@/components/reactbits/PaperCrumple')

const SOM = '/audio/efeitos/papel-amassando.mp3'

/** A lixeira acende quando o papel passa a esta distância dela. */
const FOLGA_DA_LIXEIRA = 36

export type EstadoDaLixeira = 'parada' | 'ativa' | 'pronta' | 'engolindo'

type Retangulo = { left: number; top: number; width: number; height: number }

export interface Cena {
  src: string
  /** O papel na tela, na hora em que foi puxado. */
  papel: Retangulo
  /** A cena do PaperCrumple: centrada no papel e cobrindo a tela inteira. */
  cena: Retangulo
  /** Para onde o papel encolhe ao cair na lixeira. */
  sumindo: { x: number; y: number } | null
}

interface Ponteiro {
  id: number
  x: number
  y: number
  tipo: string
}

const reduzMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A folha pautada do documento desenhada num canvas, com o título e o texto, para virar a
 * textura do PaperCrumple (como no protótipo).
 */
function fotoDoPapel(largura: number, altura: number, titulo: string, texto: string): string {
  const escala = 2
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(largura * escala)
  canvas.height = Math.round(altura * escala)
  const c = canvas.getContext('2d')
  if (!c) return ''
  c.scale(escala, escala)
  const fundo = c.createLinearGradient(0, 0, largura, altura)
  fundo.addColorStop(0, '#f3ead8')
  fundo.addColorStop(1, '#e4d6b8')
  c.fillStyle = fundo
  c.fillRect(0, 0, largura, altura)

  const estreito = largura < 600
  const margem = estreito ? 37.5 : 55.5
  const linha = estreito ? 28 : 30
  c.strokeStyle = 'rgba(28,58,105,.18)'
  c.lineWidth = 1
  for (let y = linha + 1; y < altura; y += linha) {
    c.beginPath()
    c.moveTo(0, y)
    c.lineTo(largura, y)
    c.stroke()
  }
  c.strokeStyle = 'rgba(122,18,18,.35)'
  c.beginPath()
  c.moveTo(margem, 0)
  c.lineTo(margem, altura)
  c.stroke()

  const esquerda = margem + (estreito ? 14 : 20)
  c.fillStyle = '#7a1212'
  c.font = '700 22px "Cinzel Decorative", Cinzel, serif'
  c.fillText(titulo || 'Documento', esquerda, 50)

  c.fillStyle = '#2a1a0c'
  c.font = '500 18px "EB Garamond", Georgia, serif'
  const maximo = largura - esquerda - 28
  let y = 90
  for (const paragrafo of texto.split('\n')) {
    if (y > altura - 20) break
    if (!paragrafo.trim()) {
      y += 12
      continue
    }
    let atual = ''
    for (const palavra of paragrafo.split(' ')) {
      const teste = atual ? `${atual} ${palavra}` : palavra
      if (c.measureText(teste).width > maximo && atual) {
        if (y < altura - 20) c.fillText(atual, esquerda, y)
        y += linha
        atual = palavra
      } else atual = teste
    }
    if (atual && y < altura - 20) {
      c.fillText(atual, esquerda, y)
      y += linha
    }
  }
  return canvas.toDataURL('image/png')
}

interface OpcoesDoAmassar {
  papel: RefObject<HTMLDivElement | null>
  lixeira: RefObject<HTMLDivElement | null>
  /** O título e o texto do documento agora (para a textura do papel). */
  conteudo: () => { titulo: string; texto: string }
  /** O papel caiu na lixeira, ou a pessoa pediu pelo teclado ou com o movimento reduzido. */
  onExcluir: () => void
}

/**
 * "Puxe para amassar": segurar a orelha do papel troca a folha por um PaperCrumple (React Bits)
 * no mesmo lugar, já amassando sob o dedo; soltar na lixeira chama `onExcluir`, soltar fora
 * devolve a folha. Se o WebGL falhar, `semPapel` fica true e a tela usa só o botão.
 */
export function useAmassar({ papel, lixeira, conteudo, onExcluir }: OpcoesDoAmassar) {
  const [cena, setCena] = useState<Cena | null>(null)
  const [semPapel, setSemPapel] = useState(false)
  const [estadoDaLixeira, setEstadoDaLixeira] = useState<EstadoDaLixeira>('parada')
  const raiz = useRef<HTMLDivElement>(null)
  const ponteiro = useRef<Ponteiro | null>(null)
  const ultimo = useRef({ x: 0, y: 0 })
  const segurando = useRef(false)
  const som = useRef<HTMLAudioElement | null>(null)
  const tempos = useRef<number[]>([])

  useEffect(() => {
    const audio = new Audio(SOM)
    audio.preload = 'none'
    som.current = audio
    const pendentes = tempos.current
    return () => {
      audio.pause()
      pendentes.forEach((t) => window.clearTimeout(t))
    }
  }, [])

  const depois = (ms: number, fazer: () => void) => {
    tempos.current.push(window.setTimeout(fazer, ms))
  }

  const sobreALixeira = () => {
    const r = lixeira.current?.getBoundingClientRect()
    if (!r) return false
    const { x, y } = ultimo.current
    return (
      x > r.left - FOLGA_DA_LIXEIRA &&
      x < r.right + FOLGA_DA_LIXEIRA &&
      y > r.top - FOLGA_DA_LIXEIRA &&
      y < r.bottom + FOLGA_DA_LIXEIRA
    )
  }

  const encerrar = () => {
    ponteiro.current = null
    segurando.current = false
    setCena(null)
    setEstadoDaLixeira('parada')
  }

  // Enquanto a cena existe, segue o ponteiro (com a captura, os eventos ainda sobem até a janela).
  const aoMover = useEffectEvent((e: PointerEvent) => {
    ultimo.current = { x: e.clientX, y: e.clientY }
    const p = ponteiro.current
    if (p?.id === e.pointerId) ponteiro.current = { ...p, x: e.clientX, y: e.clientY }
    if (segurando.current) setEstadoDaLixeira(sobreALixeira() ? 'pronta' : 'ativa')
  })

  // Soltou antes de o papel ficar pronto: desiste.
  const aoSoltar = useEffectEvent((e: PointerEvent) => {
    if (ponteiro.current?.id === e.pointerId && !segurando.current) encerrar()
  })

  const temCena = !!cena
  useEffect(() => {
    if (!temCena) return
    const mover = (e: PointerEvent) => aoMover(e)
    const soltar = (e: PointerEvent) => aoSoltar(e)
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)
    return () => {
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', soltar)
    }
  }, [temCena])

  /**
   * Quando o PaperCrumple fica pronto, passa para ele o mesmo toque que começou na orelha.
   * Devolve false enquanto ele ainda está carregando.
   */
  const passarOToque = useEffectEvent((): boolean => {
    const p = ponteiro.current
    if (!p || !cena) return true
    const pronto = raiz.current?.querySelector<HTMLElement>('[data-status="ready"]')
    const alvo = pronto?.querySelector<HTMLButtonElement>('button:not(:disabled)')
    if (!alvo) return false
    // O ponto precisa cair no papel; perto da orelha, se o dedo já saiu dele.
    const r = cena.papel
    const x = Math.min(r.left + r.width - 12, Math.max(r.left + 12, p.x))
    const y = Math.min(r.top + r.height - 12, Math.max(r.top + 12, p.y))
    alvo.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: p.id,
        pointerType: p.tipo,
        isPrimary: true,
        button: 0,
        buttons: 1,
        clientX: x,
        clientY: y,
        bubbles: true,
        cancelable: true,
      }),
    )
    if (alvo.dataset.held !== 'true') encerrar()
    return true
  })

  useEffect(() => {
    if (!temCena) return
    let quadro = 0
    const esperar = () => {
      if (!passarOToque()) quadro = requestAnimationFrame(esperar)
    }
    quadro = requestAnimationFrame(esperar)
    return () => cancelAnimationFrame(quadro)
  }, [temCena])

  const aoMudar = (estado: PaperCrumpleState) => {
    if (estado === 'holding') {
      segurando.current = true
      setEstadoDaLixeira(sobreALixeira() ? 'pronta' : 'ativa')
      const audio = som.current
      if (audio) {
        audio.currentTime = 0
        audio.volume = 0.85
        void audio.play().catch(() => {})
      }
      return
    }
    if (!segurando.current) return
    segurando.current = false
    ponteiro.current = null
    if (sobreALixeira()) {
      // O papel encolhe para dentro da lixeira, que "engole" e só então pergunta.
      const ponto = { ...ultimo.current }
      setCena((c) => c && { ...c, sumindo: ponto })
      setEstadoDaLixeira('engolindo')
      depois(350, () => {
        setCena(null)
        onExcluir()
      })
      depois(450, () => setEstadoDaLixeira('parada'))
    } else {
      setEstadoDaLixeira('parada')
      // Espera o papel voltar para o lugar antes de mostrar a folha de novo.
      depois(650, () => setCena(null))
    }
  }

  const aoFalhar = () => {
    setSemPapel(true)
    encerrar()
  }

  const puxar = (e: EventoDoPonteiro<HTMLButtonElement>) => {
    if (e.button !== 0 || cena) return
    if (reduzMovimento()) {
      onExcluir()
      return
    }
    const folha = papel.current
    if (!folha) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const r = folha.getBoundingClientRect()
    const largura = window.innerWidth
    const altura = window.innerHeight
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    const w = Math.max(2 * Math.max(cx, largura - cx), r.width + 96)
    const h = Math.max(2 * Math.max(cy, altura - cy), r.height + 96)
    const { titulo, texto } = conteudo()
    ponteiro.current = { id: e.pointerId, x: e.clientX, y: e.clientY, tipo: e.pointerType }
    ultimo.current = { x: e.clientX, y: e.clientY }
    setCena({
      src: fotoDoPapel(r.width, r.height, titulo, texto),
      papel: { left: r.left, top: r.top, width: r.width, height: r.height },
      cena: { left: cx - w / 2, top: cy - h / 2, width: w, height: h },
      sumindo: null,
    })
  }

  const tecla = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    onExcluir()
  }

  const preparar = () => void carregarPapel()

  return {
    semPapel,
    /** A folha some enquanto o PaperCrumple está no lugar dela. */
    amassando: !!cena,
    estadoDaLixeira,
    orelha: { onPointerDown: puxar, onKeyDown: tecla, onPointerEnter: preparar, onFocus: preparar },
    /** O que a `CenaDoPapel` desenha por cima da tela (null fora do gesto). */
    cena: cena && { ...cena, raiz, onStateChange: aoMudar, onError: aoFalhar },
  }
}
