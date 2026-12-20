import type { DadosFu } from '../dados'

/**
 * As 15 Atividades de Acampamento (Camp Activities) do Atlas Natural Fantasy (p. 130–133), regra
 * opcional (`fu.campActivities`). Nomes em inglês incertos (glossário); resumos nossos.
 * Cada PJ conhece duas (três com a Peculiaridade Big Bro) e faz uma por descanso (duas com o Big Bro).
 */

export type AlvoDaAtividade = 'self' | 'ally' | 'selfOrAlly' | 'gourmet'
/** Atividades que pedem um d6 (o resultado vai em `mode`/`value` do benefício ativo). */
export type RolagemDaAtividade = 'harvest' | 'exploration'

export interface AtividadeDeAcampamento {
  id: string
  nome: string
  alvo: AlvoDaAtividade
  /** O benefício que fica ativo na ficha de quem recebe (`false` = efeito na hora, só registra). */
  fica: boolean
  rolagem?: RolagemDaAtividade
  resumo: string
}

export const ATIVIDADES: AtividadeDeAcampamento[] = [
  {
    id: 'combat-lessons',
    nome: 'Combat Lessons',
    alvo: 'ally',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, após um Accuracy Check ou um Magic Check de feitiço ofensivo, o alvo soma +4 ao resultado.',
  },
  {
    id: 'magic-lessons',
    nome: 'Magic Lessons',
    alvo: 'ally',
    fica: true,
    resumo:
      'Escolha um feitiço que você conhece. Uma vez antes do próximo descanso, o alvo pode fazer a ação Spell para lançá-lo (paga o MP e faz os Magic Checks).',
  },
  {
    id: 'cartography',
    nome: 'Cartography',
    alvo: 'self',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, após o grupo fazer uma rolagem de viagem, você pode rolar de novo e ficar com o novo resultado.',
  },
  {
    id: 'harvest',
    nome: 'Harvest',
    alvo: 'gourmet',
    fica: false,
    rolagem: 'harvest',
    resumo:
      'Um personagem Gourmet recebe ingredientes. 1d6: 1) o grupo inteiro enfrenta um conflito fácil no fim do descanso; 2) 2 ingredientes aleatórios; 3–5) 3 ingredientes aleatórios; 6) 3 ingredientes à escolha dele.',
  },
  {
    id: 'all-nighter',
    nome: 'All-Nighter',
    alvo: 'self',
    fica: false,
    resumo: 'Você gera 3 pontos de progresso para um único Project à sua escolha.',
  },
  {
    id: 'daydream',
    nome: 'Daydream',
    alvo: 'self',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, ao perder PV por qualquer motivo, você pode reduzir essa perda à metade.',
  },
  {
    id: 'exercises',
    nome: 'Exercises',
    alvo: 'self',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, se ia sofrer uma ou mais condições da mesma fonte, você pode não sofrer nenhuma delas.',
  },
  {
    id: 'exploration',
    nome: 'Exploration',
    alvo: 'selfOrAlly',
    fica: false,
    rolagem: 'exploration',
    resumo:
      'Você ou um aliado recupera IP. 1d6: 1) você recupera só metade do PV e PM deste descanso; 2) o alvo recupera 2 IP; 3–5) 3 IP; 6) 3 IP e você acha zenit igual a 50 × seu nível.',
  },
  {
    id: 'camp-forge',
    nome: 'Camp Forge',
    alvo: 'self',
    fica: false,
    resumo:
      'Escolha um: conserta um item danificado do grupo; cria uma arma, armadura ou escudo básicos sem pagar zenit; ou destrói um equipamento do grupo e recebe um material de valor igual ao custo dele.',
  },
  {
    id: 'massage',
    nome: 'Massage',
    alvo: 'ally',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, se o alvo precisar gastar MP, o custo cai à metade (não vale para Ritual).',
  },
  {
    id: 'motivational-message',
    nome: 'Motivational Message',
    alvo: 'ally',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, se o alvo ia recuperar MP, ele pode dobrar o MP recuperado.',
  },
  {
    id: 'planning',
    nome: 'Planning',
    alvo: 'ally',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, após atuar como líder de um Group Check ou fazer um Check para examinar algo ou alguém, o alvo soma +4 ao resultado.',
  },
  {
    id: 'double-portion',
    nome: 'Double Portion',
    alvo: 'ally',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, se o alvo ia recuperar PV, ele pode dobrar o PV recuperado.',
  },
  {
    id: 'deep-sleep',
    nome: 'Deep Sleep',
    alvo: 'self',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, você pode fazer uma ação adicional no seu turno em conflito: Equipment, Hinder ou Inventory.',
  },
  {
    id: 'martial-training',
    nome: 'Martial Training',
    alvo: 'self',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso (longo), ao atacar você pode dar à arma a propriedade Multi (2) ou aumentar o Multi dela em 1.',
  },
]

const POR_ID = new Map(ATIVIDADES.map((a) => [a.id, a]))
export const atividadeDoCatalogo = (id: string) => POR_ID.get(id)

/** Quantas atividades o PJ conhece: 2 (3 com a Peculiaridade Big Bro). */
export const limiteDeAtividades = (d: DadosFu) => (d.quirk?.catalog === 'big-bro' ? 3 : 2)

/** Quantas atividades faz por descanso: 1 (2 com o Big Bro). */
export const atividadesPorDescanso = (d: DadosFu) => (d.quirk?.catalog === 'big-bro' ? 2 : 1)

/** O card Acampamento aparece com a regra da mesa ligada ou com a Peculiaridade Big Bro. */
export const usaAcampamento = (regraLigada: boolean, d: DadosFu) =>
  regraLigada || d.quirk?.catalog === 'big-bro'

/** A atividade pode ser feita agora (ainda tem vez neste descanso). */
export const aindaPodeFazer = (d: DadosFu) => d.camp.done < atividadesPorDescanso(d)

/** Os ids que a API aceita no benefício vindo de um aliado (só as que ficam ativas). */
export const ATIVIDADES_QUE_FICAM = ATIVIDADES.filter((a) => a.fica).map((a) => a.id)
