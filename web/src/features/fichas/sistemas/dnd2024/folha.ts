import type { DesenharFolha } from '../../folha/folhaEmPdf'
import {
  comTexto,
  emColunas,
  paragrafos,
  Pincel,
  type Bloco,
  type EstiloDoTexto,
  type Paragrafo,
} from '../../folha/pincel'
import { dadosDeVida } from './calculos'
import { ATRIBUTOS, PERICIAS, type DadosDnd2024, type ItemDoInventario } from './dados'
import { ataqueNaFicha } from './homebrew'
import {
  atributoDaMagia,
  bonusDoAtaque,
  cargaDaFicha,
  comSinal,
  danoDoAtaque,
  lerRef,
  magiaNaFicha,
  nomeDoItem,
  numerosDaFicha,
  type Catalogo,
} from './motor'
import { decimal } from './motor/numeros'
import {
  ATRIBUTO_DA_PERICIA,
  CONDICAO,
  GRUPO_DE_DEFESA,
  GRUPO_DE_PROFICIENCIA,
  NOME_DA_PERICIA,
  NOME_DO_ATRIBUTO,
  NOME_DO_SENTIDO,
  NOME_DO_TAMANHO,
  nomeDoNivelDeMagia,
  TIPO_DE_COMPANHEIRO,
} from './textos'

const [LARGURA, ALTURA] = [595, 842]
const TINTA = '#1f1b18'
const CINZA = '#6f675f'
const SOMBRA = '#e6e2dc'
const VINHO = '#7a2430'
const MARGEM = 24
const FIM = 818

const TITULO: EstiloDoTexto = { letra: 'Cinzel', tamanho: 7, negrito: true, cor: TINTA }
const ROTULO: EstiloDoTexto = { letra: 'Estreita', tamanho: 6, cor: CINZA, entreLetras: 0.2 }
const VALOR: EstiloDoTexto = { letra: 'Garamond', tamanho: 11, cor: TINTA }
const TEXTO = { letra: 'Garamond', tamanho: 11, minimo: 7.5, cor: TINTA } as const

const juntar = (...partes: (string | number | false | null | undefined)[]) =>
  partes.filter((p) => p !== false && p != null && String(p).trim() !== '').join(' · ')

/** Moldura com os cantos recortados para dentro e um fio por dentro. */
function moldura(p: Pincel, x: number, y: number, w: number, h: number, canto = 7, fundo = '#fff') {
  const contorno = (d: number, c: number) => {
    const [a, b, e, f] = [x + d, y + d, x + w - d, y + h - d]
    return `M${a + c} ${b}H${e - c}Q${e - c} ${b + c} ${e} ${b + c}V${f - c}Q${e - c} ${f - c} ${e - c} ${f}H${a + c}Q${a + c} ${f - c} ${a} ${f - c}V${b + c}Q${a + c} ${b + c} ${a + c} ${b}Z`
  }
  p.traco(contorno(0, canto), { cor: TINTA, fundo, espessura: 1.2 })
  p.traco(contorno(2.6, canto), { cor: TINTA, espessura: 0.35 })
}

/** O nome da caixa, embaixo, como nas fichas de papel. */
const nomeDaCaixa = (p: Pincel, nome: string, x: number, y: number, w: number, h: number) =>
  p.texto(x + w / 2, y + h - 7, nome.toUpperCase(), {
    ...TITULO,
    tamanho: 6.4,
    ancora: 'meio',
    maximo: w - 16,
  })

/** Losango cheio nas pontas de um fio. */
function fio(p: Pincel, x1: number, x2: number, y: number) {
  p.linha(x1, y, x2, y, VINHO, 0.9)
  for (const x of [x1, x2])
    p.traco(`M${x - 3} ${y}L${x} ${y - 3}L${x + 3} ${y}L${x} ${y + 3}Z`, { fundo: VINHO })
}

const bolinha = (p: Pincel, x: number, y: number, cheia: boolean, r = 2.7) => {
  p.elipse(x, y, r, r, { cor: TINTA, fundo: '#fff', espessura: 0.8 })
  if (cheia) p.elipse(x, y, r - 1, r - 1, { fundo: TINTA })
}

/** A faixa com o nome, com as pontas dobradas. */
function faixaDoNome(p: Pincel, nome: string, x: number, y: number, w: number, h: number) {
  p.traco(`M${x + 14} ${y + 8}H${x}L${x + 8} ${y + 8 + h / 2}L${x} ${y + 8 + h}H${x + 22}Z`, {
    cor: TINTA,
    fundo: SOMBRA,
    espessura: 1,
  })
  p.traco(`M${x + 12} ${y}H${x + w}V${y + h}H${x + 12}Z`, {
    cor: TINTA,
    fundo: '#fff',
    espessura: 1.4,
  })
  p.traco(`M${x + 15} ${y + 3}H${x + w - 3}V${y + h - 3}H${x + 15}Z`, {
    cor: TINTA,
    espessura: 0.35,
  })
  p.traco(`M${x + 12} ${y + h}L${x + 22} ${y + h + 8}V${y + h}Z`, {
    cor: TINTA,
    fundo: TINTA,
    espessura: 0.6,
  })
  p.texto(x + 12 + (w - 12) / 2, y + h / 2 + 6, nome, {
    letra: 'Cinzel',
    negrito: true,
    tamanho: 19,
    cor: VINHO,
    ancora: 'meio',
    maximo: w - 30,
  })
}

function cabecalho(p: Pincel, nome: string, campos: [string, string][]) {
  moldura(p, 246, 22, LARGURA - MARGEM - 246, 72, 9)
  const w = (LARGURA - MARGEM - 246 - 28) / 3
  campos.forEach(([rotulo, valor], i) => {
    const x = 264 + (i % 3) * w
    const y = i < 3 ? 46 : 77
    p.texto(x, y - 2, valor, { ...VALOR, maximo: w - 8 })
    p.linha(x, y + 1, x + w - 8, y + 1, CINZA, 0.4)
    p.texto(x, y + 8.5, rotulo.toUpperCase(), { ...ROTULO, maximo: w - 8 })
  })
  faixaDoNome(p, nome, MARGEM - 4, 34, 236, 40)
  p.texto(MARGEM + 24, 86, 'NOME DO PERSONAGEM', ROTULO)
}

function escudo(p: Pincel, x: number, y: number, w: number, h: number) {
  const forma = (d: number) =>
    `M${x + w / 2} ${y + d}Q${x + w * 0.78} ${y + 9 + d} ${x + w - d} ${y + 7 + d}Q${x + w - d} ${y + h * 0.72} ${x + w / 2} ${y + h - d}Q${x + d} ${y + h * 0.72} ${x + d} ${y + 7 + d}Q${x + w * 0.22} ${y + 9 + d} ${x + w / 2} ${y + d}Z`
  p.traco(forma(0), { cor: TINTA, fundo: '#fff', espessura: 1.3 })
  p.traco(forma(2.8), { cor: TINTA, espessura: 0.35 })
}

export const desenharFolha: DesenharFolha<DadosDnd2024> = (d, ctx) => {
  const cat = ctx.catalogo as Catalogo | undefined
  const n = numerosDaFicha(d, cat)
  const { identity: id, manual, coins } = d
  const nome = (ref: Parameters<typeof lerRef>[1], tipo: Parameters<typeof lerRef>[2]) =>
    lerRef(cat, ref, tipo).registro?.name
  const paginas: Pincel[] = []
  const nova = () => {
    const p = new Pincel(LARGURA, ALTURA)
    paginas.push(p)
    return p
  }
  /** O que não coube nas caixas da primeira página. */
  const sobras: Bloco[] = []
  const caixa = (
    p: Pincel,
    titulo: string,
    textos: Paragrafo[],
    [x, y, w, h]: [number, number, number, number],
    recuoNoAlto = 9,
  ) => {
    moldura(p, x, y, w, h)
    nomeDaCaixa(p, titulo, x, y, w, h)
    const resto = p.caixaDeTexto(
      x + 9,
      y + recuoNoAlto,
      w - 18,
      h - recuoNoAlto - 16,
      textos,
      TEXTO,
    )
    if (resto.length) sobras.push({ titulo: `${titulo} (continuação)`, paragrafos: resto })
  }

  const p = nova()
  const classes = id.classes
    .map((c) => {
      const classe = nome(c.ref, 'class') ?? c.name.trim()
      const sub = nome(c.subclassRef, 'subclass')
      return classe ? `${classe}${sub ? ` (${sub})` : ''} ${c.level}` : ''
    })
    .filter(Boolean)
    .join(' / ')
  cabecalho(p, ctx.nome, [
    ['Classe e nível', classes || `Nível ${n.nivel}`],
    ['Antecedente', nome(id.backgroundRef, 'background') ?? id.backgroundText],
    ['Nome do jogador', ctx.jogador],
    [
      'Espécie',
      nome(id.subspeciesRef, 'subspecies') ?? nome(id.speciesRef, 'species') ?? id.speciesText,
    ],
    ['Alinhamento', id.alignment ?? ''],
    ['Pontos de experiência', id.xp == null ? '' : String(id.xp)],
  ])

  // Coluna 1: atributos, salvaguardas e perícias
  const topo = 106
  p.retangulo(20, topo - 4, 62, 402, { fundo: SOMBRA }, 8)
  ATRIBUTOS.forEach((a, i) => {
    const y = topo + i * 66
    moldura(p, 24, y, 54, 53, 6)
    p.texto(51, y + 11, NOME_DO_ATRIBUTO[a].nome.toUpperCase(), {
      ...TITULO,
      tamanho: 5.8,
      ancora: 'meio',
      maximo: 40,
    })
    p.texto(51, y + 35, comSinal(n.atributos[a].mod), {
      letra: 'Cinzel',
      negrito: true,
      tamanho: 21,
      ancora: 'meio',
      cor: TINTA,
    })
    p.elipse(51, y + 52, 14, 8.5, { cor: TINTA, fundo: '#fff', espessura: 1.1 })
    p.texto(51, y + 56, n.atributos[a].valor.valor, { ...VALOR, tamanho: 11.5, ancora: 'meio' })
  })

  const xb = 90
  const wb = 112
  const faixa = (y: number, rotulo: string, valor: string, cheio = false) => {
    moldura(p, xb + 10, y + 1.5, wb - 10, 19, 4)
    p.elipse(xb + 11, y + 11, 11, 11, { cor: TINTA, fundo: cheio ? VINHO : '#fff', espessura: 1.2 })
    p.texto(xb + 11, y + 15, valor, {
      letra: 'Cinzel',
      negrito: true,
      tamanho: 11,
      ancora: 'meio',
      maximo: 18,
    })
    p.texto(xb + 27, y + 13.4, rotulo.toUpperCase(), { ...TITULO, tamanho: 5.8, maximo: wb - 34 })
  }
  faixa(topo, 'Inspiração heroica', '', d.inspiration)
  faixa(topo + 27, 'Bônus de proficiência', comSinal(n.proficiencia.valor))

  const lista = (
    y: number,
    h: number,
    titulo: string,
    linhas: { nome: string; nota?: string; bonus: number; treino: string }[],
  ) => {
    moldura(p, xb, y, wb, h)
    nomeDaCaixa(p, titulo, xb, y, wb, h)
    const passo = (h - 24) / linhas.length
    linhas.forEach((l, i) => {
      const ly = y + 9 + passo * (i + 0.5)
      bolinha(p, xb + 10, ly, l.treino !== 'none')
      if (l.treino === 'expert') p.elipse(xb + 10, ly, 4.2, 4.2, { cor: TINTA, espessura: 0.6 })
      p.texto(xb + 25, ly + 2.8, comSinal(l.bonus), {
        ...VALOR,
        tamanho: 9,
        negrito: l.treino !== 'none',
        ancora: 'meio',
      })
      p.linha(xb + 17, ly + 4.4, xb + 33, ly + 4.4, CINZA, 0.4)
      p.texto(xb + 37, ly + 2.8, l.nome, { ...VALOR, tamanho: 8.6, maximo: l.nota ? 53 : 68 })
      if (l.nota) p.texto(xb + wb - 7, ly + 2.6, l.nota, { ...ROTULO, tamanho: 5.6, ancora: 'fim' })
    })
  }
  lista(
    topo + 55,
    96,
    'Salvaguardas',
    ATRIBUTOS.map((a) => ({
      nome: NOME_DO_ATRIBUTO[a].nome,
      bonus: n.salvaguardas[a].bonus.valor,
      treino: n.salvaguardas[a].treino,
    })),
  )
  lista(
    topo + 157,
    241,
    'Perícias',
    [...PERICIAS]
      .sort((a, b) => NOME_DA_PERICIA[a].localeCompare(NOME_DA_PERICIA[b], 'pt-BR'))
      .map((k) => ({
        nome: NOME_DA_PERICIA[k],
        nota: NOME_DO_ATRIBUTO[ATRIBUTO_DA_PERICIA[k]].sigla,
        bonus: n.pericias[k].bonus.valor,
        treino: n.pericias[k].treino,
      })),
  )
  const passivas = [
    ['Percepção passiva', n.passivas.perception.valor],
    ['Investigação passiva', n.passivas.investigation.valor],
    ['Intuição passiva', n.passivas.insight.valor],
  ] as const
  passivas.forEach(([rotulo, valor], i) => {
    const y = 512 + i * 25
    moldura(p, 34, y + 1.5, 168, 19, 4)
    p.elipse(36, y + 11, 12, 11, { cor: TINTA, fundo: '#fff', espessura: 1.2 })
    p.texto(36, y + 15, valor, { letra: 'Cinzel', negrito: true, tamanho: 11, ancora: 'meio' })
    p.texto(56, y + 13.4, rotulo.toUpperCase(), { ...TITULO, tamanho: 6 })
  })
  const proficiencias = (['armor', 'weapon', 'tool', 'language', 'other'] as const).flatMap(
    (tipo): Paragrafo[] => {
      const nomes = [
        ...(tipo === 'other' ? [] : n.proficiencias[tipo].map((x) => x.nome)),
        ...d.extraProficiencies.filter((x) => x.type === tipo).map((x) => x.name.trim()),
      ].filter(Boolean)
      return nomes.length
        ? [{ r: GRUPO_DE_PROFICIENCIA[tipo].nome, t: [...new Set(nomes)].join(', ') }]
        : []
    },
  )
  caixa(p, 'Proficiências e idiomas', proficiencias, [MARGEM, 590, 178, FIM - 590])

  // Coluna 2: combate, ataques e equipamento
  const xc = 210
  const wc = 184
  p.retangulo(xc - 4, topo - 4, wc + 8, 238, { fundo: SOMBRA }, 8)
  const w3 = (wc - 12) / 3
  escudo(p, xc, topo, w3, 62)
  moldura(p, xc + w3 + 6, topo, w3, 60, 6)
  moldura(p, xc + 2 * (w3 + 6), topo, w3, 60, 6)
  const andando = `${decimal(n.deslocamento.walk.valor)} m`
  ;[
    ['Classe de armadura', String(n.ca.valor)],
    ['Iniciativa', comSinal(n.iniciativa.valor)],
    ['Deslocamento', andando],
  ].forEach(([rotulo, valor], i) => {
    const x = xc + i * (w3 + 6) + w3 / 2
    p.texto(x, topo + 17, rotulo.toUpperCase(), {
      ...TITULO,
      tamanho: 5.4,
      ancora: 'meio',
      maximo: w3 - (i ? 12 : 16),
    })
    p.texto(x, topo + 42, valor, {
      letra: 'Cinzel',
      negrito: true,
      tamanho: 20,
      ancora: 'meio',
      maximo: w3 - 12,
    })
  })
  let y = topo + 68
  moldura(p, xc, y, wc, 58)
  p.texto(xc + 10, y + 13, 'Pontos de vida máximos', { ...ROTULO, tamanho: 6.6 })
  p.texto(xc + wc - 26, y + 13, n.pvMaximo.valor, { ...VALOR, ancora: 'meio' })
  p.linha(xc + 78, y + 15, xc + wc - 10, y + 15, CINZA, 0.4)
  p.texto(xc + wc / 2, y + 40, d.hp.current, {
    letra: 'Cinzel',
    negrito: true,
    tamanho: 24,
    ancora: 'meio',
  })
  nomeDaCaixa(p, 'Pontos de vida atuais', xc, y, wc, 58)
  y += 63
  moldura(p, xc, y, wc, 40)
  p.texto(xc + wc / 2, y + 24, d.hp.temp, {
    letra: 'Cinzel',
    negrito: true,
    tamanho: 17,
    ancora: 'meio',
  })
  nomeDaCaixa(p, 'Pontos de vida temporários', xc, y, wc, 40)
  y += 45
  const wm = (wc - 6) / 2
  moldura(p, xc, y, wm, 54)
  const vida = dadosDeVida(d)
  p.texto(xc + 9, y + 12, `Total ${vida.map((v) => `${v.total}${v.dado}`).join(' + ')}`, {
    ...ROTULO,
    tamanho: 6.6,
    maximo: wm - 18,
  })
  p.texto(xc + wm / 2, y + 34, vida.map((v) => `${v.total - v.usados}${v.dado}`).join(' + '), {
    letra: 'Cinzel',
    negrito: true,
    tamanho: 16,
    ancora: 'meio',
    maximo: wm - 18,
  })
  nomeDaCaixa(p, 'Dados de vida', xc, y, wm, 54)
  const xm = xc + wm + 6
  moldura(p, xm, y, wm, 54)
  ;[
    ['SUCESSOS', d.deathSaves.successes],
    ['FALHAS', d.deathSaves.failures],
  ].forEach(([rotulo, quantos], i) => {
    const ly = y + 14 + i * 14
    p.texto(xm + 40, ly + 2.4, rotulo, { ...ROTULO, ancora: 'fim' })
    p.linha(xm + 48, ly, xm + 74, ly, TINTA, 0.8)
    for (let k = 0; k < 3; k++) bolinha(p, xm + 48 + k * 13, ly, k < Number(quantos), 4)
  })
  nomeDaCaixa(p, 'Contra a morte', xm, y, wm, 54)

  // Ataques
  y = topo + 242
  const altura = 178
  moldura(p, xc, y, wc, altura)
  nomeDaCaixa(p, 'Ataques e truques', xc, y, wc, altura)
  const colunas = [xc + 9, xc + 78, xc + 110] as const
  ;['NOME', 'ACERTO', 'DANO / TIPO'].forEach((t, i) => p.texto(colunas[i], y + 13, t, ROTULO))
  const magias = d.spellcasting.spells
    .map((m) => magiaNaFicha(m, cat, n.nivel))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'pt-BR'))
  const numeroDaMagia = (m: (typeof magias)[number]) =>
    n.conjuracao.porAtributo[atributoDaMagia(m, d, cat, n.conjuracao.atributo)]
  const ataques = [
    ...d.attacks.map((ataque) => {
      const a = ataqueNaFicha(ataque, n)
      const b = bonusDoAtaque(n, a)
      return {
        nome: a.name || 'Ataque',
        acerto: `${comSinal(a.toHit + b.bonus)}${b.dados}`,
        dano: `${danoDoAtaque(n, a).formula} ${a.damageType}`.trim(),
        nota: juntar(a.range, a.notes),
      }
    }),
    ...magias
      .filter((m) => m.level === 0 && m.damage.trim())
      .map((m) => ({
        nome: m.name,
        acerto: comSinal(numeroDaMagia(m).ataque.valor),
        dano: m.damage,
        nota: juntar('Truque', `CD ${numeroDaMagia(m).cd.valor}`, m.notes),
      })),
  ]
  const NA_CAIXA = 5
  for (let i = 0; i < NA_CAIXA; i++) {
    const a = ataques[i]
    const ly = y + 18 + i * 27.5
    const larguras = [66, 29, wc - 119]
    colunas.forEach((x, k) => p.retangulo(x - 2, ly, larguras[k], 14, { fundo: SOMBRA }, 2))
    if (!a) continue
    p.texto(colunas[0], ly + 10, a.nome, { ...VALOR, tamanho: 9.5, maximo: 62 })
    p.texto(colunas[1] + 12.5, ly + 10, a.acerto, {
      ...VALOR,
      tamanho: 9.5,
      ancora: 'meio',
      maximo: 25,
    })
    p.texto(colunas[2], ly + 10, a.dano, { ...VALOR, tamanho: 9.5, maximo: wc - 123 })
    p.texto(colunas[0], ly + 22, a.nota, { ...VALOR, tamanho: 7.6, cor: CINZA, maximo: wc - 20 })
  }
  if (ataques.length > NA_CAIXA)
    sobras.push({
      titulo: 'Outros ataques',
      paragrafos: ataques
        .slice(NA_CAIXA)
        .map((a) => ({ r: a.nome, t: juntar(a.acerto, a.dano, a.nota) })),
    })

  // Equipamento e moedas
  y += altura + 6
  moldura(p, xc, y, wc, FIM - y)
  nomeDaCaixa(p, 'Equipamento', xc, y, wc, FIM - y)
  ;(
    [
      ['PC', coins.cp],
      ['PP', coins.sp],
      ['PE', coins.ep],
      ['PO', coins.gp],
      ['PL', coins.pp],
    ] as const
  ).forEach(([sigla, quantos], i) => {
    const cy = y + 12 + i * 25
    p.texto(xc + 8, cy + 11, sigla, { ...TITULO, tamanho: 6 })
    p.traco(`M${xc + 20} ${cy + 9}l5 -8h28l5 8l-5 8h-28Z`, {
      cor: TINTA,
      fundo: '#fff',
      espessura: 1,
    })
    p.texto(xc + 39, cy + 12.6, quantos, { ...VALOR, tamanho: 10, ancora: 'meio', maximo: 28 })
  })
  p.texto(xc + 9, y + 146, 'CARGA', ROTULO)
  p.texto(
    xc + 9,
    y + 156,
    `${decimal(cargaDaFicha(d, cat))} de ${decimal(n.carga.capacidade.valor)} kg`,
    { ...VALOR, tamanho: 8.5, maximo: 52 },
  )
  const item = (i: ItemDoInventario): Paragrafo => ({
    t: `${i.qty > 1 ? `${i.qty}× ` : ''}${juntar(
      nomeDoItem(i, cat) || 'Item',
      i.equipped && 'equipado',
      i.attuned && 'sintonizado',
      i.notes,
    )}`,
  })
  const itens = [...d.inventory.equipment, ...d.inventory.backpack].map(item)
  const restoDosItens = p.caixaDeTexto(xc + 66, y + 9, wc - 75, FIM - y - 26, itens, TEXTO)
  if (restoDosItens.length)
    sobras.push({ titulo: 'Equipamento (continuação)', paragrafos: restoDosItens })

  // Coluna 3: estado, recursos e características
  const xd = 402
  const wd = LARGURA - MARGEM - xd
  p.retangulo(xd - 4, topo - 4, wd + 8, 238, { fundo: SOMBRA }, 8)
  caixa(p, 'Personalidade', paragrafos(d.personality.personality), [xd, topo, wd, 88])
  const defesas = (['resistance', 'immunity', 'vulnerability', 'advantage'] as const).flatMap(
    (tipo): Paragrafo[] => {
      const textos = [
        ...n.defesas,
        ...manual.defenses.map((x) => ({ type: x.type, texto: x.text })),
      ]
        .filter((x) => x.type === tipo && x.texto.trim())
        .map((x) => x.texto.trim())
      return textos.length ? [{ r: GRUPO_DE_DEFESA[tipo].nome, t: textos.join(', ') }] : []
    },
  )
  caixa(
    p,
    'Condições e defesas',
    [
      ...(d.conditions.length
        ? [{ r: 'Condições', t: d.conditions.map((c) => CONDICAO[c].nome).join(', ') }]
        : []),
      ...(d.exhaustion ? [{ r: 'Exaustão', t: String(d.exhaustion) }] : []),
      ...defesas,
    ],
    [xd, topo + 93, wd, 72],
  )
  const outrosMovimentos = (
    [
      ['swim', 'nadando'],
      ['climb', 'escalando'],
      ['fly', 'voando'],
      ['burrow', 'escavando'],
    ] as const
  ).flatMap(([m, como]) => {
    const v = n.deslocamento[m]
    return v ? [`${decimal(v.valor)} m ${como}`] : []
  })
  caixa(
    p,
    'Sentidos e tamanho',
    [
      { r: 'Tamanho', t: NOME_DO_TAMANHO[n.tamanho.valor] },
      ...n.sentidos.map((s) => ({ r: NOME_DO_SENTIDO[s.kind], t: `${decimal(s.metros)} m` })),
      ...(manual.senses.darkvision ? [{ r: 'Visão no escuro', t: manual.senses.darkvision }] : []),
      ...(manual.senses.other ? [{ t: manual.senses.other }] : []),
      ...(outrosMovimentos.length ? [{ r: 'Também', t: outrosMovimentos.join(', ') }] : []),
    ],
    [xd, topo + 170, wd, 60],
  )
  y = topo + 242
  const naFolha = n.recursos.slice(0, 7)
  const alturaDosRecursos = 26 + Math.max(2, naFolha.length) * 15
  moldura(p, xd, y, wd, alturaDosRecursos)
  nomeDaCaixa(p, 'Recursos', xd, y, wd, alturaDosRecursos)
  naFolha.forEach((r, i) => {
    const ly = y + 17 + i * 15
    const usados = Math.min(r.maximo, d.resources[r.id]?.used ?? 0)
    const bolinhas = r.maximo <= 6
    p.texto(xd + 9, ly + 3, r.nome, { ...VALOR, tamanho: 9.5, maximo: wd - 64 })
    if (bolinhas)
      for (let k = 0; k < r.maximo; k++)
        bolinha(p, xd + wd - 12 - (r.maximo - 1 - k) * 8.5, ly, k < usados, 3.2)
    else
      p.texto(xd + wd - 9, ly + 3, `${r.maximo - usados} de ${r.maximo}`, {
        ...VALOR,
        tamanho: 9.5,
        ancora: 'fim',
      })
  })
  if (n.recursos.length > naFolha.length)
    sobras.push({
      titulo: 'Outros recursos',
      paragrafos: n.recursos.slice(naFolha.length).map((r) => ({
        r: r.nome,
        t: `${Math.max(0, r.maximo - (d.resources[r.id]?.used ?? 0))} de ${r.maximo}`,
      })),
    })
  y += alturaDosRecursos + 6
  caixa(
    p,
    'Características e talentos',
    [
      ...d.features.map((f) =>
        f.ref || !f.text.trim()
          ? { t: juntar(nome(f.ref, 'feature') ?? f.name, !f.ref && f.source) }
          : { r: juntar(f.name, f.source) || 'Característica', t: f.text },
      ),
      ...d.feats.map((f) => ({ t: nome(f.ref, 'feat') ?? f.ref.slug })),
    ],
    [xd, y, wd, FIM - y],
  )

  // Magias
  let fimDasMagias: ReturnType<typeof emColunas> = null
  if (magias.length || n.espacos.magia.some((m) => m > 0) || n.espacos.pacto) {
    const niveis = [
      ...new Set([
        ...magias.map((m) => m.level),
        ...n.espacos.magia.flatMap((m, i) => (m > 0 ? [i + 1] : [])),
      ]),
    ].sort((a, b) => a - b)
    const blocos = niveis.map((nivel): Bloco => {
      const espacos = nivel ? (n.espacos.magia[nivel - 1] ?? 0) : 0
      const usados = nivel
        ? d.spellcasting.slotsUsed[String(nivel) as keyof typeof d.spellcasting.slotsUsed]
        : 0
      const doNivel = magias.filter((m) => m.level === nivel)
      return {
        titulo: nivel ? nomeDoNivelDeMagia(nivel) : 'Truques',
        paragrafos: [
          ...(espacos
            ? [
                {
                  r: 'Espaços',
                  t:
                    '●'.repeat(Math.min(usados, espacos)) +
                    '○'.repeat(Math.max(0, espacos - usados)),
                },
              ]
            : []),
          ...doNivel.map((m) => ({
            r: `${nivel ? (m.prepared || m.alwaysPrepared ? '● ' : '○ ') : ''}${m.name}`,
            t: juntar(m.damage, m.concentration && 'concentração', m.notes) || '—',
          })),
        ],
      }
    })
    const classe = id.classes
      .map((c) => nome(c.ref, 'class') ?? c.name)
      .filter(Boolean)
      .join(' / ')
    let primeira = true
    fimDasMagias = emColunas(blocos, {
      vao: 8,
      recuo: { cima: 27, baixo: 9, lado: 10 },
      letra: 'Garamond',
      tamanho: 9.5,
      cor: TINTA,
      moldura: (pg, titulo, x, yy, w, h) => {
        moldura(pg, x, yy, w, h)
        pg.texto(x + 11, yy + 16, titulo.toUpperCase(), {
          ...TITULO,
          tamanho: 8.5,
          cor: VINHO,
          maximo: w - 22,
        })
        fio(pg, x + 12, x + w - 12, yy + 21)
      },
      novaPagina: () => {
        const pg = nova()
        faixaDoNome(pg, 'Magias', MARGEM - 4, 34, 200, 40)
        if (primeira) {
          const { atributo, cd, ataque } = n.conjuracao
          ;[
            ['Classe conjuradora', classe],
            ['Atributo', NOME_DO_ATRIBUTO[atributo].nome],
            ['CD das magias', String(cd.valor)],
            ['Bônus de ataque', comSinal(ataque.valor)],
          ].forEach(([rotulo, valor], i) => {
            const x = 236 + i * 85
            moldura(pg, x, 30, 80, 48, 6)
            pg.texto(x + 40, 57, valor, {
              letra: 'Cinzel',
              negrito: true,
              tamanho: i < 2 ? 12 : 19,
              ancora: 'meio',
              maximo: 66,
            })
            nomeDaCaixa(pg, rotulo, x, 30, 80, 48)
          })
          primeira = false
          if (n.espacos.pacto)
            pg.texto(
              MARGEM,
              100,
              `Magia de pacto: ${n.espacos.pacto.quantidade - d.spellcasting.pactSlotsUsed} de ${n.espacos.pacto.quantidade} espaços de nível ${n.espacos.pacto.nivel}`,
              { ...VALOR, tamanho: 10 },
            )
          return {
            pincel: pg,
            x: MARGEM,
            largura: LARGURA - 2 * MARGEM,
            inicio: [108, 108, 108],
            fim: FIM,
          }
        }
        return {
          pincel: pg,
          x: MARGEM,
          largura: LARGURA - 2 * MARGEM,
          inicio: [96, 96, 96],
          fim: FIM,
        }
      },
    })
  }

  // Quem é o personagem, companheiros, anotações e o que não coube
  const blocos = comTexto([
    ...sobras,
    { titulo: 'Aparência', paragrafos: paragrafos(d.personality.appearance) },
    { titulo: 'História', paragrafos: paragrafos(d.personality.history) },
    { titulo: 'Aliados', paragrafos: paragrafos(d.personality.allies) },
    { titulo: 'Inimigos', paragrafos: paragrafos(d.personality.enemies) },
    ...d.companions.map((c) => ({
      titulo: c.name || TIPO_DE_COMPANHEIRO[c.type],
      paragrafos: [
        { r: 'Tipo', t: TIPO_DE_COMPANHEIRO[c.type] },
        { r: 'PV', t: String(c.hp) },
        { r: 'CA', t: String(c.ac) },
        ...(c.speed ? [{ r: 'Deslocamento', t: c.speed }] : []),
        ...paragrafos(c.notes),
      ],
    })),
    { titulo: 'Anotações', paragrafos: paragrafos(ctx.anotacoes) },
  ])
  let { retrato } = ctx
  const outraPagina = () => {
    // Com poucas magias, o resto continua na mesma página.
    const naMesma = fimDasMagias && fimDasMagias.y < 480 ? fimDasMagias : null
    fimDasMagias = null
    const pg = naMesma?.pincel ?? nova()
    const y0 = naMesma ? naMesma.y + 8 : 96
    if (naMesma) fio(pg, MARGEM + 6, LARGURA - MARGEM - 6, y0)
    else faixaDoNome(pg, ctx.nome, MARGEM - 4, 34, 300, 40)
    const inicio = naMesma ? [y0 + 14, y0 + 14] : [y0, y0]
    if (retrato) {
      moldura(pg, MARGEM, inicio[0], 190, 230)
      pg.imagem(retrato.src, retrato.largura, retrato.altura, MARGEM + 9, inicio[0] + 9, 172, 212)
      inicio[0] += 238
      retrato = null
    }
    return { pincel: pg, x: MARGEM, largura: LARGURA - 2 * MARGEM, inicio, fim: FIM }
  }
  if (blocos.length)
    emColunas(blocos, {
      vao: 8,
      recuo: { cima: 12, baixo: 19, lado: 11 },
      letra: 'Garamond',
      tamanho: 10.5,
      cor: TINTA,
      moldura: (pg, titulo, x, yy, w, h) => {
        moldura(pg, x, yy, w, h)
        nomeDaCaixa(pg, titulo, x, yy, w, h)
      },
      novaPagina: outraPagina,
    })
  else if (retrato) outraPagina()
  return paginas
}
