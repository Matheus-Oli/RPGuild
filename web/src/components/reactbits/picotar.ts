import { reduzMovimento } from '@/lib/movimento'

/*
 * O picotador do React Bits (https://reactbits.dev/micro/shredder) sem a lista de arrastar: recebe
 * uma linha que já está na página, desce ela por uma fenda e solta as tiras de papel. Tudo é
 * desenhado num canvas por cima da página, com uma foto da linha.
 */

/** Espera o modal da confirmação sumir (ms). */
const ESPERA = 260
/** Sobra dos lados do canvas, para as tiras que abrem (px). */
const SOBRA = 40
/** Altura em que as tiras caem e somem (px). */
const QUEDA = 150
const FENDA = 4
const LARGURA_DA_TIRA = 10
/** Velocidade da linha entrando na fenda (px/s); começa com um puxão. */
const VELOCIDADE = 90
const PUXAO = 2.2
/** Pedaço reto de cada tira curva (px). */
const PEDACO = 2
const GRAU = Math.PI / 180

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const chegar = (de: number, ate: number, dt: number, tau: number) =>
  de + (ate - de) * (1 - Math.exp(-dt / tau))
const suave = (t: number) => {
  const u = clamp(t, 0, 1)
  return u * u * (3 - 2 * u)
}
const sorteio = (min: number, max: number) => min + Math.random() * (max - min)
const lado = () => (Math.random() < 0.5 ? -1 : 1)
const esperar = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))

const arquivos = new Map<string, Promise<string>>()

/** O arquivo como `data:`: dentro da foto (um SVG), nada é buscado da rede. */
function comoData(url: string): Promise<string> {
  const pronto = arquivos.get(url)
  if (pronto) return pronto
  const busca = fetch(url)
    .then((r) => r.blob())
    .then(
      (blob) =>
        new Promise<string>((ok, erro) => {
          const leitor = new FileReader()
          leitor.onload = () => ok(leitor.result as string)
          leitor.onerror = erro
          leitor.readAsDataURL(blob)
        }),
    )
  arquivos.set(url, busca)
  busca.catch(() => arquivos.delete(url))
  return busca
}

/** As fontes já carregadas que a linha usa: sem elas, a foto sai com outra letra. */
async function fontesDe(elementos: Element[]): Promise<string> {
  const usadas = new Set(
    elementos.flatMap((el) =>
      getComputedStyle(el)
        .fontFamily.split(',')
        .map((f) => f.trim().replace(/["']/g, '')),
    ),
  )
  const carregadas = new Set(
    [...document.fonts]
      .filter((f) => f.status === 'loaded')
      .map((f) => `${f.family.replace(/["']/g, '')}|${f.style}|${f.unicodeRange}`),
  )
  const regras: Promise<string>[] = []
  for (const folha of document.styleSheets) {
    let lista: CSSRuleList
    try {
      lista = folha.cssRules
    } catch {
      continue // folha de outro site
    }
    for (const regra of lista) {
      if (!(regra instanceof CSSFontFaceRule)) continue
      const estilo = regra.style
      const familia = estilo.getPropertyValue('font-family').replace(/["']/g, '')
      const faixa = estilo.getPropertyValue('unicode-range') || 'U+0-10FFFF'
      const forma = estilo.getPropertyValue('font-style') || 'normal'
      if (!usadas.has(familia) || !carregadas.has(`${familia}|${forma}|${faixa}`)) continue
      const endereco = /url\(["']?([^"')]+)["']?\)/.exec(estilo.getPropertyValue('src'))?.[1]
      if (!endereco) continue
      regras.push(
        comoData(new URL(endereco, folha.href ?? document.baseURI).href).then(
          (data) =>
            `@font-face{font-family:"${familia}";font-style:${forma};font-weight:${estilo.getPropertyValue('font-weight') || 'normal'};unicode-range:${faixa};src:url(${data})}`,
        ),
      )
    }
  }
  return (await Promise.all(regras)).join('')
}

/** Uma foto do elemento como ele está na tela. */
async function fotografar(el: HTMLElement, L: number, A: number, escala: number) {
  const copia = el.cloneNode(true) as HTMLElement
  const de = [el, ...el.querySelectorAll<HTMLElement>('*')]
  const para = [copia, ...copia.querySelectorAll<HTMLElement>('*')]
  de.forEach((origem, i) => {
    const estilo = getComputedStyle(origem)
    for (const nome of estilo) para[i].style.setProperty(nome, estilo.getPropertyValue(nome))
    para[i].style.transition = 'none'
    para[i].style.animation = 'none'
  })
  Object.assign(copia.style, { margin: '0', width: `${L}px`, height: `${A}px` })
  copia.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml')
  const fontes = await fontesDe(de)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${A}"><style>${fontes}</style><foreignObject width="${L}" height="${A}">${new XMLSerializer().serializeToString(copia)}</foreignObject></svg>`
  const imagem = new Image()
  imagem.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await imagem.decode()
  const foto = document.createElement('canvas')
  foto.width = Math.ceil(L * escala)
  foto.height = Math.ceil(A * escala)
  const ctx = foto.getContext('2d')!
  // O papel da linha: ela é transparente na lista, e as tiras precisam de um fundo.
  ctx.fillStyle = getComputedStyle(el).getPropertyValue('--papiro-escuro') || '#ddd'
  ctx.beginPath()
  ctx.roundRect(0, 0, foto.width, foto.height, 12 * escala)
  ctx.fill()
  // Um pouco de tinta por cima: no tema escuro, o papel puro quase some no fundo.
  ctx.globalAlpha = 0.12
  ctx.fillStyle = getComputedStyle(el).getPropertyValue('--tinta') || '#888'
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.drawImage(imagem, 0, 0, foto.width, foto.height)
  return foto
}

interface Tira {
  x: number
  largura: number
  solta: boolean
  curva: number
  onda: number
  frequencia: number
  fase: number
  a: number
  b: number
  px: number
  py: number
  vx: number
  vy: number
  angulo: number
  repouso: number
  miolo: number
  opacidade: number
}

const criarTiras = (L: number): Tira[] => {
  const quantas = Math.max(1, Math.round(L / LARGURA_DA_TIRA))
  const largura = L / quantas
  return Array.from({ length: quantas }, (_, i) => ({
    x: i * largura,
    largura,
    solta: false,
    curva: lado() * sorteio(0.35, 0.9) * GRAU,
    onda: sorteio(1.5, 4) * GRAU,
    frequencia: (Math.PI * 2) / sorteio(34, 60),
    fase: sorteio(0, Math.PI * 2),
    a: Math.random(),
    b: Math.random(),
    px: 0,
    py: 0,
    vx: 0,
    vy: 0,
    angulo: 0,
    repouso: lado() * sorteio(0.15, 0.6),
    miolo: 1,
    opacidade: 1,
  }))
}

/** Desenha o pedaço de baixo da tira (`comprimento` px), curvando de cima para baixo. */
function desenharTira(
  ctx: CanvasRenderingContext2D,
  foto: HTMLCanvasElement,
  escala: number,
  t: Tira,
  A: number,
  comprimento: number,
  tempo: number,
  rasgo: number,
  base: DOMMatrix,
) {
  const largura = t.largura * t.miolo
  const sx = (t.x + (t.largura - largura) / 2) * escala
  const balanco = (3 + 9 * t.a) * rasgo
  const ritmo = tempo * (1.6 + t.a * 2.2) + t.a * 6.28
  let { px: x, py: y } = t
  ctx.globalAlpha = t.opacidade
  for (let d = 0; d < comprimento; d += PEDACO) {
    const h = Math.min(PEDACO, comprimento - d)
    const angulo = t.angulo + t.curva * d + t.onda * Math.sin(d * t.frequencia + t.fase)
    const [cos, sen] = [Math.cos(angulo), Math.sin(angulo)]
    const vento = balanco * Math.sin(d * 0.045 + ritmo)
    ctx.setTransform(base)
    ctx.transform(cos, -sen, sen, cos, x + vento * cos, y - vento * sen)
    ctx.drawImage(
      foto,
      sx,
      (A - comprimento + d) * escala,
      largura * escala,
      h * escala,
      -largura / 2,
      0,
      largura,
      h + 0.4,
    )
    x += sen * h
    y += cos * h
  }
  ctx.globalAlpha = 1
}

/**
 * Pica a linha: ela desce pela fenda, as tiras caem e a lista fecha o espaço. A promessa termina
 * quando a linha já entrou inteira (as tiras ainda caem). Com o movimento reduzido, ou se a foto
 * falhar, termina na hora e a linha só some da lista.
 */
export async function picotar(linha: HTMLElement): Promise<void> {
  if (reduzMovimento()) return
  const escala = Math.min(2, window.devicePixelRatio || 1)
  const { offsetWidth: L, offsetHeight: A } = linha
  if (!L || !A) return
  let foto: HTMLCanvasElement
  try {
    ;[foto] = await Promise.all([fotografar(linha, L, A, escala), esperar(ESPERA)])
  } catch {
    return
  }
  if (!linha.isConnected) return

  const canvas = document.createElement('canvas')
  const [cw, ch] = [L + SOBRA * 2, A + FENDA + QUEDA]
  canvas.width = Math.ceil(cw * escala)
  canvas.height = Math.ceil(ch * escala)
  canvas.setAttribute('aria-hidden', 'true')
  // Abaixo dos modais (70), acima da janela de documentos da ficha.
  canvas.style.cssText = `position:fixed;left:0;top:0;z-index:69;width:${cw}px;height:${ch}px;pointer-events:none`
  const ctx = canvas.getContext('2d')!
  const cor = getComputedStyle(linha).getPropertyValue('--vinho') || '#7a1f1f'
  const base = new DOMMatrix([escala, 0, 0, escala, SOBRA * escala, 0])
  const tiras = criarTiras(L)

  /** A linha acompanha a rolagem da página; depois que sai da lista, fica onde estava. */
  const item = linha.closest('li') ?? linha
  const seguir = () => {
    if (!item.isConnected) return
    const { left, top } = item.getBoundingClientRect()
    canvas.style.transform = `translate(${left - SOBRA}px, ${top}px)`
  }
  seguir()
  document.body.append(canvas)
  linha.style.visibility = 'hidden'

  return new Promise((terminar) => {
    let antes = performance.now()
    let tempo = 0
    /** Quanto a linha já desceu (px). */
    let desceu = 0
    let entrou = false
    let sumindo = 0

    const passo = (agora: number) => {
      const dt = clamp((agora - antes) / 1000, 0, 0.05)
      antes = agora
      tempo += dt
      seguir()
      const abrindo = suave(tempo / 0.16)
      const v = tempo < 0.16 ? 0 : VELOCIDADE * (1 + (PUXAO - 1) * Math.exp(-(tempo - 0.16) / 0.14))
      desceu += v * dt

      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.setTransform(base)

      if (desceu < A) {
        const treme = v ? Math.sin(tempo * 150) * 0.5 : 0
        const sobra = A - desceu
        ctx.drawImage(foto, 0, 0, L * escala, sobra * escala, treme, desceu, L, sobra)
      } else if (!entrou) {
        entrou = true
        // O espaço da linha (e da pasta aberta) fecha enquanto as tiras caem.
        item.style.overflow = 'hidden'
        item
          .animate([{ height: `${item.offsetHeight}px` }, { height: '0px' }], {
            duration: 220,
            easing: 'cubic-bezier(.2,.8,.2,1)',
            fill: 'forwards',
          })
          .finished.then(
            () => terminar(),
            () => terminar(),
          )
      }

      const saida = A + FENDA
      let vivas = 0
      for (const t of tiras) {
        if (t.opacidade <= 0.01) continue
        vivas++
        let comprimento = Math.min(desceu, A)
        let rasgo = 0
        if (!t.solta) {
          t.px = t.x + t.largura / 2
          t.py = saida
          t.angulo = Math.sin(tempo * 6 + t.fase) * 0.03 * suave(comprimento / 40)
          if (entrou) {
            t.solta = true
            t.vy = v
            t.vx = sorteio(-20, 20)
          }
        } else {
          comprimento = A
          rasgo = Math.pow(clamp((t.py - saida + A / 2) / QUEDA, 0, 1), 1.2)
          t.vy = chegar(t.vy, 110 + t.a * 170, dt, 0.25)
          t.vx = chegar(t.vx, (t.b - 0.5) * 220 * rasgo, dt, 0.4)
          t.px += t.vx * dt
          t.py += t.vy * dt
          t.angulo = chegar(t.angulo, t.repouso, dt, 0.5)
          t.miolo = 1 - suave(rasgo / 0.85) * (0.8 - t.a * 0.16)
          t.opacidade = 1 - suave((rasgo - 0.55) / 0.4)
        }
        if (comprimento > 0)
          desenharTira(ctx, foto, escala, t, A, comprimento, tempo, rasgo, base)
      }

      if (entrou) sumindo += dt
      const fenda = abrindo * (1 - suave(sumindo / 0.25))
      if (fenda > 0) {
        ctx.setTransform(base)
        ctx.globalAlpha = fenda
        ctx.fillStyle = cor
        ctx.beginPath()
        const metade = ((L + 12) / 2) * abrindo
        ctx.roundRect(L / 2 - metade, A, metade * 2, FENDA, FENDA / 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      if (vivas) requestAnimationFrame(passo)
      else canvas.remove()
    }
    requestAnimationFrame(passo)
  })
}
