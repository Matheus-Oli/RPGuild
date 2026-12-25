import type { Caracteristica, GrupoDePericia, Pericia } from './dados'
import type { SugestaoDePericia } from './textos'

/**
 * O catálogo de ocupações do Call of Cthulhu (7ª edição): os exemplos do capítulo 3 do livro básico
 * (p. 40–41), só com o que é regra (perícias da ocupação, faixa de Crédito e fórmula de pontos). A
 * frase de cada uma é nossa, não do livro. Jornalista e Piloto seguem o original em inglês: na
 * tradução, as perícias delas repetem as de Investigador de polícia e Parapsicólogo.
 */

/**
 * Uma perícia que a ocupação aceita: a chave de uma da ficha padrão ou `grupo:Especialização`.
 * `grupo:` (sem nome) é "qualquer especialização do grupo", escolhida pelo jogador.
 */
export type OpcaoDePericia = Pericia | `${GrupoDePericia}:${string}`

/** Uma vaga de perícia da ocupação: uma lista para escolher uma, ou qualquer perícia. */
export interface Vaga {
  opcoes: OpcaoDePericia[] | 'qualquer'
}

/** Pontos de perícia da ocupação: os multiplicadores fixos e, se houver, o maior entre alguns × 2. */
export interface FormulaDePontos {
  fixas: Partial<Record<Caracteristica, number>>
  umaEntre?: Caracteristica[]
}

export interface Ocupacao {
  id: string
  nome: string
  /** Uma frase nossa sobre a ocupação. */
  frase: string
  /** Marcada como ocupação importante nas histórias de Lovecraft. */
  lovecraftiana: boolean
  /** `modern`: só existe na era moderna. */
  epoca: 'any' | 'modern'
  credito: { min: number; max: number }
  pontos: FormulaDePontos
  vagas: Vaga[]
  /** As perícias da campanha que ela usa, com a base (ocupação criada pelo mestre). */
  pericias?: SugestaoDePericia[]
}

const INTERPESSOAL: OpcaoDePericia[] = ['charm', 'fastTalk', 'intimidate', 'persuade']
const ARMAS_DE_FOGO: OpcaoDePericia[] = ['firearmsHandgun', 'firearmsRifle', 'firearms:']
const LUTAR: OpcaoDePericia[] = ['fightingBrawl', 'fighting:']

const fixa = (o: OpcaoDePericia): Vaga => ({ opcoes: [o] })
const uma = (...o: OpcaoDePericia[]): Vaga => ({ opcoes: o })
const interpessoal = (): Vaga => ({ opcoes: INTERPESSOAL })
const vezes = (n: number, vaga: () => Vaga) => Array.from({ length: n }, vaga)
const qualquer = (n = 1) => vezes(n, () => ({ opcoes: 'qualquer' }))

const EDU4: FormulaDePontos = { fixas: { edu: 4 } }
const edu2E = (...umaEntre: Caracteristica[]): FormulaDePontos => ({ fixas: { edu: 2 }, umaEntre })

export const OCUPACOES: Ocupacao[] = [
  {
    id: 'advogado',
    nome: 'Advogado',
    frase: 'Defende ou acusa nos tribunais e conhece as brechas da lei.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 30, max: 80 },
    pontos: EDU4,
    vagas: [
      fixa('accounting'),
      fixa('law'),
      ...vezes(2, interpessoal),
      fixa('psychology'),
      fixa('libraryUse'),
      ...qualquer(2),
    ],
  },
  {
    id: 'andarilho',
    nome: 'Andarilho',
    frase: 'Vive na estrada, de carona em carona, sem endereço fixo.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 0, max: 5 },
    pontos: edu2E('app', 'dex', 'str'),
    vagas: [
      fixa('climb'),
      fixa('listen'),
      fixa('stealth'),
      interpessoal(),
      fixa('navigate'),
      fixa('jump'),
      ...qualquer(2),
    ],
  },
  {
    id: 'antiquario',
    nome: 'Antiquário',
    frase: 'Coleciona e negocia objetos antigos, e sabe dizer de onde vieram.',
    lovecraftiana: true,
    epoca: 'any',
    credito: { min: 30, max: 70 },
    pontos: EDU4,
    vagas: [
      fixa('artCraft:'),
      fixa('appraise'),
      fixa('spotHidden'),
      fixa('history'),
      interpessoal(),
      fixa('language:'),
      fixa('libraryUse'),
      ...qualquer(1),
    ],
  },
  {
    id: 'artista',
    nome: 'Artista',
    frase: 'Pinta, esculpe ou cria, e vê o mundo com outros olhos.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 9, max: 50 },
    pontos: edu2E('pow', 'dex'),
    vagas: [
      fixa('artCraft:'),
      fixa('spotHidden'),
      uma('history', 'naturalWorld'),
      interpessoal(),
      fixa('language:'),
      fixa('psychology'),
      ...qualquer(2),
    ],
  },
  {
    id: 'atleta',
    nome: 'Atleta',
    frase: 'Vive do próprio corpo, em competições ou espetáculos.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 9, max: 70 },
    pontos: edu2E('dex', 'str'),
    vagas: [
      fixa('throw'),
      fixa('ride'),
      fixa('climb'),
      interpessoal(),
      fixa('fightingBrawl'),
      fixa('swim'),
      fixa('jump'),
      ...qualquer(1),
    ],
  },
  {
    id: 'autor',
    nome: 'Autor',
    frase: 'Escreve livros, contos ou artigos e pesquisa para isso.',
    lovecraftiana: true,
    epoca: 'any',
    credito: { min: 9, max: 30 },
    pontos: EDU4,
    vagas: [
      fixa('artCraft:Literatura'),
      fixa('history'),
      fixa('languageOwn'),
      uma('naturalWorld', 'occult'),
      fixa('language:'),
      fixa('psychology'),
      fixa('libraryUse'),
      ...qualquer(1),
    ],
  },
  {
    id: 'bibliotecario',
    nome: 'Bibliotecário',
    frase: 'Cuida de acervos e sabe achar qualquer coisa entre as estantes.',
    lovecraftiana: true,
    epoca: 'any',
    credito: { min: 9, max: 35 },
    pontos: EDU4,
    vagas: [
      fixa('accounting'),
      fixa('languageOwn'),
      fixa('language:'),
      fixa('libraryUse'),
      ...qualquer(4),
    ],
  },
  {
    id: 'clero',
    nome: 'Clero, membro do',
    frase: 'Padre, pastor, rabino ou monge, guia de uma comunidade de fé.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 9, max: 60 },
    pontos: EDU4,
    vagas: [
      fixa('accounting'),
      fixa('listen'),
      fixa('history'),
      interpessoal(),
      fixa('language:'),
      fixa('psychology'),
      fixa('libraryUse'),
      ...qualquer(1),
    ],
  },
  {
    id: 'criminoso',
    nome: 'Criminoso',
    frase: 'Do batedor de carteira ao chefe de quadrilha, vive fora da lei.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 5, max: 65 },
    pontos: edu2E('dex', 'str'),
    vagas: [
      fixa('spotHidden'),
      fixa('stealth'),
      interpessoal(),
      fixa('psychology'),
      ...vezes(4, () =>
        uma(
          ...ARMAS_DE_FOGO,
          'appraise',
          'locksmith',
          'mechanicalRepair',
          'disguise',
          ...LUTAR,
          'sleightOfHand',
        ),
      ),
    ],
  },
  {
    id: 'detetive',
    nome: 'Detetive particular',
    frase: 'Segue pistas e pessoas por quem paga pelo serviço.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 9, max: 30 },
    pontos: edu2E('dex', 'str'),
    vagas: [
      fixa('artCraft:Fotografia'),
      fixa('law'),
      fixa('disguise'),
      fixa('spotHidden'),
      interpessoal(),
      fixa('psychology'),
      fixa('libraryUse'),
      ...qualquer(1),
    ],
  },
  {
    id: 'diletante',
    nome: 'Diletante',
    frase: 'Rico o bastante para não precisar trabalhar, vive de interesses e viagens.',
    lovecraftiana: true,
    epoca: 'any',
    credito: { min: 50, max: 99 },
    pontos: { fixas: { edu: 2, app: 2 } },
    vagas: [
      uma(...ARMAS_DE_FOGO),
      fixa('artCraft:'),
      fixa('ride'),
      interpessoal(),
      fixa('language:'),
      ...qualquer(3),
    ],
  },
  {
    id: 'engenheiro',
    nome: 'Engenheiro',
    frase: 'Projeta máquinas, pontes e prédios, e entende como tudo funciona.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 30, max: 60 },
    pontos: EDU4,
    vagas: [
      fixa('artCraft:Desenho Técnico'),
      fixa('electricalRepair'),
      fixa('science:Engenharia'),
      fixa('science:Física'),
      fixa('mechanicalRepair'),
      fixa('operateHeavyMachinery'),
      fixa('libraryUse'),
      ...qualquer(1),
    ],
  },
  {
    id: 'fanatico',
    nome: 'Fanático',
    frase: 'Entregue a uma causa, política ou religiosa, sem medir as consequências.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 0, max: 30 },
    pontos: edu2E('app', 'pow'),
    vagas: [
      fixa('stealth'),
      fixa('history'),
      ...vezes(2, interpessoal),
      fixa('psychology'),
      ...qualquer(3),
    ],
  },
  {
    id: 'fazendeiro',
    nome: 'Fazendeiro',
    frase: 'Tira o sustento da terra e dos animais, longe da cidade.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 9, max: 30 },
    pontos: edu2E('dex', 'str'),
    vagas: [
      fixa('artCraft:Trabalhos de Fazenda'),
      fixa('mechanicalRepair'),
      fixa('driveAuto'),
      interpessoal(),
      fixa('naturalWorld'),
      fixa('operateHeavyMachinery'),
      fixa('track'),
      ...qualquer(1),
    ],
  },
  {
    id: 'hacker',
    nome: 'Hacker',
    frase: 'Entra em sistemas que deveriam estar fechados.',
    lovecraftiana: false,
    epoca: 'modern',
    credito: { min: 10, max: 70 },
    pontos: EDU4,
    vagas: [
      fixa('electricalRepair'),
      fixa('electronics'),
      fixa('spotHidden'),
      interpessoal(),
      fixa('computerUse'),
      fixa('libraryUse'),
      ...qualquer(2),
    ],
  },
  {
    id: 'investigador-de-policia',
    nome: 'Investigador de polícia',
    frase: 'Detetive à paisana que resolve crimes para a polícia.',
    lovecraftiana: true,
    epoca: 'any',
    credito: { min: 20, max: 50 },
    pontos: edu2E('dex', 'str'),
    vagas: [
      uma('artCraft:Atuação', 'disguise'),
      uma(...ARMAS_DE_FOGO),
      fixa('law'),
      fixa('listen'),
      interpessoal(),
      fixa('psychology'),
      fixa('spotHidden'),
      ...qualquer(1),
    ],
  },
  {
    id: 'jornalista',
    nome: 'Jornalista',
    frase: 'Corre atrás da notícia e não larga uma boa história.',
    lovecraftiana: true,
    epoca: 'any',
    credito: { min: 9, max: 30 },
    pontos: EDU4,
    vagas: [
      fixa('artCraft:Fotografia'),
      fixa('history'),
      fixa('libraryUse'),
      fixa('languageOwn'),
      interpessoal(),
      fixa('psychology'),
      ...qualquer(2),
    ],
  },
  {
    id: 'medico',
    nome: 'Médico',
    frase: 'Trata doentes e feridos, em consultório ou hospital.',
    lovecraftiana: true,
    epoca: 'any',
    credito: { min: 30, max: 80 },
    pontos: EDU4,
    vagas: [
      fixa('science:Biologia'),
      fixa('science:Farmácia'),
      fixa('medicine'),
      fixa('language:Latim'),
      fixa('firstAid'),
      fixa('psychology'),
      ...qualquer(2),
    ],
  },
  {
    id: 'membro-de-tribo',
    nome: 'Membro de tribo',
    frase: 'Cresceu numa comunidade tradicional, ligada à terra e aos antigos.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 0, max: 15 },
    pontos: edu2E('dex', 'str'),
    vagas: [
      uma('throw', ...LUTAR),
      fixa('spotHidden'),
      fixa('climb'),
      fixa('listen'),
      fixa('naturalWorld'),
      fixa('swim'),
      fixa('occult'),
      fixa('survival:'),
    ],
  },
  {
    id: 'missionario',
    nome: 'Missionário',
    frase: 'Leva a fé e a ajuda a lugares distantes.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 0, max: 30 },
    pontos: EDU4,
    vagas: [
      fixa('artCraft:'),
      fixa('mechanicalRepair'),
      interpessoal(),
      fixa('medicine'),
      fixa('naturalWorld'),
      fixa('firstAid'),
      ...qualquer(2),
    ],
  },
  {
    id: 'musico',
    nome: 'Músico',
    frase: 'Toca em bares, orquestras ou onde houver público.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 9, max: 30 },
    pontos: edu2E('dex', 'pow'),
    vagas: [
      fixa('artCraft:Instrumento'),
      fixa('listen'),
      interpessoal(),
      fixa('psychology'),
      ...qualquer(4),
    ],
  },
  {
    id: 'oficial-de-policia',
    nome: 'Oficial de polícia',
    frase: 'Policial fardado que patrulha as ruas.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 9, max: 30 },
    pontos: edu2E('dex', 'str'),
    vagas: [
      uma(...ARMAS_DE_FOGO),
      fixa('law'),
      fixa('spotHidden'),
      interpessoal(),
      fixa('fightingBrawl'),
      fixa('firstAid'),
      fixa('psychology'),
      uma('driveAuto', 'ride'),
    ],
  },
  {
    id: 'oficial-militar',
    nome: 'Oficial militar',
    frase: 'Comanda tropas e foi treinado para a guerra.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 20, max: 70 },
    pontos: edu2E('dex', 'str'),
    vagas: [
      uma(...ARMAS_DE_FOGO),
      fixa('accounting'),
      fixa('navigate'),
      ...vezes(2, interpessoal),
      fixa('psychology'),
      fixa('survival:'),
      ...qualquer(1),
    ],
  },
  {
    id: 'parapsicologo',
    nome: 'Parapsicólogo',
    frase: 'Estuda fenômenos que a ciência comum não explica.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 9, max: 30 },
    pontos: EDU4,
    vagas: [
      fixa('anthropology'),
      fixa('artCraft:Fotografia'),
      fixa('history'),
      fixa('libraryUse'),
      fixa('occult'),
      fixa('language:'),
      fixa('psychology'),
      ...qualquer(1),
    ],
  },
  {
    id: 'piloto',
    nome: 'Piloto',
    frase: 'Voa aviões, de correio, de passageiros ou de acrobacia.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 20, max: 70 },
    pontos: { fixas: { edu: 2, dex: 2 } },
    vagas: [
      fixa('electricalRepair'),
      fixa('mechanicalRepair'),
      fixa('navigate'),
      fixa('operateHeavyMachinery'),
      fixa('pilot:Aeronave'),
      fixa('science:Astronomia'),
      ...qualquer(2),
    ],
  },
  {
    id: 'professor',
    nome: 'Professor',
    frase: 'Ensina e pesquisa numa universidade.',
    lovecraftiana: true,
    epoca: 'any',
    credito: { min: 20, max: 70 },
    pontos: EDU4,
    vagas: [
      fixa('languageOwn'),
      fixa('language:'),
      fixa('psychology'),
      fixa('libraryUse'),
      ...qualquer(4),
    ],
  },
  {
    id: 'entretenimento',
    nome: 'Profissional de entretenimento',
    frase: 'Ator, cantor ou artista de palco que vive de plateia.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 9, max: 70 },
    pontos: { fixas: { edu: 2, app: 2 } },
    vagas: [
      fixa('artCraft:Atuação'),
      fixa('disguise'),
      fixa('listen'),
      ...vezes(2, interpessoal),
      fixa('psychology'),
      ...qualquer(2),
    ],
  },
  {
    id: 'soldado',
    nome: 'Soldado',
    frase: 'Serviu ou serve nas forças armadas, na linha de frente.',
    lovecraftiana: false,
    epoca: 'any',
    credito: { min: 9, max: 30 },
    pontos: edu2E('dex', 'str'),
    vagas: [
      uma(...ARMAS_DE_FOGO),
      uma('climb', 'swim'),
      fixa('dodge'),
      fixa('stealth'),
      uma(...LUTAR),
      fixa('survival:'),
      ...vezes(2, () => uma('mechanicalRepair', 'language:', 'firstAid')),
    ],
  },
]

export const ocupacaoPorId = (id: string | null) => OCUPACOES.find((o) => o.id === id) ?? null
