import type { Epoca, OpcoesDeRegras } from '@/lib/api/campanhas'
import {
  comFormaDeGerar,
  formaDeGerar,
  FORMAS_DE_GERAR,
  REGRA,
  type FormaDeGerar,
} from '@/features/fichas/sistemas/coc/regrasDaMesa'
import { REGRAS_DO_FU } from '@/features/fichas/sistemas/fu/regrasDaMesa'
import {
  comModoDeTecnosferas,
  DICA_DO_MODO,
  modoDaMesa,
  MODOS_DE_TECNOSFERAS,
  ROTULO_DO_MODO,
  type ModoDeTecnosferas,
} from '@/features/fichas/sistemas/fu/techno/tecnosferas'
import { semAcento } from '../regras'
import { REGRA_SEM_CHAT } from './chat'
import { REGRA_HOMEBREW, sistemaTemHomebrew } from './homebrew'
import { REGRA_ITENS_DO_GRUPO } from './itensDoGrupo'
import { REGRA_MAPAS_MENTAIS } from './mapasMentais'

/** Os interruptores que são campos próprios da API; os outros são chaves em `optionalRules`. */
const CAMPOS = ['allowRolledAbilities', 'allowRolledHp', 'allowHiddenRolls'] as const
type Campo = (typeof CAMPOS)[number]

interface Base {
  chave: string
  rotulo: string
  /** Uma frase, sempre à vista. */
  resumo: string
  /** O texto completo, no "i". */
  dica: string
}

export interface RegraDeChave extends Base {
  tipo: 'chave'
  /** Vem ligada: a chave presente em `optionalRules` é a mesa que desligou. */
  aoContrario?: boolean
}

export interface RegraDePilulas extends Base {
  tipo: 'pilulas'
  opcoes: { id: string; rotulo: string; dica?: string }[]
  valor: (opcoes: OpcoesDeRegras) => string
  mudar: (opcoes: OpcoesDeRegras, id: string) => Partial<OpcoesDeRegras>
  /** O valor que conta como desligada; sem ele, a regra não entra na conta das ligadas. */
  desligada?: string
}

export type RegraDaMesa = RegraDeChave | RegraDePilulas

export interface GrupoDeRegras {
  titulo: string
  regras: RegraDaMesa[]
}

const ehCampo = (chave: string): chave is Campo => (CAMPOS as readonly string[]).includes(chave)

export const contaComoRegra = (r: RegraDaMesa) => r.tipo === 'chave' || r.desligada !== undefined

export function regraLigada(r: RegraDaMesa, opcoes: OpcoesDeRegras): boolean {
  if (r.tipo === 'pilulas') return r.desligada !== undefined && r.valor(opcoes) !== r.desligada
  return ehCampo(r.chave)
    ? opcoes[r.chave]
    : opcoes.optionalRules.includes(r.chave) !== !!r.aoContrario
}

/** O que muda na campanha ao apertar o interruptor. */
export function alternarRegra(chave: string, opcoes: OpcoesDeRegras): Partial<OpcoesDeRegras> {
  if (ehCampo(chave)) return { [chave]: !opcoes[chave] }
  return {
    optionalRules: opcoes.optionalRules.includes(chave)
      ? opcoes.optionalRules.filter((x) => x !== chave)
      : [...opcoes.optionalRules, chave],
  }
}

const ROLAGENS: GrupoDeRegras = {
  titulo: 'Rolagens',
  regras: [
    {
      tipo: 'chave',
      chave: 'allowHiddenRolls',
      rotulo: 'Permitir rolagens escondidas dos jogadores',
      resumo: 'O jogador pode esconder um resultado da mesa. Você sempre vê.',
      dica: 'O jogador pode esconder o resultado de uma rolagem da mesa e revelar depois. Você sempre vê. Desligado, as rolagens dos jogadores são sempre públicas.',
    },
  ],
}

const EPOCAS: { id: Epoca; rotulo: string }[] = [
  { id: '1920s', rotulo: 'Anos 1920' },
  { id: 'modern', rotulo: 'Era moderna' },
]

const doLivro = (livro: (typeof REGRAS_DO_FU)[number]['livro']): RegraDaMesa[] =>
  REGRAS_DO_FU.filter((r) => r.livro === livro).map((r) => ({ ...r, tipo: 'chave' }))

/** As regras de cada sistema, na ordem da tela. */
const GRUPOS: Record<string, GrupoDeRegras[]> = {
  dnd2024: [
    {
      titulo: 'Criação e níveis',
      regras: [
        {
          tipo: 'chave',
          chave: 'allowRolledAbilities',
          rotulo: 'Permitir rolar os atributos (4d6)',
          resumo: 'Na criação, o jogador pode rolar em vez de usar valores fixos ou pontos.',
          dica: 'O jogador pode rolar 4 dados de 6 lados e descartar o menor, seis vezes, na criação do personagem. Desligado, só o arranjo padrão e a compra de pontos.',
        },
        {
          tipo: 'chave',
          chave: 'allowRolledHp',
          rotulo: 'Permitir rolar o PV ao subir de nível',
          resumo: 'O jogador pode rolar o dado de vida em vez de usar o valor fixo.',
          dica: 'O jogador pode rolar o dado de vida do nível em vez de usar o valor fixo. Desligado, o PV só pode ser o valor fixo.',
        },
      ],
    },
    ROLAGENS,
  ],
  coc: [
    {
      titulo: 'Criação',
      regras: [
        {
          tipo: 'pilulas',
          chave: 'era',
          rotulo: 'Época do jogo',
          resumo: 'Muda as perícias e o dinheiro das fichas.',
          dica: 'Muda as perícias e o dinheiro das fichas. Nos anos 1920 não existem Usar Computadores nem Eletrônica; na era moderna, sim. O que já está nas fichas não se perde.',
          opcoes: EPOCAS,
          valor: (o) => o.era ?? '1920s',
          mudar: (_, id) => ({ era: id as Epoca }),
        },
        {
          tipo: 'pilulas',
          chave: 'caracteristicas',
          rotulo: 'Características na criação',
          resumo: 'Como o jogador gera as oito características no assistente.',
          dica: `Livro, p. 47–48. ${FORMAS_DE_GERAR.map((f) => `${f.rotulo}: ${f.dica}`).join(' ')}`,
          opcoes: [...FORMAS_DE_GERAR],
          valor: formaDeGerar,
          mudar: (o, id) => ({
            optionalRules: comFormaDeGerar(o.optionalRules, id as FormaDeGerar),
          }),
        },
        {
          tipo: 'chave',
          chave: REGRA.limiteDePericia,
          rotulo: 'Limite de 75 nas perícias da criação',
          resumo: 'Nenhuma perícia passa de 75 na criação do investigador.',
          dica: 'Na criação, nenhuma perícia passa de 75 (em vez de 99). Livro, p. 48.',
        },
      ],
    },
    {
      titulo: 'Sorte',
      regras: [
        {
          tipo: 'chave',
          chave: REGRA.gastarSorte,
          rotulo: 'Gastar Sorte nos testes',
          resumo: 'Depois de um fracasso, baixar o resultado com pontos de Sorte.',
          dica: 'Depois de um fracasso, o jogador baixa o resultado com pontos de Sorte, 1 para 1 (não em Sanidade, Sorte, dano nem teste forçado). Livro, p. 99.',
        },
        {
          tipo: 'chave',
          chave: REGRA.recuperarSorte,
          rotulo: 'Recuperar Sorte na fase de desenvolvimento',
          resumo: 'A Sorte também faz a verificação de melhoria e pode subir.',
          dica: 'Na fase de desenvolvimento, a Sorte também faz a verificação de melhoria: 1D100 acima dela soma 1D10 (até 99). Livro, p. 99.',
        },
        {
          tipo: 'chave',
          chave: REGRA.sorteConsciente,
          rotulo: 'Gastar Sorte para continuar consciente',
          resumo: 'Ficar de pé depois de uma lesão grave. Precisa do gastar Sorte.',
          dica: 'Depois de uma lesão grave com o teste de CON falhado, o investigador fica de pé gastando Sorte: 1 ponto na primeira rodada, 2 na segunda, 4, 8... Precisa do gastar Sorte ligado. Livro, p. 125.',
        },
      ],
    },
    {
      titulo: 'Sanidade e combate',
      regras: [
        {
          tipo: 'chave',
          chave: REGRA.calejado,
          rotulo: 'Calejado pelo Mythos',
          resumo: 'Com o Mythos acima da Sanidade, toda perda cai pela metade.',
          dica: 'Quando o Mythos de Cthulhu passa da Sanidade atual, toda perda de Sanidade cai pela metade, para sempre. Livro, p. 169.',
        },
        {
          tipo: 'chave',
          chave: REGRA.lutaSemVencedor,
          rotulo: 'Os dois falham no Lutar: os dois se acertam',
          resumo: 'No combate pedido, os dois causam dano em vez de ninguém.',
          dica: 'No combate pedido, quando quem ataca e quem contra-ataca falham, os dois causam dano (em vez de ninguém). Não vale na esquiva nem em armas de fogo. Livro, p. 125–126.',
        },
      ],
    },
    ROLAGENS,
  ],
  fu: [
    { titulo: 'Livro básico', regras: doLivro('basico') },
    { titulo: 'Atlas High Fantasy', regras: doLivro('high') },
    { titulo: 'Atlas Natural Fantasy', regras: doLivro('natural') },
    {
      titulo: 'Atlas Techno Fantasy',
      regras: [
        {
          tipo: 'pilulas',
          chave: 'tecnosferas',
          rotulo: 'Tecnosferas',
          resumo: 'Como a mesa usa as mnemosferas e as hoplosferas.',
          dica: MODOS_DE_TECNOSFERAS.map((m) => `${ROTULO_DO_MODO[m]}: ${DICA_DO_MODO[m]}`).join(
            ' ',
          ),
          opcoes: MODOS_DE_TECNOSFERAS.map((m) => ({
            id: m,
            rotulo: ROTULO_DO_MODO[m],
            dica: DICA_DO_MODO[m],
          })),
          valor: (o) => modoDaMesa(o.optionalRules),
          mudar: (o, id) => ({
            optionalRules: comModoDeTecnosferas(o.optionalRules, id as ModoDeTecnosferas),
          }),
          desligada: 'off',
        },
      ],
    },
    ROLAGENS,
  ],
}

export const gruposDeRegras = (sistema: string): GrupoDeRegras[] => GRUPOS[sistema] ?? [ROLAGENS]

/** Quantas regras do sistema a mesa ligou. */
export const totalDeLigadas = (sistema: string, opcoes: OpcoesDeRegras) =>
  gruposDeRegras(sistema)
    .flatMap((g) => g.regras)
    .filter((r) => regraLigada(r, opcoes)).length

/** Acha pelo nome, pela explicação ou pelo livro (o título do grupo), sem ligar para acento. */
export function regraBateComABusca(busca: string, titulo: string, regra: Omit<Base, 'chave'>) {
  const termo = semAcento(busca.trim())
  return semAcento(`${titulo} ${regra.rotulo} ${regra.resumo} ${regra.dica}`).includes(termo)
}

/** As seções opcionais da página da campanha (o Mapa tem o próprio cartão, com a imagem). */
const CHAT: RegraDeChave = {
  tipo: 'chave',
  aoContrario: true,
  chave: REGRA_SEM_CHAT,
  rotulo: 'Chat de texto',
  resumo: 'A conversa da mesa inteira, aqui e na página Mensagens.',
  dica: 'Só você e os jogadores leem. Quem entra depois vê a conversa desde o começo. Desligar esconde o chat de texto para todos e deixa só o de voz; as mensagens voltam ao ligar de novo.',
}

const MAPAS_MENTAIS: RegraDeChave = {
  tipo: 'chave',
  chave: REGRA_MAPAS_MENTAIS,
  rotulo: 'Mapas mentais',
  resumo: 'A mesa inteira monta os mapas junto, ao vivo.',
  dica: 'Você pode travar um mapa para os jogadores só lerem. Desligar só esconde a seção; nada se perde.',
}

const ITENS_DO_GRUPO: RegraDeChave = {
  tipo: 'chave',
  chave: REGRA_ITENS_DO_GRUPO,
  rotulo: 'Itens do grupo',
  resumo: 'Estoque de materiais, pedidos de fabricação e baú de tecnosferas.',
  dica: 'Cada parte aparece com a regra dela ligada em Regras da mesa. Desligar só esconde a seção; nada se perde.',
}

const RESUMO_DO_HOMEBREW: Record<string, string> = {
  coc: 'Armas, magias, perícias, itens e ocupações criados por você.',
  dnd2024: 'Armas, magias, itens, talentos, espécies e antecedentes criados por você.',
  fu: 'Equipamento, feitiços, poderes heroicos e classes criados por você.',
}

const homebrewDe = (sistema: string): RegraDeChave => ({
  tipo: 'chave',
  chave: REGRA_HOMEBREW,
  rotulo: 'Homebrew',
  resumo: RESUMO_DO_HOMEBREW[sistema],
  dica: 'Cada criação nasce escondida: libere quando quiser, e ela aparece nas fichas e na criação de personagem dos jogadores. Desligar esconde a seção e as opções nas fichas; nada se perde.',
})

export const secoesOpcionais = (sistema: string): RegraDeChave[] => [
  CHAT,
  MAPAS_MENTAIS,
  ...(sistema === 'fu' ? [ITENS_DO_GRUPO] : []),
  ...(sistemaTemHomebrew(sistema) ? [homebrewDe(sistema)] : []),
]
