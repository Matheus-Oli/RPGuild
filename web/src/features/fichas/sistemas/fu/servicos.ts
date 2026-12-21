import { novoId } from '../../componentes/edicao'
import type { Remendo } from '../../remendo'
import { numerosVazios, type DadosFu } from './dados'
import { custoEmZenit } from './natural/comercio'

/**
 * Serviços e transporte (livro básico, p. 124–125). As tabelas são só guia para o mestre; a ficha
 * deixa pagar o serviço ou comprar o meio de transporte, descontando o zenit.
 */

export interface Servico {
  id: string
  grupo: 'Serviços de vila' | 'Serviços de viagem'
  nome: string
  custo: number
  descricao: string
}

export const SERVICOS: Servico[] = [
  {
    id: 'ip-recharge',
    grupo: 'Serviços de vila',
    nome: 'Recarga de PI',
    custo: 10,
    descricao: 'Recupera 1 PI de um personagem.',
  },
  {
    id: 'rest-village',
    grupo: 'Serviços de vila',
    nome: 'Descanso (aldeia)',
    custo: 5,
    descricao: 'Uma pessoa descansa por uma noite.',
  },
  {
    id: 'rest-town',
    grupo: 'Serviços de vila',
    nome: 'Descanso (vila)',
    custo: 10,
    descricao: 'Uma pessoa descansa por uma noite.',
  },
  {
    id: 'rest-city',
    grupo: 'Serviços de vila',
    nome: 'Descanso (cidade)',
    custo: 20,
    descricao: 'Uma pessoa descansa por uma noite.',
  },
  {
    id: 'travel-land',
    grupo: 'Serviços de viagem',
    nome: 'Viagem terrestre',
    custo: 10,
    descricao: 'Uma pessoa viaja por um dia.',
  },
  {
    id: 'travel-water',
    grupo: 'Serviços de viagem',
    nome: 'Viagem aquática',
    custo: 20,
    descricao: 'Uma pessoa viaja por um dia.',
  },
  {
    id: 'travel-air',
    grupo: 'Serviços de viagem',
    nome: 'Viagem aérea',
    custo: 40,
    descricao: 'Uma pessoa viaja por um dia.',
  },
  // Atlas Techno Fantasy, p. 79 (campanhas com viagem espacial).
  {
    id: 'travel-interplanetary',
    grupo: 'Serviços de viagem',
    nome: 'Viagem interplanetária',
    custo: 60,
    descricao: 'Uma pessoa viaja por um dia (Atlas Techno Fantasy, p. 79).',
  },
  {
    id: 'travel-interstellar',
    grupo: 'Serviços de viagem',
    nome: 'Viagem interestelar',
    custo: 100,
    descricao: 'Uma pessoa viaja por um dia (Atlas Techno Fantasy, p. 79).',
  },
]

export interface Transporte {
  id: string
  grupo: 'Montaria' | 'Veículo'
  nome: string
  custo: number
  passageiros: string
  /** Quantas vezes a distância de um dia de Viagem. */
  distancia: number
  /** Só nas naves (Atlas Techno Fantasy, p. 79): os multiplicadores planetário / interplanetário / interestelar. */
  espaco?: string
}

export const TRANSPORTES: Transporte[] = [
  {
    id: 'mount-land',
    grupo: 'Montaria',
    nome: 'Montaria terrestre',
    custo: 200,
    passageiros: 'Um ou dois',
    distancia: 2,
  },
  {
    id: 'mount-water',
    grupo: 'Montaria',
    nome: 'Montaria aquática',
    custo: 500,
    passageiros: 'Cerca de seis',
    distancia: 2,
  },
  {
    id: 'mount-sub',
    grupo: 'Montaria',
    nome: 'Montaria submarina',
    custo: 1000,
    passageiros: 'Cerca de seis',
    distancia: 2,
  },
  {
    id: 'mount-air',
    grupo: 'Montaria',
    nome: 'Montaria voadora',
    custo: 2000,
    passageiros: 'Cerca de seis',
    distancia: 3,
  },
  {
    id: 'vehicle-land',
    grupo: 'Veículo',
    nome: 'Veículo terrestre',
    custo: 600,
    passageiros: 'Cerca de seis',
    distancia: 2,
  },
  {
    id: 'vehicle-water',
    grupo: 'Veículo',
    nome: 'Veículo aquático',
    custo: 2000,
    passageiros: 'Cerca de dez',
    distancia: 2,
  },
  {
    id: 'vehicle-sub',
    grupo: 'Veículo',
    nome: 'Veículo submarino',
    custo: 4000,
    passageiros: 'Cerca de dez',
    distancia: 2,
  },
  {
    id: 'vehicle-air',
    grupo: 'Veículo',
    nome: 'Veículo voador',
    custo: 8000,
    passageiros: 'Cerca de vinte',
    distancia: 3,
  },
  // Atlas Techno Fantasy, p. 79. A coluna "distância" do livro: planetária / interplanetária / interestelar.
  {
    id: 'mount-interplanetary',
    grupo: 'Montaria',
    nome: 'Montaria interplanetária',
    custo: 3000,
    passageiros: 'Cerca de seis',
    distancia: 3,
    espaco: '×3 / ×1 / –',
  },
  {
    id: 'mount-interstellar',
    grupo: 'Montaria',
    nome: 'Montaria interestelar',
    custo: 6000,
    passageiros: 'Cerca de dez',
    distancia: 3,
    espaco: '×3 / ×2 / ×1',
  },
  {
    id: 'vehicle-interplanetary',
    grupo: 'Veículo',
    nome: 'Veículo interplanetário',
    custo: 15000,
    passageiros: 'Cerca de vinte',
    distancia: 3,
    espaco: '×3 / ×1 / –',
  },
  {
    // O livro imprime "Planetário" nesta linha (provável erro: a tabela pede "Interestelar").
    id: 'vehicle-interstellar',
    grupo: 'Veículo',
    nome: 'Veículo interestelar',
    custo: 20000,
    passageiros: 'Cerca de cinquenta',
    distancia: 4,
    espaco: '×4 / ×2 / ×1',
  },
]

/** Por que não dá para pagar (null = dá). */
export const motivoParaNaoPagarCusto = (d: DadosFu, custo: number): string | null =>
  d.inventory.zenit < custo ? `Faltam ${custo - d.inventory.zenit} zênites.` : null

/** O custo do serviço no povoado atual (prosperidade: metade, ou descanso de graça). */
export const custoDoServico = (d: DadosFu, s: Servico) =>
  custoEmZenit(d, s.custo, s.id.startsWith('rest-'))

/** Paga um serviço: só desconta o zenit (o efeito fica por conta da mesa). */
export function pagarServico(d: DadosFu, s: Servico): Remendo<DadosFu> | string {
  const custo = custoDoServico(d, s)
  const motivo = motivoParaNaoPagarCusto(d, custo)
  if (motivo) return motivo
  return { inventory: { ...d.inventory, zenit: d.inventory.zenit - custo } }
}

/** Compra um meio de transporte: desconta o zenit e põe na mochila como item livre (não se equipa). */
export function comprarTransporte(d: DadosFu, t: Transporte): Remendo<DadosFu> | string {
  const custo = custoEmZenit(d, t.custo)
  const motivo = motivoParaNaoPagarCusto(d, custo)
  if (motivo) return motivo
  return {
    inventory: {
      ...d.inventory,
      zenit: d.inventory.zenit - custo,
      items: [
        ...d.inventory.items,
        {
          id: novoId(),
          catalog: null,
          kind: 'other',
          name: t.nome,
          cost: t.custo,
          qualities: '',
          notes: `${t.passageiros} passageiros; distância de Viagem ×${t.distancia}.`,
          stats: numerosVazios(),
          rare: null,
          custom: null,
        },
      ],
    },
  }
}
