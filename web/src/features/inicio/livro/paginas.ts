import { CanvasTexture, SRGBColorSpace } from 'three'

/** Arte do livro (enviada pelo Matheus). Proporção 2:3. */
export const IMAGENS_DO_LIVRO = {
  capa: '/img/inicio/livro/capa.webp',
  contracapa: '/img/inicio/livro/contracapa.webp',
  lombada: '/img/inicio/livro/lombada.webp',
} as const

export interface PaginaDesenhada {
  /** Linha pequena acima do título. */
  rotulo?: string
  titulo: string
  paragrafos: string[]
  /** Frase em itálico no pé da página. */
  rodape?: string
}

/**
 * Faces de dentro do livro, desenhadas em canvas. Ordem: verso da capa, páginas 1 a 4 e
 * contracapa interna. Para trocar uma face por imagem, basta mudar o texto aqui ou trocar
 * a textura em CenaDoLivro.
 */
export const PAGINAS: PaginaDesenhada[] = [
  {
    rotulo: 'Ex libris',
    titulo: 'Diário do Mestre',
    paragrafos: [
      'Este diário pertence à sua mesa.',
      'Aqui ficam as campanhas, as fichas, as rolagens e as sessões de cada aventura.',
    ],
    rodape: 'Vire a página para começar.',
  },
  {
    rotulo: 'I · Campanhas',
    titulo: 'Cada mesa, uma página',
    paragrafos: [
      'O mestre cria a campanha, escolhe capa e sinopse e convida os amigos da Taberna.',
      'Jogadores, fichas, sessões e documentos ficam reunidos num lugar só da campanha.',
    ],
  },
  {
    rotulo: 'II · Fichas',
    titulo: 'Contas feitas',
    paragrafos: [
      'Criação passo a passo, atributos, perícias, recursos e inventário calculados na hora.',
      'O mestre acompanha as fichas da mesa em tempo real.',
    ],
  },
  {
    rotulo: 'III · Na sessão',
    titulo: 'Todos à mesa',
    paragrafos: [
      'Mapa, fichas, dados, voz e música numa tela só, com a mesa inteira ouvindo a mesma trilha.',
      'O sorteio dos dados é feito no servidor e fica no histórico, sem que ninguém possa editar.',
    ],
  },
  {
    rotulo: 'IV · Entre as sessões',
    titulo: 'A história continua',
    paragrafos: [
      'A conversa segue no chat, e a lore da campanha fica guardada nos documentos.',
      'O mestre marca a data, cada um responde, e na Taberna você monta a próxima mesa.',
    ],
  },
  {
    titulo: 'RPGuild',
    paragrafos: [],
    rodape: 'Porque toda grande jornada merece ser registrada.',
  },
]

const LARGURA = 800
const ALTURA = 1200
const TINTA = '#2b1a0e'
const VINHO = '#7a1212'

function quebrarLinhas(ctx: CanvasRenderingContext2D, texto: string, largura: number) {
  const linhas: string[] = []
  let atual = ''
  for (const palavra of texto.split(' ')) {
    const teste = atual ? `${atual} ${palavra}` : palavra
    if (ctx.measureText(teste).width > largura && atual) {
      linhas.push(atual)
      atual = palavra
    } else atual = teste
  }
  if (atual) linhas.push(atual)
  return linhas
}

/** Papel antigo: gradiente, manchas leves e moldura fina. */
function desenharPapel(ctx: CanvasRenderingContext2D, semente: number) {
  const fundo = ctx.createLinearGradient(0, 0, LARGURA, ALTURA)
  fundo.addColorStop(0, '#f4ecdb')
  fundo.addColorStop(1, '#e6d7b8')
  ctx.fillStyle = fundo
  ctx.fillRect(0, 0, LARGURA, ALTURA)

  // Manchas determinísticas (cada página com as suas).
  let s = semente * 9301 + 49297
  const aleatorio = () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
  for (let i = 0; i < 26; i++) {
    const x = aleatorio() * LARGURA
    const y = aleatorio() * ALTURA
    const r = 30 + aleatorio() * 140
    const mancha = ctx.createRadialGradient(x, y, 0, x, y, r)
    mancha.addColorStop(0, `rgba(150, 110, 60, ${0.035 + aleatorio() * 0.04})`)
    mancha.addColorStop(1, 'rgba(150, 110, 60, 0)')
    ctx.fillStyle = mancha
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }

  // Borda escurecida.
  const vinheta = ctx.createRadialGradient(
    LARGURA / 2,
    ALTURA / 2,
    ALTURA * 0.35,
    LARGURA / 2,
    ALTURA / 2,
    ALTURA * 0.75,
  )
  vinheta.addColorStop(0, 'rgba(90, 60, 30, 0)')
  vinheta.addColorStop(1, 'rgba(90, 60, 30, 0.22)')
  ctx.fillStyle = vinheta
  ctx.fillRect(0, 0, LARGURA, ALTURA)

  ctx.strokeStyle = 'rgba(122, 18, 18, 0.45)'
  ctx.lineWidth = 2
  ctx.strokeRect(48, 48, LARGURA - 96, ALTURA - 96)
  ctx.lineWidth = 1
  ctx.strokeRect(60, 60, LARGURA - 120, ALTURA - 120)
}

function desenharLosango(ctx: CanvasRenderingContext2D, y: number) {
  ctx.save()
  ctx.strokeStyle = 'rgba(122, 18, 18, 0.6)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(LARGURA / 2 - 130, y)
  ctx.lineTo(LARGURA / 2 - 18, y)
  ctx.moveTo(LARGURA / 2 + 18, y)
  ctx.lineTo(LARGURA / 2 + 130, y)
  ctx.stroke()
  ctx.translate(LARGURA / 2, y)
  ctx.rotate(Math.PI / 4)
  ctx.strokeRect(-7, -7, 14, 14)
  ctx.restore()
}

function desenharPagina(canvas: HTMLCanvasElement, pagina: PaginaDesenhada, indice: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  desenharPapel(ctx, indice + 1)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const ehFim = pagina.paragrafos.length === 0

  let y = ehFim ? 520 : 230
  if (pagina.rotulo) {
    ctx.fillStyle = VINHO
    ctx.font = "700 30px 'Cinzel Variable', Cinzel, serif"
    ctx.letterSpacing = '5px'
    ctx.fillText(pagina.rotulo.toUpperCase(), LARGURA / 2, y)
    ctx.letterSpacing = '0px'
    y += 92
  }

  ctx.fillStyle = TINTA
  ctx.font = `700 ${ehFim ? 84 : 58}px 'Cinzel Variable', Cinzel, serif`
  for (const linha of quebrarLinhas(ctx, pagina.titulo, LARGURA - 200)) {
    ctx.fillText(linha, LARGURA / 2, y)
    y += 70
  }

  desenharLosango(ctx, y)
  y += 90

  ctx.font = "400 38px 'EB Garamond', Garamond, serif"
  ctx.fillStyle = 'rgba(43, 26, 14, 0.9)'
  for (const paragrafo of pagina.paragrafos) {
    for (const linha of quebrarLinhas(ctx, paragrafo, LARGURA - 220)) {
      ctx.fillText(linha, LARGURA / 2, y)
      y += 54
    }
    y += 30
  }

  if (pagina.rodape) {
    ctx.font = "italic 500 36px 'EB Garamond', Garamond, serif"
    ctx.fillStyle = VINHO
    let yRodape = ehFim ? y + 20 : ALTURA - 190
    for (const linha of quebrarLinhas(ctx, pagina.rodape, LARGURA - 240)) {
      ctx.fillText(linha, LARGURA / 2, yRodape)
      yRodape += 50
    }
  }

  // Número da página (o verso da capa e a contracapa interna não têm).
  if (indice > 0 && indice < PAGINAS.length - 1) {
    ctx.font = "500 30px 'EB Garamond', Garamond, serif"
    ctx.fillStyle = 'rgba(43, 26, 14, 0.6)'
    ctx.fillText(String(indice), LARGURA / 2, ALTURA - 96)
  }
}

/**
 * Cria as texturas das páginas. Desenha na hora e de novo quando as fontes do site
 * terminam de carregar (`aoAtualizar` pede um novo quadro para a cena).
 */
export function criarTexturasDasPaginas(aoAtualizar: () => void) {
  const canvases = PAGINAS.map(() => {
    const c = document.createElement('canvas')
    c.width = LARGURA
    c.height = ALTURA
    return c
  })
  const texturas = canvases.map((c) => {
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 4
    return t
  })
  const desenhar = () => {
    canvases.forEach((c, i) => desenharPagina(c, PAGINAS[i], i))
    texturas.forEach((t) => (t.needsUpdate = true))
    aoAtualizar()
  }
  desenhar()
  let ativo = true
  void Promise.all([
    document.fonts.load("700 58px 'Cinzel Variable'"),
    document.fonts.load("400 38px 'EB Garamond'"),
    document.fonts.load("italic 500 36px 'EB Garamond'"),
  ])
    .then(() => {
      if (ativo) desenhar()
    })
    .catch(() => {})
  return {
    texturas,
    descartar: () => {
      ativo = false
      texturas.forEach((t) => t.dispose())
    },
  }
}
