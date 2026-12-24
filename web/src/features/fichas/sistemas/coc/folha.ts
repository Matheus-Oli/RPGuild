import type { DesenharFolha } from '../../folha/folhaEmPdf'
import {
  comTexto,
  emColunas,
  paragrafos,
  Pincel,
  quebrar,
  type Bloco,
  type EstiloDoTexto,
} from '../../folha/pincel'
import {
  danoExtraDaArma,
  municaoAtual,
  periciaDoAtaque,
  textoDosCustos,
  usaMunicao,
} from './combate'
import { CAMPOS_DOS_ANTECEDENTES, PERICIAS, type Caracteristica, type DadosCoc } from './dados'
import {
  danoExtraECorpo,
  ehCriatura,
  epocaDa,
  financas,
  movimento,
  periciaNaEpoca,
  pmAtual,
  pmMaximo,
  pvAtual,
  pvMaximo,
  sanidadeAtual,
  sanidadeInicial,
  sanidadeMaxima,
  trio,
  valorDaOutraPericia,
  valorDaPericia,
} from './regras'
import {
  CAMPO_DOS_ANTECEDENTES,
  NOME_DA_CARACTERISTICA,
  NOME_DA_PERICIA,
  nomeDaOutraPericia,
} from './textos'

const [LARGURA, ALTURA] = [595, 842]
const TINTA = '#231d18'
const APAGADO = '#8a7f70'
const PAPEL = '#f6f1e4'
const SANGUE = '#8a1f1f'

const TITULO: EstiloDoTexto = { letra: 'Fell', tamanho: 15, cor: TINTA }
const ROTULO: EstiloDoTexto = { letra: 'Maquina', tamanho: 7.5, cor: TINTA }
const VALOR: EstiloDoTexto = { letra: 'Maquina', tamanho: 9, cor: SANGUE }

/** Números sempre iguais para a mesma semente: a borda não muda a cada download. */
function sorteio(semente: number) {
  let s = semente
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** Um tentáculo que sai da borda e se enrola: fica mais fino e mais curvo até a ponta. */
function tentaculo(
  p: Pincel,
  x: number,
  y: number,
  angulo: number,
  { tamanho, grossura, giro }: { tamanho: number; grossura: number; giro: number },
) {
  const PASSOS = 60
  const passo = tamanho / PASSOS
  const esquerda: string[] = []
  const direita: string[] = []
  const ventosas: [number, number, number][] = []
  for (let i = 0; i <= PASSOS; i++) {
    const t = i / PASSOS
    const g = (grossura / 2) * (1 - t) ** 0.75 + 0.25
    const [nx, ny] = [-Math.sin(angulo), Math.cos(angulo)]
    esquerda.push(`${(x + nx * g).toFixed(1)} ${(y + ny * g).toFixed(1)}`)
    direita.push(`${(x - nx * g).toFixed(1)} ${(y - ny * g).toFixed(1)}`)
    if (i % 4 === 2 && t < 0.85) {
      const lado = Math.sign(giro) * g * 0.45
      ventosas.push([x + nx * lado, y + ny * lado, g * 0.34])
    }
    // Começa quase reto, faz um S leve e fecha em espiral.
    angulo += giro * passo * (t < 0.3 ? -0.35 : 0.2 + 3.1 * (t - 0.3) ** 1.5)
    x += Math.cos(angulo) * passo
    y += Math.sin(angulo) * passo
  }
  p.traco(`M${esquerda.join('L')}L${direita.reverse().join('L')}Z`, {
    cor: TINTA,
    fundo: TINTA,
    espessura: 0.5,
  })
  for (const [vx, vy, r] of ventosas) {
    p.elipse(vx, vy, r, r, { fundo: PAPEL })
    p.elipse(vx, vy, r * 0.4, r * 0.4, { fundo: TINTA })
  }
}

/** O papel, com manchas leves, e os tentáculos nas beiradas. */
function papel(p: Pincel, semente: number) {
  const s = sorteio(semente)
  p.retangulo(0, 0, LARGURA, ALTURA, { fundo: PAPEL })
  for (let i = 0; i < 26; i++) {
    const r = 6 + s() * 42
    p.elipse(s() * LARGURA, s() * ALTURA, r, r * (0.5 + s() * 0.6), {
      fundo: '#c9b78d',
      opacidade: 0.07,
    })
  }
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const y = 70 + i * 88 + s() * 26
      tentaculo(p, lado < 0 ? -5 : LARGURA + 5, y, (lado < 0 ? 0 : Math.PI) + (s() - 0.5) * 1.1, {
        tamanho: 62 + s() * 26,
        grossura: 9 + s() * 6,
        giro: (s() < 0.5 ? -1 : 1) * 0.11,
      })
    }
  }
  for (let i = 0; i < 8; i++)
    tentaculo(p, 40 + i * 73 + s() * 14, ALTURA + 5, -Math.PI / 2 + (s() - 0.5) * 0.8, {
      tamanho: 66 + s() * 26,
      grossura: 11 + s() * 6,
      giro: (i % 2 ? 1 : -1) * 0.1,
    })
}

/** Um traço de pena: levemente torto e mais grosso no meio. */
function pena(p: Pincel, x1: number, x2: number, y: number, grossura = 0.9) {
  const m = (x1 + x2) / 2
  p.traco(`M${x1} ${y}Q${m} ${y - grossura} ${x2} ${y + 0.3}Q${m} ${y + grossura} ${x1} ${y}Z`, {
    fundo: TINTA,
  })
}

/** Caixa riscada à mão: dois contornos que não coincidem. */
function caixa(p: Pincel, x: number, y: number, w: number, h: number, espessura = 1) {
  p.traco(`M${x} ${y + 0.6}L${x + w + 0.8} ${y}L${x + w} ${y + h + 0.6}L${x - 0.6} ${y + h}Z`, {
    cor: TINTA,
    fundo: '#fffdf6',
    espessura,
  })
}

/** Valor, metade e um quinto, nas três casas. */
function casas(p: Pincel, x: number, y: number, w: number, h: number, valor: number | null) {
  caixa(p, x, y, w, h, 0.9)
  const larguras = [0.4, 0.3, 0.3]
  const partes =
    valor === null ? [] : Object.values(trio(valor) as unknown as Record<string, number>)
  let cx = x
  larguras.forEach((l, i) => {
    if (i) p.linha(cx, y + 1, cx, y + h - 1, TINTA, 0.5)
    if (partes[i] != null)
      p.texto(cx + (l * w) / 2, y + h / 2 + (i ? 2.3 : 3.2), partes[i], {
        ...VALOR,
        tamanho: Math.min(h * 0.72, i ? 8 : 11),
        ancora: 'meio',
        maximo: l * w - 2,
      })
    cx += l * w
  })
}

/** O nome da perícia; o comprido vai em duas linhas, com a letra um pouco menor. */
function nomeNaLinha(p: Pincel, nome: string, x: number, y: number, w: number) {
  const [umaLinha, letra, menor] = [7.4, 'Maquina', 5.9] as const
  if (quebrar([{ t: nome }], w, letra, umaLinha).length === 1)
    p.texto(x, y, nome, { ...ROTULO, tamanho: umaLinha })
  else {
    // A barra também quebra linha: "Rifles/Espingardas" não cabe inteira.
    const linhas = quebrar([{ t: nome.replaceAll('/', '/ ') }], w, letra, menor)
    if (linhas.length === 1) p.texto(x, y, nome, { ...ROTULO, tamanho: menor })
    else if (linhas.length > 2)
      p.linhas(x, y - 11.8, quebrar([{ t: nome.replaceAll('/', '/ ') }], w, letra, 4.6), 4.6, TINTA)
    else p.linhas(x, y - 11.2, linhas, menor, TINTA)
  }
}

/** Quadradinho de marcar. */
function marca(p: Pincel, x: number, y: number, marcada: boolean, lado = 6.5) {
  caixa(p, x, y, lado, lado, 0.7)
  if (marcada)
    p.traco(
      `M${x + 1.2} ${y + lado * 0.5}L${x + lado * 0.42} ${y + lado - 1.2}L${x + lado + 1.5} ${y - 1.5}`,
      {
        cor: SANGUE,
        espessura: 1.3,
      },
    )
}

/** A trilha de números, com o de agora circulado. */
function trilha(
  p: Pincel,
  {
    x,
    y,
    w,
    de,
    ate,
    atual,
    porLinha,
    passo,
  }: {
    x: number
    y: number
    w: number
    de: number
    ate: number
    atual: number
    porLinha: number
    passo: number
  },
) {
  const c = w / porLinha
  for (let v = de; v <= ate; v++) {
    const i = v - de
    const cx = x + (i % porLinha) * c + c / 2
    const cy = y + Math.floor(i / porLinha) * passo
    if (v === atual) p.elipse(cx, cy - 2.4, 6.2, 5.2, { cor: SANGUE, espessura: 1.4 })
    p.texto(cx, cy, String(v).padStart(2, '0'), {
      ...ROTULO,
      tamanho: 6.6,
      ancora: 'meio',
      cor: v === atual ? SANGUE : TINTA,
    })
  }
}

/** Um título entre dois arabescos. */
function titulo(p: Pincel, texto: string, x: number, w: number, y: number, tamanho = 16) {
  p.texto(x + w / 2, y, texto, { ...TITULO, tamanho, ancora: 'meio', maximo: w * 0.6 })
  const vao = Math.min(w * 0.31, texto.length * tamanho * 0.27 + 10)
  for (const lado of [-1, 1]) {
    const dentro = x + w / 2 + lado * vao
    const fora = x + w / 2 + (lado * w) / 2
    const meio = y - tamanho * 0.28
    pena(p, Math.min(dentro, fora), Math.max(dentro, fora), meio, 1.6)
    p.traco(
      `M${dentro} ${meio}q${lado * 3} -6 ${lado * 8} -4q${lado * 4} 2.5 0 4.5q${lado * -3} .5 ${lado * -2.5} -2`,
      { cor: TINTA, espessura: 0.9 },
    )
  }
}

export const desenharFolha: DesenharFolha<DadosCoc> = (d, ctx) => {
  const criatura = ehCriatura(d)
  const epoca = epocaDa(ctx.regras.era)
  const { danoExtra, corpo } = danoExtraECorpo(d)
  const paginas: Pincel[] = []
  const nova = () => {
    const pg = new Pincel(LARGURA, ALTURA)
    papel(pg, 7 + paginas.length * 13)
    paginas.push(pg)
    return pg
  }
  const sobras: Bloco[] = []
  const p = nova()
  const [X0, X1] = [48, LARGURA - 48]

  // Quem é
  const campo = (
    rotulo: string,
    valor: string | number | null,
    x: number,
    y: number,
    fim: number,
  ) => {
    p.texto(x, y, rotulo, { ...ROTULO, tamanho: 9 })
    const inicio = x + rotulo.length * 4.9 + 5
    pena(p, inicio, fim, y + 2)
    p.texto(inicio + 4, y - 0.5, valor ?? '', { ...VALOR, tamanho: 11, maximo: fim - inicio - 6 })
  }
  const xr = X1 - 86
  campo('Nome', ctx.nome, X0, 48, criatura ? xr - 14 : 268)
  if (criatura) {
    campo('Tipo', d.creature.type, X0, 74, xr - 14)
    campo('Ataques por rodada', d.creature.attacksPerRound, X0, 100, 268)
    campo('Sanidade ao ver', d.creature.sanityLoss, 278, 100, xr - 14)
  } else {
    campo('Jogador', ctx.jogador, 278, 48, xr - 14)
    campo('Idade', d.identity.age, X0, 74, 118)
    campo('Gênero', d.identity.gender, 126, 74, 232)
    campo('Ocupação', d.identity.occupation, 240, 74, xr - 14)
    campo('Residência', d.identity.residence, X0, 100, 238)
    campo('Local nasc.', d.identity.birthplace, 248, 100, xr - 14)
  }
  caixa(p, xr, 24, 86, 96, 1.6)
  if (ctx.retrato)
    p.imagem(ctx.retrato.src, ctx.retrato.largura, ctx.retrato.altura, xr + 4, 28, 78, 88)
  p.traco(`M${xr + 3} 27H${xr + 83}V117H${xr + 3}Z`, { cor: TINTA, espessura: 0.6 })
  for (const [cx, cy, a, b] of [
    [xr, 24, 1, 1],
    [xr + 86, 24, -1, 1],
    [xr, 120, 1, -1],
    [xr + 86, 120, -1, -1],
  ])
    p.traco(
      `M${cx - a * 4} ${cy + b * 13}q${a * -3} ${b * -14} ${a * 5} ${b * -15}q${a * 7} 0 ${a * 5} ${b * 6}q${a * -3} ${b * 3} ${a * -4} ${b * -1}M${cx + a * 13} ${cy - b * 4}q${a * -8} ${b * -4} ${a * -13} ${b * 2}`,
      { cor: TINTA, espessura: 1.3 },
    )

  // Características
  const linhasDeCaracteristicas: Caracteristica[][] = [
    ['str', 'siz', 'app', 'int'],
    ['con', 'dex', 'edu', 'pow'],
  ]
  linhasDeCaracteristicas.forEach((linha, i) =>
    linha.forEach((c, k) => {
      const x = X0 + k * 108
      const y = 132 + i * 34
      p.texto(x + 27, y + 18, NOME_DA_CARACTERISTICA[c].sigla, {
        ...TITULO,
        tamanho: 12,
        ancora: 'fim',
      })
      const escondida = criatura && d.creature.hidden.includes(c)
      casas(p, x + 32, y, 70, 26, escondida ? null : d.characteristics[c])
    }),
  )
  p.texto(X1 - 32, 140, 'Movimento', { ...ROTULO, ancora: 'meio' })
  caixa(p, X1 - 58, 145, 52, 46, 1.6)
  const passo = criatura && d.creature.move ? d.creature.move : movimento(d).valor
  // O da criatura pode vir com texto ("6 / 10 nadando"): vai em várias linhas.
  if (String(passo).length > 4)
    p.caixaDeTexto(X1 - 54, 149, 46, 40, [{ t: String(passo) }], {
      letra: 'Maquina',
      tamanho: 9.5,
      minimo: 6,
      cor: VALOR.cor ?? TINTA,
    })
  else p.texto(X1 - 32, 174, passo, { ...VALOR, tamanho: 20, ancora: 'meio', maximo: 46 })

  // Sanidade, vida, magia e sorte
  pena(p, X0, X1, 204, 1.4)
  const pv = pvMaximo(d)
  const pm = pmMaximo(d)
  const pontos = (
    x: number,
    w: number,
    nome: string,
    atual: number,
    maximo: number,
    topo: number,
  ) => {
    // Números demais para a trilha: ficam só os valores.
    if (maximo <= 39)
      trilha(p, {
        x,
        y: topo,
        w,
        de: 0,
        ate: Math.max(20, maximo),
        atual,
        porLinha: 5,
        passo: maximo > 24 ? 9 : 14,
      })
    else p.texto(x + w / 2, 256, atual, { ...VALOR, tamanho: 30, ancora: 'meio', maximo: w - 8 })
    p.texto(x + 6, 302, nome, { ...TITULO, tamanho: 12, maximo: w - 40 })
    caixa(p, x + w - 32, 288, 28, 20, 1.3)
    p.texto(x + w - 18, 302, maximo, { ...VALOR, tamanho: 12, ancora: 'meio', maximo: 24 })
  }
  const separar = (...xs: number[]) => xs.forEach((x) => p.linha(x, 210, x, 308, TINTA, 0.7))
  if (criatura) {
    pontos(X0 + 10, 110, 'PV máx.', pvAtual(d), pv, 224)
    pontos(X0 + 140, 110, 'PM máx.', pmAtual(d), pm, 224)
    separar(X0 + 130, X0 + 260)
    const notas = [
      ...CAMPOS_DOS_ANTECEDENTES.flatMap((c) => paragrafos(d.backstory[c])),
      ...paragrafos(ctx.anotacoes),
    ]
    p.texto(X0 + 272, 222, 'Anotações', { ...TITULO, tamanho: 13 })
    const resto = p.caixaDeTexto(X0 + 272, 227, X1 - X0 - 272, 82, notas, {
      letra: 'Maquina',
      tamanho: 8.8,
      minimo: 7,
      cor: TINTA,
    })
    if (resto.length) sobras.push({ titulo: 'Anotações (continuação)', paragrafos: resto })
  } else {
    trilha(p, {
      x: X0,
      y: 222,
      w: 150,
      de: 1,
      ate: 99,
      atual: sanidadeAtual(d),
      porLinha: 13,
      passo: 9,
    })
    p.texto(X0 + 4, 303, 'Sanidade', TITULO)
    ;[
      ['Inicial', sanidadeInicial(d)],
      ['Máx.', sanidadeMaxima(d)],
    ].forEach(([rotulo, valor], i) => {
      const x = X0 + 76 + i * 38
      caixa(p, x, 288, 34, 20)
      p.texto(x + 17, 294.5, rotulo, { ...ROTULO, tamanho: 5, ancora: 'meio', cor: APAGADO })
      p.texto(x + 17, 304.5, valor, { ...VALOR, tamanho: 9.5, ancora: 'meio' })
    })
    pontos(X0 + 160, 86, 'PV máx.', pvAtual(d), pv, 222)
    pontos(X0 + 254, 86, 'PM máx.', pmAtual(d), pm, 222)
    trilha(p, {
      x: X1 - 150,
      y: 222,
      w: 150,
      de: 1,
      ate: 99,
      atual: d.luck.current,
      porLinha: 13,
      passo: 9,
    })
    p.texto(X1 - 75, 303, 'Sorte', { ...TITULO, ancora: 'meio' })
    separar(X0 + 155, X0 + 250, X0 + 344)
  }

  // Estado
  const estados = [
    ['Ferimento grave', d.status.majorWound],
    ['Inconsciente', d.status.unconscious],
    ['Morrendo', d.status.dying],
    ['Morto', d.status.dead],
    ['Insan. temporária', d.status.temporaryInsanity],
    ['Insan. indefinida', d.status.indefiniteInsanity],
    ['Insan. permanente', d.status.permanentInsanity],
  ] as const
  const xsDosEstados = [0, 80, 146, 200, 242, 331, 418]
  estados.forEach(([nome, sim], i) => {
    if (criatura && i > 3) return
    const x = X0 + xsDosEstados[i]
    marca(p, x, 317, sim)
    p.texto(x + 10, 323, nome, { ...ROTULO, tamanho: 6.8 })
  })

  // Perícias
  titulo(p, 'Perícias', X0, X1 - X0, 346)
  const pericias = [
    ...PERICIAS.filter((k) => periciaNaEpoca(d, k.key, epoca))
      .filter((k) => !criatura || d.skills[k.key]?.value != null)
      .map((k) => ({
        nome: NOME_DA_PERICIA[k.key],
        valor: valorDaPericia(d, k.key),
        marcada: !!d.skills[k.key]?.improve,
      })),
    ...d.otherSkills.map((o) => ({
      nome: nomeDaOutraPericia(o.group, o.name),
      valor: valorDaOutraPericia(o),
      marcada: o.improve,
    })),
  ].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  const LINHAS = 15
  const largura = (X1 - X0 + 8) / 4
  for (let i = 0; i < LINHAS * 4; i++) {
    const pericia = pericias[i]
    const x = X0 + Math.floor(i / LINHAS) * largura
    const y = 356 + (i % LINHAS) * 18.4
    marca(p, x, y + 4.5, !!pericia?.marcada, 6)
    const fim = x + largura - 8
    casas(p, fim - 46, y, 46, 14, pericia ? pericia.valor : null)
    p.traco(`M${x + 10} ${y + 12.5}H${fim - 48}`, { cor: APAGADO, espessura: 0.4 })
    if (pericia) nomeNaLinha(p, pericia.nome, x + 10, y + 10.5, fim - 58 - x)
  }
  if (pericias.length > LINHAS * 4)
    sobras.push({
      titulo: 'Outras perícias',
      paragrafos: pericias.slice(LINHAS * 4).map((k) => {
        const [v, m, q] = Object.values(trio(k.valor) as unknown as Record<string, number>)
        return { r: k.nome, t: `${v} / ${m} / ${q}` }
      }),
    })

  // Armas e combate
  const xk = X1 - 92
  const larguraDasArmas = xk - X0 - 12
  titulo(p, 'Armas', X0, larguraDasArmas, 652)
  const colunas: [string, number, number][] = [
    ['Arma', 0, 92],
    ['Regular', 96, 26],
    ['Difícil', 124, 26],
    ['Extremo', 152, 28],
    ['Dano', 184, 62],
    ['Alcance', 250, 40],
    ['Ataques', 294, 30],
    ['Munição', 328, 32],
    ['Defeito', 364, 28],
  ]
  colunas.forEach(([nome, x, w], i) =>
    p.texto(X0 + x + (i ? w / 2 : 0), 667, nome, {
      ...ROTULO,
      tamanho: 6.6,
      ancora: i ? 'meio' : 'inicio',
      maximo: w,
    }),
  )
  const armas = d.weapons.map((a) => {
    const extra = danoExtraDaArma(d, a)
    const [v, m, q] = Object.values(
      trio(periciaDoAtaque(d, a).valor) as unknown as Record<string, number>,
    )
    return {
      nota: a.notes,
      valores: [
        a.name || 'Arma',
        v,
        m,
        q,
        extra && extra !== '0' ? `${a.damage}${/^[+-]/.test(extra) ? '' : '+'}${extra}` : a.damage,
        a.range,
        a.attacks,
        usaMunicao(a) ? `${municaoAtual(a)}/${a.capacity}` : '',
        a.malfunction ?? '',
      ],
    }
  })
  const NA_FOLHA = 6
  for (let i = 0; i < NA_FOLHA; i++) {
    const y = 682 + i * 16.5
    colunas.forEach(([, x, w], k) => {
      pena(p, X0 + x, X0 + x + w, y + 2.5, 0.7)
      p.texto(X0 + x + (k ? w / 2 : 1), y, armas[i]?.valores[k] ?? '', {
        ...VALOR,
        tamanho: 8.6,
        ancora: k ? 'meio' : 'inicio',
        maximo: w - 1,
      })
    })
  }
  const notasDasArmas = armas.slice(0, NA_FOLHA).filter((a) => a.nota.trim())
  if (notasDasArmas.length)
    sobras.push({
      titulo: 'Notas das armas',
      paragrafos: notasDasArmas.map((a) => ({ r: String(a.valores[0]), t: a.nota })),
    })
  if (armas.length > NA_FOLHA)
    sobras.push({
      titulo: 'Outras armas',
      paragrafos: armas.slice(NA_FOLHA).map(({ valores: v, nota }) => ({
        r: String(v[0]),
        t: [`${v[1]} / ${v[2]} / ${v[3]}`, v[4], v[5], v[6] && `${v[6]} por rodada`, v[7], nota]
          .filter(Boolean)
          .join(' · '),
      })),
    })
  p.texto(xk + 46, 652, 'Combate', { ...TITULO, ancora: 'meio' })
  ;(
    [
      ['Dano extra', danoExtra],
      ['Corpo', corpo],
      ['Armadura', d.armor.points],
    ] as const
  ).forEach(([nome, valor], i) => {
    const y = 662 + i * 24
    p.texto(xk, y + 13, nome, ROTULO)
    p.retangulo(xk + 48, y, 44, 19, { cor: TINTA, fundo: '#fffdf6', espessura: 1.3 }, 6)
    p.texto(xk + 70, y + 13.5, valor, { ...VALOR, tamanho: 11, ancora: 'meio', maximo: 38 })
  })
  p.texto(xk, 747, 'Esquivar', ROTULO)
  casas(
    p,
    xk + 40,
    735,
    52,
    18,
    criatura && d.skills.dodge?.value == null ? null : valorDaPericia(d, 'dodge'),
  )
  if (d.armor.name)
    p.texto(xk + 46, 767, d.armor.name, { ...VALOR, tamanho: 7.5, ancora: 'meio', maximo: 92 })

  // Antecedentes, pertences, feitiços e anotações
  const dinheiro = financas(valorDaPericia(d, 'creditRating'), epoca)
  const blocos = comTexto([
    ...(criatura ? [] : CAMPOS_DOS_ANTECEDENTES).map((c) => ({
      titulo: `${CAMPO_DOS_ANTECEDENTES[c]}${d.backstory.keyConnection === c ? ' ★' : ''}`,
      paragrafos: paragrafos(d.backstory[c]),
    })),
    {
      titulo: 'Pertences',
      paragrafos: d.possessions.map((x) => ({ t: [x.name, x.notes].filter(Boolean).join(' · ') })),
    },
    !criatura && {
      titulo: 'Dinheiro e bens',
      paragrafos: [
        { r: 'Dinheiro', t: d.finances.cash || dinheiro.dinheiro },
        { r: 'Patrimônio', t: d.finances.assets || dinheiro.patrimonio },
        { r: 'Nível de gastos', t: d.finances.spendingLevel || dinheiro.gastos },
      ],
    },
    { titulo: 'Surtos e delírios', paragrafos: paragrafos(d.sanity.episodes) },
    ...d.spells.map((f) => ({
      titulo: `Feitiço: ${f.name || 'sem nome'}`,
      paragrafos: [
        ...(textoDosCustos(f) ? [{ r: 'Custo', t: textoDosCustos(f) }] : []),
        ...(f.castingTime ? [{ r: 'Tempo', t: f.castingTime }] : []),
        ...paragrafos(f.catalog ? '' : f.summary),
        ...paragrafos(f.notes),
      ],
    })),
    ...sobras,
    !criatura && { titulo: 'Anotações', paragrafos: paragrafos(ctx.anotacoes) },
  ])
  emColunas(blocos, {
    vao: 12,
    recuo: { cima: 26, baixo: 12, lado: 10 },
    letra: 'Maquina',
    tamanho: 8.8,
    cor: TINTA,
    moldura: (pg, nome, x, y, w, h) => {
      caixa(pg, x, y, w, h, 1.2)
      pg.traco(
        `M${x + 2.5} ${y + 3}L${x + w - 2} ${y + 2.4}L${x + w - 2.6} ${y + h - 2}L${x + 2} ${y + h - 2.6}Z`,
        { cor: TINTA, espessura: 0.4 },
      )
      pg.texto(x + 10, y + 17, nome, { ...TITULO, tamanho: 13, maximo: w - 20 })
      pena(pg, x + 9, x + w - 9, y + 21.5, 1)
    },
    novaPagina: () => {
      const pg = nova()
      titulo(
        pg,
        paginas.length === 2 && !criatura ? 'Antecedentes e pertences' : ctx.nome,
        X0,
        X1 - X0,
        50,
        18,
      )
      return { pincel: pg, x: X0, largura: X1 - X0, inicio: [66, 66], fim: 768 }
    },
  })
  return paginas
}
