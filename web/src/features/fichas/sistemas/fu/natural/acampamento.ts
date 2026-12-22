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
    nome: 'Aulas de Combate',
    alvo: 'ally',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, após um teste de Precisão ou um teste de Magia de feitiço ofensivo, o alvo soma +4 ao resultado.',
  },
  {
    id: 'magic-lessons',
    nome: 'Aulas de Magia',
    alvo: 'ally',
    fica: true,
    resumo:
      'Escolha um feitiço que você conhece. Uma vez antes do próximo descanso, o alvo pode fazer a ação Feitiço para lançá-lo (paga o PM e faz os testes de Magia).',
  },
  {
    id: 'cartography',
    nome: 'Cartografia',
    alvo: 'self',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, após o grupo fazer uma rolagem de viagem, você pode rolar de novo e ficar com o novo resultado.',
  },
  {
    id: 'harvest',
    nome: 'Colheita',
    alvo: 'gourmet',
    fica: false,
    rolagem: 'harvest',
    resumo:
      'Um personagem Gourmet recebe ingredientes. 1d6: 1) o grupo inteiro enfrenta um conflito fácil no fim do descanso; 2) 2 ingredientes aleatórios; 3–5) 3 ingredientes aleatórios; 6) 3 ingredientes à escolha dele.',
  },
  {
    id: 'all-nighter',
    nome: 'Corujão',
    alvo: 'self',
    fica: false,
    resumo: 'Você gera 3 pontos de progresso para um único projeto à sua escolha.',
  },
  {
    id: 'daydream',
    nome: 'Devaneio',
    alvo: 'self',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, ao perder PV por qualquer motivo, você pode reduzir essa perda à metade.',
  },
  {
    id: 'exercises',
    nome: 'Exercícios',
    alvo: 'self',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, se ia sofrer uma ou mais condições da mesma fonte, você pode não sofrer nenhuma delas.',
  },
  {
    id: 'exploration',
    nome: 'Exploração',
    alvo: 'selfOrAlly',
    fica: false,
    rolagem: 'exploration',
    resumo:
      'Você ou um aliado recupera PI. 1d6: 1) você recupera só metade do PV e PM deste descanso; 2) o alvo recupera 2 PI; 3–5) 3 PI; 6) 3 PI e você acha zênites igual a 50 × seu nível.',
  },
  {
    id: 'camp-forge',
    nome: 'Forja de Acampamento',
    alvo: 'self',
    fica: false,
    resumo:
      'Escolha um: conserta um item danificado do grupo; cria uma arma, armadura ou escudo básicos sem pagar zênites; ou destrói um equipamento do grupo e recebe um material de valor igual ao custo dele.',
  },
  {
    id: 'massage',
    nome: 'Massagem',
    alvo: 'ally',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, se o alvo precisar gastar PM, o custo cai à metade (não vale para ritual).',
  },
  {
    id: 'motivational-message',
    nome: 'Mensagem Motivacional',
    alvo: 'ally',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, se o alvo ia recuperar PM, ele pode dobrar o PM recuperado.',
  },
  {
    id: 'planning',
    nome: 'Planejamento',
    alvo: 'ally',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, após atuar como líder de um teste em grupo ou fazer um teste para examinar algo ou alguém, o alvo soma +4 ao resultado.',
  },
  {
    id: 'double-portion',
    nome: 'Porção Dupla',
    alvo: 'ally',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, se o alvo ia recuperar PV, ele pode dobrar o PV recuperado.',
  },
  {
    id: 'deep-sleep',
    nome: 'Sono Profundo',
    alvo: 'self',
    fica: true,
    resumo:
      'Uma vez antes do próximo descanso, você pode fazer uma ação adicional no seu turno em conflito: Equipamento, Impedimento ou Inventário.',
  },
  {
    id: 'martial-training',
    nome: 'Treinamento Marcial',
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
