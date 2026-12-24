import { medir, type Letra } from './fontes'

/** Um parágrafo de uma caixa da folha: o rótulo sai em negrito. */
export interface Paragrafo {
  r?: string
  t: string
}

export interface EstiloDoTexto {
  letra: Letra
  tamanho: number
  negrito?: boolean
  cor?: string
  ancora?: 'inicio' | 'meio' | 'fim'
  /** Espaço a mais entre as letras. */
  entreLetras?: number
  /** Não passa desta largura: a letra diminui. */
  maximo?: number
}

export interface EstiloDaForma {
  cor?: string
  fundo?: string
  espessura?: number
  opacidade?: number
}

interface Trecho {
  texto: string
  letra: Letra
  negrito: boolean
  largura: number
}

/** O que os arquivos de letra (só o alfabeto latino) têm. */
const FORA_DO_LATIM =
  /[^\u0020-\u007e\u00a0-\u00ff\u0131\u0152\u0153\u2013\u2014\u2018-\u201e\u2022\u2026\u2039\u203a\u20ac\u2122\u2212]+/gu
/** Emoji colorido não existe em nenhuma das letras: some, em vez de virar um quadrado vazio. */
const EMOJI = /[\u{1f000}-\u{1faff}]|\ufe0f|\u200d/gu

const escapar = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const n = (v: number) => String(Math.round(v * 100) / 100)

function emTrechos(texto: string, letra: Letra, tamanho: number, negrito: boolean): Trecho[] {
  const saida: Trecho[] = []
  const por = (t: string, l: Letra) => {
    if (t) saida.push({ texto: t, letra: l, negrito, largura: medir(t, l, tamanho, negrito) })
  }
  let fim = 0
  for (const m of texto.matchAll(FORA_DO_LATIM)) {
    por(texto.slice(fim, m.index), letra)
    por(m[0], 'DejaVu')
    fim = m.index + m[0].length
  }
  por(texto.slice(fim), letra)
  return saida
}

/** As palavras seguidas na mesma letra viram um texto só (dá para buscar e copiar no PDF). */
function juntarIguais(trechos: Trecho[]): Trecho[] {
  const saida: Trecho[] = []
  for (const t of trechos) {
    const anterior = saida.at(-1)
    if (anterior && anterior.letra === t.letra && anterior.negrito === t.negrito)
      saida[saida.length - 1] = {
        ...t,
        texto: anterior.texto + t.texto,
        largura: anterior.largura + t.largura,
      }
    else saida.push(t)
  }
  return saida
}

const limpar = (t: string) => t.replace(EMOJI, '').replace(/\s+/g, ' ')

/** As linhas de uma caixa de texto, já quebradas na largura. */
export function quebrar(
  paragrafos: Paragrafo[],
  largura: number,
  letra: Letra,
  tamanho: number,
): Trecho[][] {
  const linhas: Trecho[][] = []
  for (const { r, t } of paragrafos) {
    let linha: Trecho[] = []
    let x = 0
    const fechar = () => {
      linhas.push(linha)
      linha = []
      x = 0
    }
    const palavras = [
      ...(r
        ? limpar(`${r}:`)
            .split(' ')
            .map((p) => [p, true] as const)
        : []),
      ...limpar(t)
        .trim()
        .split(' ')
        .map((p) => [p, false] as const),
    ]
    for (const [palavra, negrito] of palavras) {
      const medida = (p: string) =>
        emTrechos(p, letra, tamanho, negrito).reduce((s, q) => s + q.largura, 0)
      let resto = palavra
      // Uma palavra maior que a caixa se parte.
      while (medida(resto) > largura && resto.length > 1) {
        if (x > 0) fechar()
        let corte = resto.length
        while (corte > 1 && medida(resto.slice(0, corte)) > largura)
          corte = Math.min(corte - 1, Math.ceil(corte * 0.9))
        linha = emTrechos(resto.slice(0, corte), letra, tamanho, negrito)
        fechar()
        resto = resto.slice(corte)
      }
      const comEspaco = x > 0 ? ` ${resto}` : resto
      const m = medida(comEspaco)
      if (x > 0 && x + m > largura) {
        fechar()
        linha = emTrechos(resto, letra, tamanho, negrito)
        x = medida(resto)
      } else {
        linha.push(...emTrechos(comEspaco, letra, tamanho, negrito))
        x += m
      }
    }
    if (linha.length) fechar()
  }
  return linhas
}

export const ENTRELINHA = 1.22

export type Linhas = ReturnType<typeof quebrar>

/** Uma página da folha, desenhada em SVG (1 unidade = 1 ponto). */
export class Pincel {
  private partes: string[] = []
  readonly largura: number
  readonly altura: number

  constructor(largura: number, altura: number) {
    this.largura = largura
    this.altura = altura
  }

  private estilo({ cor, fundo, espessura = 0.8, opacidade }: EstiloDaForma) {
    return `fill="${fundo ?? 'none'}"${cor ? ` stroke="${cor}" stroke-width="${n(espessura)}" stroke-linejoin="round" stroke-linecap="round"` : ''}${opacidade === undefined ? '' : ` opacity="${opacidade}"`}`
  }

  traco(d: string, estilo: EstiloDaForma) {
    this.partes.push(`<path d="${d}" ${this.estilo(estilo)}/>`)
  }

  retangulo(x: number, y: number, w: number, h: number, estilo: EstiloDaForma, raio = 0) {
    this.partes.push(
      `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${raio}" ${this.estilo(estilo)}/>`,
    )
  }

  elipse(x: number, y: number, rx: number, ry: number, estilo: EstiloDaForma) {
    this.partes.push(
      `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" ${this.estilo(estilo)}/>`,
    )
  }

  linha(x1: number, y1: number, x2: number, y2: number, cor: string, espessura = 0.6) {
    this.traco(`M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`, { cor, espessura })
  }

  /** A imagem cobre a caixa inteira; a sobra é cortada. */
  imagem(
    src: string,
    larguraDaImagem: number,
    alturaDaImagem: number,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const escala = Math.max(w / larguraDaImagem, h / alturaDaImagem)
    const [iw, ih] = [larguraDaImagem * escala, alturaDaImagem * escala]
    const id = `recorte${this.partes.length}`
    this.partes.push(
      `<clipPath id="${id}"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"/></clipPath>` +
        `<g clip-path="url(#${id})"><image href="${src}" x="${n(x + (w - iw) / 2)}" y="${n(y + (h - ih) / 2)}" width="${n(iw)}" height="${n(ih)}"/></g>`,
    )
  }

  private trechos(
    x: number,
    y: number,
    trechos: Trecho[],
    tamanho: number,
    cor: string,
    entre = 0,
  ) {
    for (const t of juntarIguais(trechos)) {
      // O espaço do começo se perde no desenho: ele vira distância.
      const texto = t.texto.trimStart()
      const recuo =
        texto.length < t.texto.length ? medir(' ', t.letra, tamanho, t.negrito) + entre : 0
      if (texto)
        this.partes.push(
          `<text x="${n(x + recuo)}" y="${n(y)}" font-family="${t.letra}" font-size="${n(tamanho)}"${t.negrito ? ' font-weight="bold"' : ''}${entre ? ` letter-spacing="${n(entre)}"` : ''} fill="${cor}">${escapar(texto)}</text>`,
        )
      x += t.largura + entre * [...t.texto].length
    }
  }

  /** Uma linha de texto; `y` é a base das letras. */
  texto(x: number, y: number, conteudo: string | number, e: EstiloDoTexto) {
    const texto = limpar(String(conteudo)).trim()
    if (!texto) return
    const { letra, negrito = false, cor = '#1a1a1a', entreLetras = 0, ancora = 'inicio' } = e
    const medida = (s: number) => {
      const t = emTrechos(texto, letra, s, negrito)
      return { t, w: t.reduce((a, b) => a + b.largura, 0) + entreLetras * [...texto].length }
    }
    let { tamanho } = e
    let { t, w } = medida(tamanho)
    if (e.maximo && w > e.maximo) {
      tamanho *= e.maximo / w
      ;({ t, w } = medida(tamanho))
    }
    const inicio = ancora === 'inicio' ? x : ancora === 'meio' ? x - (w - entreLetras) / 2 : x - w
    this.trechos(inicio, y, t, tamanho, cor, entreLetras)
  }

  linhas(x: number, y: number, linhas: Linhas, tamanho: number, cor = '#1a1a1a') {
    linhas.forEach((l, i) =>
      this.trechos(x, y + tamanho * (0.95 + i * ENTRELINHA), l, tamanho, cor),
    )
  }

  /**
   * Parágrafos dentro de uma caixa. A letra diminui até `minimo`; o que ainda não couber volta,
   * para a folha continuar em outra página.
   */
  caixaDeTexto(
    x: number,
    y: number,
    w: number,
    h: number,
    paragrafos: Paragrafo[],
    {
      letra,
      tamanho,
      minimo,
      cor,
    }: { letra: Letra; tamanho: number; minimo: number; cor?: string },
  ): Paragrafo[] {
    const cheios = paragrafos.filter((p) => p.t.trim() || p.r)
    const cabe = (ps: Paragrafo[], s: number, altura = h) =>
      quebrar(ps, w, letra, s).length * s * ENTRELINHA <= altura
    let s = tamanho
    while (s > minimo && !cabe(cheios, s)) s -= 0.25
    if (cabe(cheios, s)) {
      this.linhas(x, y, quebrar(cheios, w, letra, s), s, cor)
      return []
    }
    // Os parágrafos que cabem inteiros e, do próximo, as palavras que ainda cabem.
    const util = h - s * ENTRELINHA
    let quantos = cheios.length - 1
    while (quantos > 0 && !cabe(cheios.slice(0, quantos), s, util)) quantos--
    const inteiros = cheios.slice(0, quantos)
    const { r, t } = cheios[quantos]
    const palavras = t.split(' ')
    let [de, ate] = [0, palavras.length]
    while (de < ate) {
      const meio = Math.ceil((de + ate) / 2)
      if (cabe([...inteiros, { r, t: palavras.slice(0, meio).join(' ') }], s, util)) de = meio
      else ate = meio - 1
    }
    const comeco = de ? [{ r, t: palavras.slice(0, de).join(' ') }] : []
    this.linhas(x, y, quebrar([...inteiros, ...comeco], w, letra, s), s, cor)
    this.linhas(x, y + util, quebrar([{ t: 'Continua adiante…' }], w, letra, s), s, cor)
    return [
      { r: de ? undefined : r, t: palavras.slice(de).join(' ') },
      ...cheios.slice(quantos + 1),
    ]
  }

  svg() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.largura}" height="${this.altura}" viewBox="0 0 ${this.largura} ${this.altura}">${this.partes.join('')}</svg>`
  }
}

/** Uma parte da ficha que ocupa o espaço que precisar, em colunas. */
export interface Bloco {
  titulo: string
  paragrafos: Paragrafo[]
}

interface EstiloDasColunas {
  /** Abre uma página nova e diz onde as colunas começam (`inicio`: um y por coluna) e acabam. */
  novaPagina: () => { pincel: Pincel; x: number; largura: number; inicio: number[]; fim: number }
  vao: number
  /** Da borda da moldura até o texto. */
  recuo: { cima: number; baixo: number; lado: number }
  moldura: (p: Pincel, titulo: string, x: number, y: number, w: number, h: number) => void
  letra: Letra
  tamanho: number
  cor?: string
}

/**
 * Distribui os blocos em colunas, na mais vazia; o que não cabe inteiro se divide. Devolve a última
 * página e até onde ela foi usada.
 */
export function emColunas(
  blocos: Bloco[],
  e: EstiloDasColunas,
): { pincel: Pincel; y: number } | null {
  let pagina: ReturnType<typeof e.novaPagina> | null = null
  let ys: number[] = []
  const passo = e.tamanho * ENTRELINHA
  const extra = e.recuo.cima + e.recuo.baixo
  for (const bloco of blocos) {
    let { titulo } = bloco
    let resto: Linhas | null = null
    for (;;) {
      if (!pagina) {
        pagina = e.novaPagina()
        ys = [...pagina.inicio]
      }
      const w = (pagina.largura - e.vao * (ys.length - 1)) / ys.length
      resto ??= quebrar(bloco.paragrafos, w - 2 * e.recuo.lado, e.letra, e.tamanho)
      const col = ys.indexOf(Math.min(...ys))
      const cabem = Math.floor((pagina.fim - ys[col] - extra) / passo)
      if (cabem < Math.min(4, resto.length)) {
        pagina = null
        continue
      }
      const agora: Linhas = resto.slice(0, cabem)
      const h = agora.length * passo + extra
      const x = pagina.x + col * (w + e.vao)
      e.moldura(pagina.pincel, titulo, x, ys[col], w, h)
      pagina.pincel.linhas(x + e.recuo.lado, ys[col] + e.recuo.cima, agora, e.tamanho, e.cor)
      ys[col] += h + e.vao
      resto = resto.slice(cabem)
      if (!resto.length) break
      if (!titulo.endsWith(' (continuação)')) titulo += ' (continuação)'
    }
  }
  return pagina && { pincel: pagina.pincel, y: Math.max(...ys) }
}

/** O texto que a pessoa escreveu, um parágrafo por linha. */
export const paragrafos = (t: string): Paragrafo[] =>
  t
    .split('\n')
    .map((l) => ({ t: l.trim() }))
    .filter((p) => p.t)

/** Só os blocos com algo dentro. */
export const comTexto = (blocos: (Bloco | null | undefined | false)[]): Bloco[] =>
  blocos.filter((b): b is Bloco => !!b && b.paragrafos.some((p) => p.t.trim()))
