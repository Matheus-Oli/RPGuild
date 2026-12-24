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
import { medir } from '../../folha/fontes'
import { textosDoArcano } from './arcanos'
import { aprendivelDoCatalogo } from './atlas/aprendidos'
import { efeitoZeroDoCatalogo, estopimDoCatalogo } from './atlas/zero'
import { classeDoCatalogo } from './classes'
import { afinidadesDaFicha, NOME_DA_AFINIDADE } from './conflito'
import { ATRIBUTOS, PARES_DE_EMOCAO, type DadosFu, type Status } from './dados'
import { TIPOS_DE_DANO } from './equipamento'
import { numerosDoFeitico } from './feiticos'
import { armasNasMaos, equipadoNoEspaco, imuneAoStatus, itemPorId } from './motor'
import { atividadeDoCatalogo } from './natural/acampamento'
import { sementeDoCatalogo } from './natural/magissementes'
import { dominada, skillsNaClasse } from './niveis'
import {
  calculoDaFicha,
  modeloDaFicha,
  NOME_DO_VILAO,
  ULTIMA_DO_VILAO,
  ultimaAtual,
} from './npc/ficha'
import { NOME_DA_ESPECIE, NOME_DO_POSTO } from './npc/modelo'
import { progressoPedido } from './projetos'
import {
  atualDa,
  baseDoAtributo,
  dadoAtual,
  defense,
  initiative,
  limiteDaCrisis,
  magicDefense,
  maximoDa,
} from './regras'
import { linhaDaQuality, NOME_DO_ESPACO, resumoDoItem, sigla, sinal } from './resumoDoItem'
import { hoplosferaDoCatalogo } from './techno/hoplosferas'
import { nomeDaClasseDaMnemosfera } from './techno/tecnosferas'
import { INFO_DA_ESTRUTURA, moduloDoCatalogo } from './techno/veiculo'
import { numerosDoAtaque, parDoAtaque } from './testes'
import { deDano, NOME_DA_EMOCAO, NOME_DO_ATRIBUTO, NOME_DO_STATUS, nomeDoCodigo } from './textos'

const [LARGURA, ALTURA] = [842, 595]
const TINTA = '#20302d'
const VERDE = '#2f6b60'
const VERDE_CLARO = '#8fb8ad'
const NEVOA = '#e9f2ee'
const VERMELHO = '#b3261e'
const AZUL = '#2374a8'
const MARGEM = 24
const FIM = 573

const TITULO: EstiloDoTexto = {
  letra: 'Estreita',
  negrito: true,
  tamanho: 12.5,
  cor: VERDE,
  entreLetras: 0.3,
}
const ROTULO: EstiloDoTexto = { letra: 'Estreita', negrito: true, tamanho: 9.5, cor: VERDE }
const VALOR: EstiloDoTexto = { letra: 'Estreita', tamanho: 11, cor: TINTA }
const NUMERO: EstiloDoTexto = { letra: 'Estreita', negrito: true, tamanho: 20, cor: TINTA }
const TEXTO = { letra: 'Estreita', tamanho: 11.5, minimo: 7.8, cor: TINTA } as const

const juntar = (...partes: (string | number | false | null | undefined)[]) =>
  partes.filter((p) => p !== false && p != null && String(p).trim() !== '').join(' · ')

const dano = (n: number, tipo: string) =>
  `RA${n ? ` ${n > 0 ? '+' : '−'} ${Math.abs(n)}` : ''} ${deDano(tipo)}`
const comSinal = (n: number) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`)

/** Um losango de cristal, com as facetas. */
function cristal(p: Pincel, x: number, y: number, r: number, cor = VERMELHO) {
  p.traco(`M${x} ${y - r}L${x + r * 0.72} ${y}L${x} ${y + r}L${x - r * 0.72} ${y}Z`, {
    fundo: cor,
    cor: '#fff',
    espessura: 1.2,
  })
  p.traco(
    `M${x} ${y - r}L${x - r * 0.24} ${y}L${x} ${y + r}M${x - r * 0.72} ${y}H${x + r * 0.72}`,
    { cor: '#fff', espessura: 0.5, opacidade: 0.75 },
  )
}

/** Painel de cantos redondos com o cristal e o título por cima da borda. */
function painel(p: Pincel, nome: string, x: number, y: number, w: number, h: number) {
  p.retangulo(x, y, w, h, { cor: VERDE_CLARO, fundo: '#fff', espessura: 1.1 }, 7)
  p.traco(`M${x} ${y + 24}V${y + 7}Q${x} ${y} ${x + 7} ${y}H${x + w * 0.62}`, {
    cor: VERDE,
    espessura: 1.8,
  })
  const texto = nome.toUpperCase()
  const largura = medir(texto, 'Estreita', TITULO.tamanho, true) + texto.length * 0.3
  p.retangulo(x + 10, y - 6, Math.min(w - 20, largura + 17), 12, { fundo: '#fff' })
  p.texto(x + 21, y + 4.2, texto, { ...TITULO, maximo: w - 36 })
  cristal(p, x + 5, y, 11)
}

function marca(p: Pincel, x: number, y: number, marcada: boolean, lado = 8) {
  p.retangulo(x, y, lado, lado, { cor: VERDE, fundo: '#fff', espessura: 0.9 }, 1)
  if (marcada)
    p.traco(
      `M${x + 1.6} ${y + lado * 0.5}L${x + lado * 0.42} ${y + lado - 1.8}L${x + lado + 1} ${y - 1}`,
      {
        cor: VERMELHO,
        espessura: 1.8,
      },
    )
}

const separador = (p: Pincel, x1: number, x2: number, y: number) =>
  p.linha(x1, y, x2, y, VERDE_CLARO, 0.6)

/** O alto da página: o nome numa faixa que afina para a direita. */
function cabecalho(p: Pincel, nome: string, linha: string) {
  p.traco(`M0 0H${LARGURA}V6H0Z`, { fundo: VERDE })
  p.traco(`M0 14H${LARGURA * 0.62}L${LARGURA * 0.58} 42H0Z`, { fundo: NEVOA })
  p.traco(`M0 42H${LARGURA * 0.58}L${LARGURA * 0.62} 14`, { cor: VERDE_CLARO, espessura: 0.9 })
  p.texto(MARGEM, 35, nome, { ...NUMERO, tamanho: 22, cor: VERDE, maximo: LARGURA * 0.53 })
  p.texto(LARGURA - MARGEM, 34, linha, {
    ...VALOR,
    negrito: true,
    tamanho: 11.5,
    ancora: 'fim',
    maximo: LARGURA * 0.36,
  })
}

const STATUS_DO_ATRIBUTO: Record<(typeof ATRIBUTOS)[number], Status> = {
  dex: 'slow',
  ins: 'dazed',
  mig: 'weak',
  wlp: 'shaken',
}

/** Os extras dos Atlas: só aparecem em quem usa. */
function outrosPoderes(d: DadosFu): Paragrafo[] {
  const zero = d.zeroPower
  const { frame } = d.vehicle
  const nomes = (lista: (string | undefined)[]) => lista.filter(Boolean).join(', ')
  return [
    { r: 'Peculiaridade', t: d.quirk ? juntar(d.quirk.name, d.quirk.notes) : '' },
    {
      r: 'Poder Zero',
      t: zero
        ? juntar(
            zero.name,
            estopimDoCatalogo(zero.trigger)?.nome,
            efeitoZeroDoCatalogo(zero.effect)?.nome,
            zero.notes,
          )
        : '',
    },
    {
      r: 'Aprendidos',
      t: nomes(d.learned.map((x) => aprendivelDoCatalogo(x.kind, x.catalog)?.nome)),
    },
    { r: 'Magissementes', t: nomes(d.garden.known.map((id) => sementeDoCatalogo(id)?.nome)) },
    { r: 'Acampamento', t: nomes(d.camp.chosen.map((id) => atividadeDoCatalogo(id)?.nome)) },
    {
      r: 'Mnemosferas',
      t: nomes(
        d.technospheres.mnemospheres.map((m) => m.name.trim() || nomeDaClasseDaMnemosfera(m)),
      ),
    },
    {
      r: 'Hoplosferas',
      t: nomes(d.technospheres.hoplospheres.map((h) => hoplosferaDoCatalogo(h.catalog)?.nome)),
    },
    {
      r: 'Veículo Pessoal',
      t: frame
        ? juntar(
            INFO_DA_ESTRUTURA[frame].nome,
            nomes(
              d.vehicle.modules.map(
                (m) =>
                  (m.name.trim() || moduloDoCatalogo(m.catalog)?.nome || 'Módulo') +
                  (m.active ? ' (ativo)' : ''),
              ),
            ),
          )
        : '',
    },
  ].filter((x) => x.t)
}

export const desenharFolha: DesenharFolha<DadosFu> = (d, ctx) => {
  const npc = d.kind === 'npc'
  const paginas: Pincel[] = []
  const sobras: Bloco[] = []
  const nova = () => {
    const pg = new Pincel(LARGURA, ALTURA)
    paginas.push(pg)
    return pg
  }
  const p = nova()
  const quadro = (
    nome: string,
    textos: Paragrafo[],
    [x, y, w, h]: [number, number, number, number],
  ) => {
    painel(p, nome, x, y, w, h)
    const resto = p.caixaDeTexto(x + 12, y + 13, w - 22, h - 19, textos, TEXTO)
    if (resto.length) sobras.push({ titulo: `${nome} (continuação)`, paragrafos: resto })
  }

  const classes = d.classes.map((c) => {
    const classe = classeDoCatalogo(c.catalog)
    return { c, classe, nome: classe?.nome ?? (c.name || 'Classe') }
  })
  cabecalho(
    p,
    ctx.nome,
    npc
      ? juntar(`Nível ${d.level}`, NOME_DA_ESPECIE[d.npc.species], NOME_DO_POSTO[d.npc.rank])
      : juntar(`Nível ${d.level}`, ...classes.map(({ c, nome }) => `${nome} ${c.level}`)),
  )

  // Atributos e condições
  const x1 = MARGEM
  const w1 = 262
  painel(p, 'Atributos e condições', x1, 62, w1, 122)
  p.retangulo(x1 + 6, 74, 106, 104, { fundo: NEVOA }, 6)
  ATRIBUTOS.forEach((a, i) => {
    const y = 78 + i * 25
    p.texto(x1 + 68, y + 15, NOME_DO_ATRIBUTO[a].nome.toUpperCase(), {
      ...ROTULO,
      tamanho: 10.5,
      ancora: 'fim',
      maximo: 56,
    })
    const [base, agora] = [baseDoAtributo(d, a), dadoAtual(d, a)]
    p.traco(`M${x1 + 91} ${y - 1}l14 11.5l-14 11.5l-14 -11.5Z`, {
      cor: VERDE,
      fundo: '#fff',
      espessura: 1.1,
    })
    p.texto(x1 + 91, y + 14.5, `d${agora}`, {
      ...NUMERO,
      tamanho: 11.5,
      ancora: 'meio',
      cor: agora < base ? VERMELHO : TINTA,
    })
    const st = STATUS_DO_ATRIBUTO[a]
    marca(p, x1 + 120, y + 6.5, d.statuses[st] && !imuneAoStatus(d, st))
    p.texto(x1 + 133, y + 14, NOME_DO_STATUS[st].nome, { ...VALOR, maximo: 46 })
    if (i < 3) separador(p, x1 + 118, x1 + 180, y + 22.5)
  })
  ;(['enraged', 'poisoned'] as const).forEach((st, i) => {
    const y = 78 + i * 50
    p.traco(`M${x1 + 182} ${y + 10.5}h7v25h-7M${x1 + 189} ${y + 23}h5`, {
      cor: VERMELHO,
      espessura: 0.9,
      opacidade: 0.6,
    })
    marca(p, x1 + 196, y + 19, d.statuses[st] && !imuneAoStatus(d, st))
    p.texto(x1 + 208, y + 26.5, NOME_DO_STATUS[st].nome, { ...VALOR, maximo: 50 })
  })

  // Traços e laços
  painel(p, 'Traços', x1, 202, w1, 92)
  const tracos: [string, string][] = npc
    ? [
        ['Espécie', juntar(NOME_DA_ESPECIE[d.npc.species], NOME_DO_POSTO[d.npc.rank])],
        ['Traços', d.npc.traits.filter((t) => t.trim()).join(', ')],
        ['Vilão', d.npc.villain.tier === 'none' ? '' : NOME_DO_VILAO[d.npc.villain.tier]],
      ]
    : [
        ['Identidade', d.traits.identity],
        ['Tema', d.traits.theme],
        ['Origem', juntar(d.traits.origin, d.traits.pronouns)],
      ]
  tracos.forEach(([rotulo, valor], i) => {
    const y = 211 + i * 27
    p.texto(x1 + 12, y + 15, rotulo.toUpperCase(), ROTULO)
    const resto = p.caixaDeTexto(x1 + 72, y + 4, w1 - 82, 23, [{ t: valor }], {
      ...TEXTO,
      tamanho: 11,
      minimo: 7.5,
    })
    if (resto.length) sobras.push({ titulo: rotulo, paragrafos: resto })
    if (i < 2) separador(p, x1 + 8, x1 + w1 - 8, y + 26)
  })
  if (npc) {
    const calculo = calculoDaFicha(d)
    quadro(
      'Regras especiais',
      modeloDaFicha(d).specials.map((s) => ({ r: s.name || 'Regra', t: s.text })),
      [x1, 312, w1, FIM - 312],
    )
    quadro(
      'Ataques',
      calculo.ataques.map((a) => ({
        r: a.nome,
        t: juntar(
          a.distancia ? 'à distância' : 'corpo a corpo',
          a.precisao,
          dano(a.dano, a.tipo),
          a.notas,
        ),
      })),
      [446, 164, LARGURA - MARGEM - 446, 130],
    )
    quadro(
      'Feitiços',
      modeloDaFicha(d).spells.map((s) => ({
        r: s.name || 'Feitiço',
        t: juntar(
          `${s.cost} PM`,
          s.target,
          s.damage !== null && dano(s.damage + calculo.bonusDeDano, s.type),
          s.effect,
        ),
      })),
      [446, 312, LARGURA - MARGEM - 446, 130],
    )
    quadro('Anotações', paragrafos(ctx.anotacoes), [446, 460, LARGURA - MARGEM - 446, FIM - 460])
  } else {
    painel(p, 'Laços', x1, 312, w1, 174)
    for (let i = 0; i < 6; i++) {
      const y = 321 + i * 27
      const b = d.bonds[i]
      p.texto(x1 + 12, y + 16, b?.name ?? '', { ...VALOR, maximo: 82 })
      PARES_DE_EMOCAO.forEach((par, k) =>
        par.forEach((e, j) => {
          const x = x1 + 98 + k * 57
          marca(p, x, y + 2 + j * 11.5, !!b?.[e], 7)
          p.texto(x + 10, y + 8.3 + j * 11.5, NOME_DA_EMOCAO[e], {
            ...VALOR,
            tamanho: 8.4,
            maximo: 43,
          })
        }),
      )
      if (i < 5) separador(p, x1 + 8, x1 + w1 - 8, y + 25.5)
    }

    // Pontos e dinheiro
    const w4 = (w1 - 16) / 3
    ;(
      [
        ['Fabula', d.fabulaPoints, ''],
        ['PI', atualDa(d, 'ip'), `de ${maximoDa(d, 'ip')}`],
        ['Zênites', d.inventory.zenit, `EXP ${d.exp}`],
      ] as const
    ).forEach(([nome, valor, nota], i) => {
      const x = x1 + i * (w4 + 8)
      painel(p, nome, x, 506, w4, FIM - 506)
      p.texto(x + w4 / 2, 545, valor, { ...NUMERO, tamanho: 24, ancora: 'meio', maximo: w4 - 14 })
      p.texto(x + w4 / 2, 562, nota, { ...VALOR, tamanho: 9.5, ancora: 'meio' })
    })

    // Equipamento, poderes e feitiços
    const x3 = 446
    const w3 = LARGURA - MARGEM - x3
    const armas = armasNasMaos(d)
    quadro(
      'Equipamento',
      [
        ...armas.map((a) => {
          const n = numerosDoAtaque(d, a)
          const [x, y] = parDoAtaque(d, a)
          return {
            r: a.nome,
            t: juntar(
              `[${sigla(x)} + ${sigla(y)}] ${sinal(n.bonusDePrecisao)}`.trim(),
              `[${dano(n.n, n.tipoDeDano)}]`,
              n.magica && 'mira a Defesa Mágica',
            ),
          }
        }),
        ...(['mainHand', 'offHand', 'armor', 'accessory'] as const).flatMap((espaco) => {
          const item = itemPorId(d, equipadoNoEspaco(d, espaco))
          return item && !armas.some((a) => a.nome === item.name)
            ? [{ r: NOME_DO_ESPACO[espaco], t: juntar(item.name, resumoDoItem(item)) }]
            : []
        }),
      ],
      [x3, 164, w3, 108],
    )
    const wm = (w3 - 12) / 2
    quadro(
      'Poderes',
      [
        ...classes.flatMap(({ c, classe, nome }): Paragrafo[] => [
          { r: `${nome} ${c.level}`, t: dominada(c) ? 'dominada' : ' ' },
          ...(classe
            ? skillsNaClasse(classe, c)
                .filter((s) => s.sl > 0)
                .map((s) => ({ t: `• ${s.nome}${s.maximo > 1 ? ` (NP ${s.sl})` : ''}` }))
            : []),
        ]),
        ...d.heroicSkills.map((h) => ({ r: h.name || 'Poder heroico', t: h.notes || 'heroico' })),
      ],
      [x3, 290, wm, FIM - 290],
    )
    quadro(
      'Feitiços',
      d.spells.map((s) => {
        const n = numerosDoFeitico(s)
        return {
          r: `${n.ofensivo ? '⚡ ' : ''}${n.nome}`,
          t: juntar(
            n.mpAte != null
              ? `${n.mp} a ${n.mpAte} PM`
              : `${n.mp} PM${n.porAlvo ? ' por alvo' : ''}`,
            n.alvo,
            n.duracao,
            n.dano && dano(n.dano.n, n.dano.tipo),
            s.notes,
          ),
        }
      }),
      [x3 + wm + 12, 290, wm, FIM - 290],
    )
  }

  // Retrato e afinidades
  const x2 = 300
  const w2 = 132
  p.retangulo(x2, 62, w2, 232, { cor: VERDE, fundo: NEVOA, espessura: 3 }, 9)
  if (ctx.retrato)
    p.imagem(ctx.retrato.src, ctx.retrato.largura, ctx.retrato.altura, x2 + 4, 66, w2 - 8, 224)
  else cristal(p, x2 + w2 / 2, 178, 34, VERDE_CLARO)
  painel(p, 'Afinidades', x2, 312, w2, npc ? 174 : 261)
  const afinidades = afinidadesDaFicha(d)
  const passo = npc ? 17.4 : 27
  TIPOS_DE_DANO.forEach((t, i) => {
    const y = 326 + i * passo
    const a = afinidades[t]
    const nome = nomeDoCodigo(t)
    p.texto(x2 + 12, y + 7, nome.charAt(0).toUpperCase() + nome.slice(1), {
      ...ROTULO,
      tamanho: 10.5,
    })
    if (a)
      p.texto(x2 + w2 - 10, y + 7, NOME_DA_AFINIDADE[a], {
        ...VALOR,
        ancora: 'fim',
        cor: VERMELHO,
        negrito: true,
      })
    if (i < TIPOS_DE_DANO.length - 1) separador(p, x2 + 8, x2 + w2 - 8, y + passo / 2 + 5.5)
  })
  if (npc) {
    const vilao = d.npc.villain.tier
    painel(p, 'Ultima', x2, 506, w2, FIM - 506)
    p.texto(
      x2 + w2 / 2,
      548,
      vilao === 'none' ? '—' : `${ultimaAtual(d)} de ${ULTIMA_DO_VILAO[vilao]}`,
      {
        ...NUMERO,
        ancora: 'meio',
      },
    )
  }

  // PV, PM e defesas
  const x3 = 446
  painel(p, 'Pontos de vida e de mente', x3, 62, 214, 84)
  p.texto(x3 + 84, 82, 'MÁXIMO', { ...ROTULO, tamanho: 8, ancora: 'meio' })
  p.texto(x3 + 162, 82, 'ATUAL', { ...ROTULO, tamanho: 8, ancora: 'meio' })
  ;(
    [
      ['PV', 'hp', VERMELHO],
      ['PM', 'mp', AZUL],
    ] as const
  ).forEach(([nome, m, cor], i) => {
    const y = 105 + i * 30
    p.texto(x3 + 26, y, nome, { ...NUMERO, cor, ancora: 'meio' })
    p.texto(x3 + 84, y, maximoDa(d, m), { ...NUMERO, ancora: 'meio' })
    p.texto(x3 + 162, y, atualDa(d, m), { ...NUMERO, ancora: 'meio' })
    if (!i) separador(p, x3 + 10, x3 + 204, y + 6)
  })
  const x5 = x3 + 226
  const w5 = LARGURA - MARGEM - x5
  painel(p, 'Defesas', x5, 62, w5, 84)
  ;(
    [
      ['Crise', limiteDaCrisis(d)],
      ['Iniciativa', comSinal(initiative(d))],
      ['Defesa', defense(d)],
      ['Defesa Mágica', magicDefense(d)],
    ] as const
  ).forEach(([nome, valor], i) => {
    const y = 85 + i * 17.6
    p.texto(x5 + w5 - 46, y, nome.toUpperCase(), { ...ROTULO, ancora: 'fim' })
    p.texto(x5 + w5 - 22, y + 1, valor, { ...NUMERO, tamanho: 14, ancora: 'meio' })
    if (i < 3) separador(p, x5 + 12, x5 + w5 - 8, y + 5)
  })

  // O resto, nas páginas seguintes
  const equipados = new Set(
    (['mainHand', 'offHand', 'armor', 'accessory'] as const).map((e) => equipadoNoEspaco(d, e)),
  )
  const blocos = comTexto([
    ...sobras,
    {
      titulo: 'Mochila',
      paragrafos: d.inventory.items
        .filter((i) => !npc && (!equipados.has(i.id) || i.notes || i.qualities))
        .map((i) => ({
          r: i.name || 'Item',
          t: juntar(resumoDoItem(i), linhaDaQuality(i), i.qualities, i.notes) || ' ',
        })),
    },
    {
      titulo: 'Materiais',
      paragrafos: d.materials.map((m) => ({
        t: juntar(`${m.qty}× ${m.name || 'Material'}`, m.note),
      })),
    },
    ...d.arcana.bound.map((a) => {
      const { nome, dominios } = textosDoArcano(a, d.level)
      return {
        titulo: `Arcano: ${nome}`,
        paragrafos: [
          { r: 'Domínios', t: dominios || '—' },
          // O texto do livro não vai para o arquivo; o que o grupo escreveu, sim.
          ...(a.catalog
            ? []
            : [
                { r: 'Fundir', t: a.merge },
                { r: 'Dispensar', t: a.dismiss },
              ].filter((x) => x.t.trim())),
        ],
      }
    }),
    { titulo: 'Outros poderes', paragrafos: npc ? [] : outrosPoderes(d) },
    ...d.projects.map((x) => ({
      titulo: `Projeto: ${x.name || 'sem nome'}`,
      paragrafos: [
        { r: 'Progresso', t: `${x.progress} de ${progressoPedido(x)}` },
        ...(x.ingredient ? [{ r: 'Ingrediente', t: x.ingredient }] : []),
        ...(x.flaw ? [{ r: 'Defeito', t: x.flawText || 'sim' }] : []),
        ...paragrafos(x.notes),
      ],
    })),
    !npc && { titulo: 'Anotações', paragrafos: paragrafos(ctx.anotacoes) },
  ])
  emColunas(blocos, {
    vao: 18,
    recuo: { cima: 13, baixo: 8, lado: 12 },
    letra: 'Estreita',
    tamanho: 10.5,
    cor: TINTA,
    moldura: painel,
    novaPagina: () => {
      const pg = nova()
      cabecalho(pg, ctx.nome, `Nível ${d.level}`)
      return {
        pincel: pg,
        x: MARGEM,
        largura: LARGURA - 2 * MARGEM,
        inicio: [64, 64, 64],
        fim: FIM,
      }
    },
  })
  return paginas
}
