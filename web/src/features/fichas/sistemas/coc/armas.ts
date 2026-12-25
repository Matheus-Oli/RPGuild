import type { Arma, DanoExtraDaArma } from './dados'

/**
 * O catálogo de armas: a Tabela XVII do livro (p. 401–406), só com nomes e números (sem as notas
 * do livro). Os efeitos especiais (atordoar, queimar, raio da explosão) ficam como uma palavra em
 * `nota`. O dano não traz o Dano Extra: `dx` diz quanto dele a arma soma.
 */

/** Em que época a arma é comum. */
export type EpocaDaArma = 'ambas' | '1920s' | 'moderna' | 'rara'

export type GrupoDeArmas =
  | 'corpo'
  | 'arremesso'
  | 'pistolas'
  | 'rifles'
  | 'espingardas'
  | 'fuzis'
  | 'submetralhadoras'
  | 'metralhadoras'
  | 'explosivos'

export const NOME_DO_GRUPO_DE_ARMAS: Record<GrupoDeArmas, string> = {
  corpo: 'Corpo a corpo',
  arremesso: 'Arremesso e arcos',
  pistolas: 'Pistolas',
  rifles: 'Rifles',
  espingardas: 'Espingardas',
  fuzis: 'Fuzis de assalto',
  submetralhadoras: 'Submetralhadoras',
  metralhadoras: 'Metralhadoras',
  explosivos: 'Explosivos, armas pesadas e outras',
}

export interface ArmaDoCatalogo {
  slug: string
  nome: string
  grupo: GrupoDeArmas
  /** Chave da ficha padrão ou `grupo:Especialização`. */
  pericia: string
  dano: string
  dx: DanoExtraDaArma
  empala: boolean
  alcance: string
  usos: string
  /** Munição na arma (null = não usa); `municaoTexto` quando o livro dá mais de uma opção. */
  municao: number | null
  municaoTexto?: string
  /** "anos 1920 / moderna", como no livro ("—" = não se vende). */
  custo: string
  defeito: number | null
  epoca: EpocaDaArma
  nota?: string
}

type Linha = [
  nome: string,
  pericia: string,
  dano: string,
  dx: DanoExtraDaArma,
  empala: boolean,
  alcance: string,
  usos: string,
  municao: number | null | string,
  custo: string,
  defeito: number | null,
  epoca: EpocaDaArma,
  nota?: string,
]

const T = 'Toque'
const FOR5 = 'FOR/5 m'
const ESP = '10/20/50 m'

// A tabela fica numa linha por arma, como no livro.
// prettier-ignore
const LINHAS: Record<GrupoDeArmas, Linha[]> = {
  corpo: [
    ['Soqueira', 'fightingBrawl', '1d3+1', 'full', false, T, '1', null, '$1 / $10', null, 'ambas'],
    ['Chicote', 'fighting:Chicotes', '1d3', 'half', false, '3 m', '1', null, '$5 / $50', null, '1920s'],
    ['Tocha acesa', 'fightingBrawl', '1d6', 'none', false, T, '1', null, '$0,05 / $0,50', null, 'ambas', 'queimar'],
    ['Motosserra', 'fighting:Motosserras', '2d8', 'none', true, T, '1', null, '— / $300', 95, 'moderna'],
    ['Cassetete (blackjack)', 'fightingBrawl', '1d8', 'full', false, T, '1', null, '$2 / $15', null, 'ambas'],
    ['Porrete grande (bastão de beisebol)', 'fightingBrawl', '1d8', 'full', false, T, '1', null, '$3 / $35', null, 'ambas'],
    ['Porrete pequeno (bastão extensível)', 'fightingBrawl', '1d6', 'full', false, T, '1', null, '$3 / $35', null, 'ambas'],
    ['Garrote', 'fighting:Garrote', '1d6', 'full', true, T, '1', null, '$0,50 / $3', null, 'ambas'],
    ['Machadinha ou foicinha', 'fighting:Machados', '1d6+1', 'full', true, T, '1', null, '$3 / $9', null, 'ambas'],
    ['Faca grande (facão)', 'fightingBrawl', '1d8', 'full', true, T, '1', null, '$4 / $50', null, 'ambas'],
    ['Faca média (de cozinha)', 'fightingBrawl', '1d4+2', 'full', true, T, '1', null, '$2 / $15', null, 'ambas'],
    ['Faca pequena (canivete)', 'fightingBrawl', '1d4', 'full', true, T, '1', null, '$2 / $6', null, 'ambas'],
    ['Cabo eletrizado (220 volts)', 'fightingBrawl', '2d8', 'none', false, T, '1', null, '—', 95, 'moderna', 'atordoar'],
    ['Spray de pimenta', 'fightingBrawl', '', 'none', false, '2 m', '1', 25, '— / $10', null, 'ambas', 'atordoar'],
    ['Nunchaku', 'fighting:Manguais', '1d8', 'full', false, T, '1', null, '$1 / $10', null, 'ambas'],
    ['Lança de cavalaria', 'fighting:Lanças', '1d8+1', 'none', true, T, '1', null, '$25 / $150', null, 'ambas'],
    ['Espada pesada (sabre de cavalaria)', 'fighting:Espadas', '1d8+1', 'full', false, T, '1', null, '$30 / $75', null, 'ambas'],
    ['Espada média (rapieira)', 'fighting:Espadas', '1d6+1', 'full', true, T, '1', null, '$15 / $100', null, 'ambas'],
    ['Espada leve (florete, bengala-espada)', 'fighting:Espadas', '1d6', 'full', true, T, '1', null, '$25 / $100', null, 'ambas'],
    ['Taser (contato)', 'fightingBrawl', '1d3', 'none', false, T, '1', 'Varia', '— / $200', 97, 'moderna', 'atordoar'],
    ['Machado de lenhador', 'fighting:Machados', '1d8+2', 'full', true, T, '1', null, '$5 / $10', null, 'ambas'],
  ],
  arremesso: [
    ['Arco e flecha', 'firearms:Arcos', '1d6', 'half', true, '30 m', '1', 1, '$7 / $75', 97, 'ambas'],
    ['Besta', 'firearms:Arcos', '1d8+2', 'none', true, '50 m', '1/2', 1, '$10 / $100', 96, 'ambas'],
    ['Pedra arremessada', 'throw', '1d4', 'half', false, FOR5, '1', null, '—', null, 'ambas'],
    ['Shuriken', 'throw', '1d3', 'half', true, FOR5, '2', 'Uso único', '$0,50 / $3', 100, 'ambas'],
    ['Lança arremessada', 'throw', '1d8', 'half', true, FOR5, '1', null, '$1 / $25', null, 'rara'],
    ['Bumerangue de guerra', 'throw', '1d8', 'half', false, FOR5, '1', null, '$2 / $4', null, 'rara'],
    ['Taser (dardo)', 'firearmsHandgun', '1d3', 'none', false, '5 m', '1', 3, '— / $400', 95, 'moderna', 'atordoar'],
  ],
  pistolas: [
    ['Pistola de pederneira', 'firearmsHandgun', '1d6+1', 'none', true, '10 m', '1/4', 1, '$30 / $300', 95, 'rara'],
    ['.22 curta automática', 'firearmsHandgun', '1d6', 'none', true, '10 m', '1 (3)', 6, '$25 / $190', 100, 'ambas'],
    ['.25 Derringer (1 cano)', 'firearmsHandgun', '1d6', 'none', true, '3 m', '1', 1, '$12 / $55', 100, '1920s'],
    ['Revólver .32 ou 7,65 mm', 'firearmsHandgun', '1d8', 'none', true, '15 m', '1 (3)', 6, '$15 / $200', 100, 'ambas'],
    ['Automática .32 ou 7,65 mm', 'firearmsHandgun', '1d8', 'none', true, '15 m', '1 (3)', 8, '$20 / $350', 99, 'ambas'],
    ['Revólver .357 Magnum', 'firearmsHandgun', '1d8+1d4', 'none', true, '15 m', '1 (3)', 6, '— / $425', 100, 'moderna'],
    ['Revólver .38 ou 9 mm', 'firearmsHandgun', '1d10', 'none', true, '15 m', '1 (3)', 6, '$25 / $200', 100, 'ambas'],
    ['Automática .38', 'firearmsHandgun', '1d10', 'none', true, '15 m', '1 (3)', 8, '$30 / $375', 99, 'ambas'],
    ['Beretta M9', 'firearmsHandgun', '1d10', 'none', true, '15 m', '1 (3)', 15, '— / $500', 98, 'moderna'],
    ['Glock 17 9 mm', 'firearmsHandgun', '1d10', 'none', true, '15 m', '1 (3)', 17, '— / $500', 98, 'moderna'],
    ['Luger P08', 'firearmsHandgun', '1d10', 'none', true, '15 m', '1 (3)', 8, '$75 / $600', 99, 'ambas'],
    ['Revólver .41', 'firearmsHandgun', '1d10', 'none', true, '15 m', '1 (3)', 8, '$30 / —', 100, '1920s'],
    ['Revólver .44 Magnum', 'firearmsHandgun', '1d10+1d4+2', 'none', true, '15 m', '1 (3)', 6, '— / $475', 100, 'moderna'],
    ['Revólver .45', 'firearmsHandgun', '1d10+2', 'none', true, '15 m', '1 (3)', 6, '$30 / $300', 100, 'ambas'],
    ['Automática .45', 'firearmsHandgun', '1d10+2', 'none', true, '15 m', '1 (3)', 7, '$40 / $375', 100, 'ambas'],
    ['IMI Desert Eagle', 'firearmsHandgun', '1d10+1d6+3', 'none', true, '15 m', '1 (3)', 7, '— / $650', 94, 'moderna'],
    ['Pistola sinalizadora', 'firearmsHandgun', '1d10+1d3', 'none', false, '10 m', '1/2', 1, '$15 / $75', 100, 'ambas', 'queimar'],
  ],
  rifles: [
    ['Mosquete Springfield .58', 'firearmsRifle', '1d10+4', 'none', true, '60 m', '1/4', 1, '$25 / $350', 95, 'rara'],
    ['Rifle de ferrolho .22', 'firearmsRifle', '1d6+1', 'none', true, '30 m', '1', 6, '$13 / $70', 99, 'ambas'],
    ['Carabina de alavanca .30', 'firearmsRifle', '2d6', 'none', true, '50 m', '1', 6, '$19 / $150', 98, 'ambas'],
    ['Rifle Martini-Henry .45', 'firearmsRifle', '1d8+1d6+3', 'none', true, '80 m', '1/3', 1, '$20 / $200', 100, '1920s'],
    ['Rifle de ar do Coronel Moran', 'firearmsRifle', '2d6+1', 'none', true, '20 m', '1/3', 1, '$200', 88, '1920s'],
    ['Garand M1 ou M2', 'firearmsRifle', '2d6+4', 'none', true, '110 m', '1', 8, '$400', 100, 'moderna'],
    ['Carabina SKS', 'firearmsRifle', '2d6+1', 'none', true, '90 m', '1 (2)', 10, '$500', 97, 'moderna'],
    ['Lee-Enfield .303', 'firearmsRifle', '2d6+4', 'none', true, '110 m', '1', 10, '$50 / $300', 100, 'ambas'],
    ['Rifle de ferrolho .30-06', 'firearmsRifle', '2d6+4', 'none', true, '110 m', '1', 5, '$75 / $175', 100, 'ambas'],
    ['Rifle semiautomático .30-06', 'firearmsRifle', '2d6+4', 'none', true, '110 m', '1', 5, '$275', 100, 'moderna'],
    ['Rifle Marlin .444', 'firearmsRifle', '2d8+4', 'none', true, '110 m', '1', 5, '$400', 98, 'moderna'],
    ['Rifle para elefantes (2 canos)', 'firearmsRifle', '3d6+4', 'none', true, '100 m', '1 ou 2', 2, '$400 / $1.800', 100, 'ambas'],
  ],
  espingardas: [
    ['Espingarda calibre 20 (2 canos)', 'firearmsRifle', '2d6/1d6/1d3', 'none', false, ESP, '1 ou 2', 2, '$35 / rara', 100, '1920s'],
    ['Espingarda calibre 16 (2 canos)', 'firearmsRifle', '2d6+2/1d6+1/1d4', 'none', false, ESP, '1 ou 2', 2, '$40 / rara', 100, '1920s'],
    ['Espingarda calibre 12 (2 canos)', 'firearmsRifle', '4d6/2d6/1d6', 'none', false, ESP, '1 ou 2', 2, '$40 / $200', 100, 'ambas'],
    ['Escopeta calibre 12 (de bombear)', 'firearmsRifle', '4d6/2d6/1d6', 'none', false, ESP, '1', 5, '$45 / $100', 100, 'moderna'],
    ['Escopeta calibre 12 (semiautomática)', 'firearmsRifle', '4d6/2d6/1d6', 'none', false, ESP, '1 (2)', 5, '$45 / $100', 100, 'moderna'],
    ['Escopeta calibre 12 (2 canos, serrada)', 'firearmsRifle', '4d6/1d6', 'none', false, '5/10 m', '1 ou 2', 2, '—', 100, '1920s'],
    ['Espingarda calibre 10 (2 canos)', 'firearmsRifle', '4d6+2/2d6+1/1d4', 'none', false, ESP, '1 ou 2', 2, 'rara', 100, 'rara'],
    ['Benelli M3 calibre 12', 'firearmsRifle', '4d6/2d6/1d6', 'none', false, ESP, '1 (2)', 7, '— / $895', 100, 'moderna'],
    ['SPAS calibre 12', 'firearmsRifle', '4d6/2d6/1d6', 'none', false, ESP, '1', 8, '— / $600', 98, 'moderna'],
  ],
  fuzis: [
    ['AK-47 ou AKM', 'firearmsRifle', '2d6+1', 'none', true, '100 m', '1 (2) ou automático', 30, '— / $200', 100, 'moderna'],
    ['AK-74', 'firearmsRifle', '2d6', 'none', true, '110 m', '1 (2) ou automático', 30, '— / $1.000', 97, 'moderna'],
    ['Barrett M82', 'firearmsRifle', '2d10+1d8+6', 'none', true, '250 m', '1', 11, '— / $3.000', 96, 'moderna'],
    ['FN FAL', 'firearmsRifle', '2d6+4', 'none', true, '110 m', '1 (2) ou rajada de 3', 20, '— / $1.500', 97, 'moderna'],
    ['Galil', 'firearmsRifle', '2d6', 'none', true, '110 m', '1 ou automático', 20, '— / $2.000', 98, 'moderna'],
    ['M16A2', 'firearmsRifle', '2d6', 'none', true, '110 m', '1 (2) ou rajada de 3', 30, '—', 97, 'moderna'],
    ['M4', 'firearmsRifle', '2d6', 'none', true, '90 m', '1 ou rajada de 3', 30, '—', 97, 'moderna'],
    ['Steyr AUG', 'firearmsRifle', '2d6', 'none', true, '110 m', '1 (2) ou automático', 30, '— / $1.100', 99, 'moderna'],
    ['Beretta M70/90', 'firearmsRifle', '2d6', 'none', true, '110 m', '1 ou automático', 30, '— / $2.800', 99, 'moderna'],
  ],
  submetralhadoras: [
    ['Bergmann MP18 / MP28', 'firearms:Submetralhadoras', '1d10', 'none', true, '20 m', '1 (2) ou automático', '20/30/32', '$1.000 / $20.000', 96, '1920s'],
    ['Heckler & Koch MP5', 'firearms:Submetralhadoras', '1d10', 'none', true, '20 m', '1 (2) ou automático', '15/30', '—', 97, 'moderna'],
    ['Ingram MAC-11', 'firearms:Submetralhadoras', '1d10', 'none', true, '15 m', '1 (3) ou automático', 32, '— / $750', 96, 'moderna'],
    ['Skorpion', 'firearms:Submetralhadoras', '1d8', 'none', true, '15 m', '1 (3) ou automático', 20, '—', 96, 'moderna'],
    ['Thompson', 'firearms:Submetralhadoras', '1d10+2', 'none', true, '20 m', '1 ou automático', '20/30/50', '$200 / $1.600', 96, '1920s'],
    ['Uzi', 'firearms:Submetralhadoras', '1d10', 'none', true, '20 m', '1 (2) ou automático', 32, '— / $1.000', 98, 'moderna'],
  ],
  metralhadoras: [
    ['Metralhadora Gatling 1882', 'firearms:Metralhadoras', '2d6+4', 'none', true, '100 m', 'Automático', 200, '$2.000 / $14.000', 96, 'rara'],
    ['Browning Automatic Rifle M1918', 'firearms:Metralhadoras', '2d6+4', 'none', true, '90 m', '1 (2) ou automático', 20, '$800 / $1.500', 100, '1920s'],
    ['Browning M1917A1 .30', 'firearms:Metralhadoras', '2d6+4', 'none', true, '150 m', 'Automático', 250, '$3.000 / $30.000', 96, '1920s'],
    ['Bren', 'firearms:Metralhadoras', '2d6+4', 'none', true, '110 m', '1 ou automático', '30/100', '$3.000 / $50.000', 96, '1920s'],
    ['Lewis Mark I', 'firearms:Metralhadoras', '2d6+4', 'none', true, '110 m', 'Automático', '47/97', '$3.000 / $20.000', 96, '1920s'],
    ['Minigun', 'firearms:Metralhadoras', '2d6+4', 'none', true, '200 m', 'Automático', 4000, '—', 98, 'moderna'],
    ['FN Minimi 5,56 mm', 'firearms:Metralhadoras', '2d6', 'none', true, '110 m', 'Automático', '30/200', '—', 99, 'moderna'],
    ['Vickers .303', 'firearms:Metralhadoras', '2d6+4', 'none', true, '110 m', 'Automático', 250, '—', 99, '1920s'],
  ],
  explosivos: [
    ['Coquetel molotov', 'throw', '2d6', 'none', false, FOR5, '1/2', 'Uso único', '—', 95, 'ambas', 'queimar'],
    ['Lança-granadas M79', 'firearms:Armas Pesadas', '3d10', 'none', false, '20 m', '1/3', 1, '—', 99, 'moderna', 'raio de 2 m'],
    ['Banana de dinamite', 'throw', '4d10', 'none', false, FOR5, '1/2', 'Uso único', '$2 / $5', 99, 'ambas', 'raio de 3 m'],
    ['Detonador', 'electricalRepair', '2d10', 'none', false, '—', '—', 'Um uso', '$1 / $20 a caixa', 100, 'ambas', 'raio de 1 m'],
    ['Bomba de tubo', 'uncommon:Demolições', '1d10', 'none', false, 'No local', 'No local', 'Uso único', '—', 95, 'ambas', 'raio de 3 m'],
    ['Explosivo plástico C-4 (100 g)', 'uncommon:Demolições', '6d10', 'none', false, 'No local', 'No local', 'Uso único', '—', 99, 'moderna', 'raio de 3 m'],
    ['Granada de mão', 'throw', '4d10', 'none', false, FOR5, '1/2', 'Uso único', '—', 99, 'ambas', 'raio de 3 m'],
    ['Morteiro 81 mm', 'uncommon:Artilharia', '6d10', 'none', false, '500 m', '2', 'Separada', '—', 100, 'moderna', 'raio de 6 m'],
    ['Canhão de artilharia 75 mm', 'uncommon:Artilharia', '10d10', 'none', false, '500 m', '1/4', 'Separada', '$1.500 / —', 99, 'ambas', 'raio de 2 m'],
    ['Canhão de tanque 120 mm', 'uncommon:Artilharia', '15d10', 'none', false, '2.000 m', '1', 'Separada', '—', 100, 'moderna', 'raio de 4 m'],
    ['Artilharia naval de 5 polegadas', 'uncommon:Artilharia', '12d10', 'none', false, '3.000 m', '2', 'Automática', '—', 98, 'moderna', 'raio de 4 m'],
    ['Mina antipessoal', 'uncommon:Demolições', '4d10', 'none', false, 'No local', 'No local', 'Uso único', '—', 99, 'ambas', 'raio de 5 m'],
    ['Mina Claymore', 'uncommon:Demolições', '6d6', 'none', false, 'No local', 'No local', 'Uso único', '—', 99, 'moderna', 'cone de 20 m'],
    ['Lança-chamas', 'firearms:Lança-Chamas', '2d6', 'none', false, '25 m', '1', 10, '—', 93, 'ambas', 'queimar'],
    ['Lança-foguetes LAW', 'firearms:Armas Pesadas', '8d10', 'none', false, '150 m', '1', 1, '—', 98, 'moderna', 'raio de 1 m'],
  ],
}

const paraSlug = (nome: string) =>
  nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export const ARMAS: ArmaDoCatalogo[] = (Object.keys(LINHAS) as GrupoDeArmas[]).flatMap((grupo) =>
  LINHAS[grupo].map(
    ([nome, pericia, dano, dx, empala, alcance, usos, municao, custo, defeito, epoca, nota]) => ({
      slug: paraSlug(nome),
      nome,
      grupo,
      pericia,
      dano,
      dx,
      empala,
      alcance,
      usos,
      municao:
        typeof municao === 'number' ? municao : municao ? Number.parseInt(municao) || null : null,
      ...(typeof municao === 'string' ? { municaoTexto: municao } : {}),
      custo,
      defeito,
      epoca,
      ...(nota ? { nota } : {}),
    }),
  ),
)

export const armaDoCatalogo = (slug: string) => ARMAS.find((a) => a.slug === slug)

/** Briga desarmada: sempre na lista do card (1D3 + Dano Extra). */
export const DESARMADO: Omit<Arma, 'id'> = {
  catalog: 'desarmado',
  name: 'Desarmado',
  skill: 'fightingBrawl',
  skillBase: null,
  damage: '1d3',
  db: 'full',
  impale: false,
  range: T,
  attacks: '1',
  capacity: null,
  loaded: null,
  malfunction: null,
  jammed: false,
  notes: '',
  chance: null,
}

/** A arma do catálogo como vai para a ficha. */
export function armaParaAFicha(a: ArmaDoCatalogo): Omit<Arma, 'id'> {
  const notas = [a.nota, a.municaoTexto ? `munição: ${a.municaoTexto}` : ''].filter(Boolean)
  return {
    catalog: a.slug,
    name: a.nome,
    skill: a.pericia,
    skillBase: null,
    damage: a.dano,
    db: a.dx,
    impale: a.empala,
    range: a.alcance,
    attacks: a.usos,
    capacity: a.municao,
    loaded: null,
    malfunction: a.defeito,
    jammed: false,
    notes: notas.join('; '),
    chance: null,
  }
}
