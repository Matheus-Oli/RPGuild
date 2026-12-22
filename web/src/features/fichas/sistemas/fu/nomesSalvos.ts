import { PECULIARIDADES } from './atlas/peculiaridades'
import { CLASSES } from './classes'
import { lerDados as lerDadosCrus, type DadosFu } from './dados'
import { EQUIPAMENTO } from './equipamento'
import { HEROICAS } from './heroicas'
import { QUALITIES } from './qualidades'
import { EXEMPLOS } from './raros'
import { MODULOS } from './techno/veiculo'

/**
 * A ficha grava uma cópia do nome de cada coisa do catálogo (dá para renomear). As fichas feitas
 * quando a tela era em inglês guardam o nome em inglês: se ele ainda é o do livro (vira o mesmo id em
 * kebab-case), a leitura troca pelo nome em português. Nome dado pelo jogador não muda.
 */
type Catalogo = Map<string, string>
const mapa = (lista: { id: string; nome: string }[]): Catalogo =>
  new Map(lista.map((x) => [x.id, x.nome]))

const ITENS = mapa([...EQUIPAMENTO, ...EXEMPLOS])
const CLASSE = mapa(CLASSES)
const HEROICA = mapa(HEROICAS)
const QUALITY = mapa(QUALITIES)
const PECULIARIDADE = mapa(PECULIARIDADES)
const MODULO = mapa(MODULOS)

/** Nomes fixos que não vêm de um catálogo com id. */
const FIXOS: Record<string, string> = {
  'Veículo terrestre (Traveling Workshop)': 'Veículo terrestre (Oficina Itinerante)',
}

/** A classe gravada no feitiço (é comparada na conta do teste de Magia da Fera Falante). */
const CLASSE_DO_FEITICO: Record<string, string> = {
  ...Object.fromEntries(CLASSES.map((c) => [c.id[0].toUpperCase() + c.id.slice(1), c.nome])),
  Arboreal: 'Arbóreo',
  'Talking Beast': 'Fera Falante',
}

const emId = (nome: string) =>
  nome
    .replace(/['’!?]/g, '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** O nome em português, ou o próprio nome se ele não é o do livro em inglês. */
const trocar = (nome: string, catalogo: Catalogo, id: string | null | undefined) => {
  const chave = emId(nome)
  return (id === chave && catalogo.get(chave)) || FIXOS[nome] || nome
}

export function comNomesEmPortugues(d: DadosFu): DadosFu {
  return {
    ...d,
    classes: d.classes.map((c) => ({ ...c, name: trocar(c.name, CLASSE, c.catalog) })),
    heroicSkills: d.heroicSkills.map((h) => ({ ...h, name: trocar(h.name, HEROICA, h.catalog) })),
    quirk: d.quirk && { ...d.quirk, name: trocar(d.quirk.name, PECULIARIDADE, d.quirk.catalog) },
    spells: d.spells.map((s) => ({
      ...s,
      className: CLASSE_DO_FEITICO[s.className] ?? s.className,
    })),
    inventory: {
      ...d.inventory,
      items: d.inventory.items.map((i) => ({
        ...i,
        name: trocar(i.name, ITENS, i.catalog ?? i.rare?.example),
        rare: i.rare && {
          ...i.rare,
          quality: i.rare.quality && {
            ...i.rare.quality,
            name: trocar(i.rare.quality.name, QUALITY, i.rare.quality.catalog),
          },
        },
      })),
    },
    vehicle: {
      ...d.vehicle,
      modules: d.vehicle.modules.map((m) => ({ ...m, name: trocar(m.name, MODULO, m.catalog) })),
    },
  }
}

/** Lê o `data` da API, com os nomes do livro em português. */
export const lerDados = (bruto: unknown) => comNomesEmPortugues(lerDadosCrus(bruto))
