import type {
  Dificuldade,
  NivelDeSucesso,
  PedidoDeTeste,
  Rolagem,
  TesteRolado,
} from '@/lib/api/rolagens'

/**
 * Os níveis de sucesso do d100 do Call of Cthulhu. As mesmas contas estão na API
 * (`RPGuild.Application/Rolagens/NivelDeSucesso.cs`), que grava o nível com a rolagem: mudou uma,
 * mude a outra.
 */

/** Do pior para o melhor: a posição compara níveis (oposto e dificuldade). */
export const ORDEM_DOS_NIVEIS: NivelDeSucesso[] = [
  'fumble',
  'failure',
  'regular',
  'hard',
  'extreme',
  'critical',
]

export const NOME_DO_NIVEL: Record<NivelDeSucesso, string> = {
  critical: 'Sucesso crítico',
  extreme: 'Sucesso extremo',
  hard: 'Sucesso difícil',
  regular: 'Sucesso normal',
  failure: 'Fracasso',
  fumble: 'Desastre',
}

/** O nome curto, para chips e cards apertados. */
export const NOME_CURTO_DO_NIVEL: Record<NivelDeSucesso, string> = {
  critical: 'Crítico',
  extreme: 'Extremo',
  hard: 'Difícil',
  regular: 'Normal',
  failure: 'Fracasso',
  fumble: 'Desastre',
}

export const NOME_DA_DIFICULDADE: Record<Dificuldade, string> = {
  regular: 'Normal',
  hard: 'Difícil',
  extreme: 'Extremo',
}

/**
 * 01 é crítico; 100 é desastre, e de 96 a 100 também quando o valor é menor que 50. Fora isso: até
 * um quinto do valor, extremo; até a metade, difícil; até o valor, normal; acima, fracasso.
 */
export function nivelDeSucesso(rolado: number, valor: number): NivelDeSucesso {
  if (rolado === 1) return 'critical'
  if (rolado >= 100 || (valor < 50 && rolado >= 96)) return 'fumble'
  return faixa(rolado, valor)
}

/** O nível depois de gastar Sorte: o resultado baixa 1 para 1 (até 01), sem virar crítico. */
export const nivelComSorte = (rolado: number, valor: number, pontos: number) =>
  faixa(Math.max(rolado - pontos, 1), valor)

function faixa(rolado: number, valor: number): NivelDeSucesso {
  if (rolado <= Math.floor(valor / 5)) return 'extreme'
  if (rolado <= Math.floor(valor / 2)) return 'hard'
  return rolado <= valor ? 'regular' : 'failure'
}

const posicao = (n: NivelDeSucesso) => ORDEM_DOS_NIVEIS.indexOf(n)

/** Passou na dificuldade pedida (sem dificuldade: qualquer sucesso). */
export const passou = (nivel: NivelDeSucesso, dificuldade: Dificuldade = 'regular') =>
  posicao(nivel) >= posicao(dificuldade)

export const sucesso = (nivel: NivelDeSucesso) => passou(nivel, 'regular')

/** O resultado que um valor precisa para chegar à dificuldade (0 quando não dá). */
export function alvoDaDificuldade(valor: number, dificuldade: Dificuldade = 'regular') {
  if (dificuldade === 'extreme') return Math.floor(valor / 5)
  if (dificuldade === 'hard') return Math.floor(valor / 2)
  return valor
}

/**
 * Teste oposto: vence o maior nível de sucesso; no empate, o maior valor da perícia; se empatar
 * também, empate. Dois fracassos (ou desastres) não têm vencedor.
 */
export function vencedorDoOposto(
  a: { level: NivelDeSucesso; target: number },
  b: { level: NivelDeSucesso; target: number },
): 'a' | 'b' | 'empate' | 'ninguem' {
  if (!sucesso(a.level) && !sucesso(b.level)) return 'ninguem'
  if (posicao(a.level) !== posicao(b.level)) return posicao(a.level) > posicao(b.level) ? 'a' : 'b'
  if (a.target !== b.target) return a.target > b.target ? 'a' : 'b'
  return 'empate'
}

/** O teste rolado tem nível (Call of Cthulhu, com o valor visível para quem recebe). */
export const comNivel = (
  t: TesteRolado | null | undefined,
): t is TesteRolado & { level: NivelDeSucesso; target: number } =>
  !!t?.level && typeof t.target === 'number'

/** O nível de uma rolagem, ou null (D&D, rolagem livre ou valores escondidos). */
export const nivelDaRolagem = (r: Rolagem) => (comNivel(r.check) ? r.check.level : null)

/** "Sucesso difícil", com "(Sorte)" e "(forçado)" quando é o caso; vazio sem nível. */
export function textoDoNivel(r: Rolagem) {
  if (!comNivel(r.check)) return ''
  const extras = [
    r.check.pushed ? 'forçado' : '',
    r.check.luckSpent ? `−${r.check.luckSpent} de Sorte` : '',
  ]
    .filter(Boolean)
    .join(', ')
  const combinado = r.check.second
    ? ` · ${r.check.second.label}: ${NOME_CURTO_DO_NIVEL[r.check.second.level]}`
    : ''
  const perda = textoDaPerda(r.check)
  const dificuldade = r.check.difficulty
    ? ` · ${NOME_DA_DIFICULDADE[r.check.difficulty]}: ${passou(r.check.level, r.check.difficulty) ? 'passou' : 'não passou'}`
    : ''
  return `${NOME_DO_NIVEL[r.check.level]}${extras ? ` (${extras})` : ''}${dificuldade}${combinado}${perda ? ` · ${perda}` : ''}`
}

/**
 * A perda de Sanidade rolada com o teste: "perdeu 4 de SAN (1d6)", e o teste de INT quando a perda
 * foi de 5 ou mais ("INT 30: entendeu o que viu"). Vazio sem perda.
 */
export function textoDaPerda(check: Rolagem['check']) {
  const perda = check?.sanityLoss
  if (!perda) return ''
  const como = perda.max
    ? `${perda.applied}, o máximo`
    : /d/.test(perda.applied)
      ? perda.applied
      : ''
  const base = `perdeu ${perda.amount} de SAN${como ? ` (${como})` : ''}`
  const int = perda.intCheck
  if (!int) return base
  return `${base}; INT ${int.rolled}: ${sucesso(int.level) ? 'entendeu o que viu' : 'reprimiu a memória'}`
}

/** A classe de cor do nível (`nv-sucesso`, `nv-fracasso`, `nv-critico`, `nv-desastre`). */
export function classeDoNivel(nivel: NivelDeSucesso | null) {
  if (!nivel) return undefined
  if (nivel === 'critical') return 'nv-critico'
  if (nivel === 'fumble') return 'nv-desastre'
  return sucesso(nivel) ? 'nv-sucesso' : 'nv-fracasso'
}

/** O resultado dos dados de bônus e de penalidade escrito ("1 dado de bônus"); vazio sem eles. */
export function textoDosDadosExtras(r: Rolagem) {
  const termo = r.results.find((t) => t.bonusDice || t.penaltyDice)
  if (!termo) return ''
  const n = termo.bonusDice ?? termo.penaltyDice ?? 0
  const tipo = termo.bonusDice ? 'bônus' : 'penalidade'
  return `${n} dado${n > 1 ? 's' : ''} de ${tipo}`
}

/** O lado do teste oposto em que a pessoa está (`a`: o chamado principal; `b`: o outro lado). */
export const ladoNoOposto = (pedido: PedidoDeTeste, userId: string) =>
  pedido.check.opposed?.userId === userId ? 'b' : 'a'

/**
 * Combate corpo a corpo (livro, p. 104–106), entre quem ataca e quem defende. Esquivando: o
 * atacante só acerta com nível maior (o empate fica com quem esquiva). Contra-atacando: vence o
 * maior nível, e o empate fica com o atacante; se o defensor vencer, é ele quem acerta (sem dano
 * extremo nem empalar). Dois fracassos: ninguém acerta (com a regra opcional da mesa, no
 * contra-ataque os dois se acertam: quem mostra é `resultadoDoOposto`).
 */
export function vencedorDoCombate(
  ataque: NivelDeSucesso,
  defesa: NivelDeSucesso,
  esquivou: boolean,
): 'atacante' | 'defensor' | 'ninguem' {
  if (!sucesso(ataque) && !sucesso(defesa)) return 'ninguem'
  if (esquivou) return posicao(ataque) > posicao(defesa) ? 'atacante' : 'defensor'
  return posicao(defesa) > posicao(ataque) ? 'defensor' : 'atacante'
}

/** O texto do combate pedido: "Rowan acertou (dano extremo)", "Carla esquivou"... */
function resultadoDoCombate(pedido: PedidoDeTeste, lutaSemVencedor: boolean): string | null {
  const b = pedido.check.opposed
  const papel = pedido.check.combat
  if (!b || !papel) return null
  const ladoB = pedido.targets.find((t) => t.userId === b.userId)
  const ladoA = pedido.targets.find((t) => t.userId !== b.userId)
  const [atk, def] = papel === 'attacker' ? [ladoA, ladoB] : [ladoB, ladoA]
  const ca = atk?.roll?.check
  const cd = def?.roll?.check
  if (!atk || !def || !comNivel(ca) || !comNivel(cd)) return null
  const nome = (l: typeof atk) => l.roll?.characterName ?? l.name
  const esquivou = cd.type === 'skill' && cd.key === 'dodge'
  const v = vencedorDoCombate(ca.level, cd.level, esquivou)
  // Regra opcional (p. 125–126): os dois falharam no Lutar, e os dois se acertam.
  if (v === 'ninguem')
    return lutaSemVencedor && !esquivou
      ? 'Os dois falharam e se acertaram: os dois rolam o dano'
      : 'Ninguém acertou'
  if (v === 'atacante') {
    const extremo = posicao(ca.level) >= posicao('extreme')
    return `${nome(atk)} acertou${extremo ? ' (dano extremo)' : ''}: role o dano`
  }
  return esquivou ? `${nome(def)} esquivou` : `${nome(def)} contra-atacou e acertou: role o dano`
}

/**
 * O resultado do teste oposto, quando os dois lados rolaram e os níveis estão visíveis: "Venceu
 * Rowan", "Empate" ou "Ninguém venceu" (no combate, quem acertou); null antes disso (ou sem
 * oposto).
 */
export function resultadoDoOposto(
  pedido: PedidoDeTeste,
  { lutaSemVencedor = false }: { lutaSemVencedor?: boolean } = {},
): string | null {
  if (pedido.check.combat) return resultadoDoCombate(pedido, lutaSemVencedor)
  const b = pedido.check.opposed
  if (!b) return null
  const ladoB = pedido.targets.find((t) => t.userId === b.userId)
  const ladoA = pedido.targets.find((t) => t.userId !== b.userId)
  const ca = ladoA?.roll?.check
  const cb = ladoB?.roll?.check
  if (!ladoA || !ladoB || !comNivel(ca) || !comNivel(cb)) return null
  const v = vencedorDoOposto(ca, cb)
  if (v === 'ninguem') return 'Ninguém venceu'
  if (v === 'empate') return 'Empate'
  const vencedor = v === 'a' ? ladoA : ladoB
  return `Venceu ${vencedor.roll?.characterName ?? vencedor.name}`
}

/** No combate pedido, o papel de quem está no lado (`a` ou `b`); null fora do combate. */
export function papelNoCombate(pedido: PedidoDeTeste, lado: 'a' | 'b') {
  const papel = pedido.check.combat
  if (!papel) return null
  const outro = papel === 'attacker' ? 'defender' : 'attacker'
  return lado === 'a' ? papel : outro
}

/** Os dados de bônus (positivo) e de penalidade (negativo) no seletor da bandeja e do pedido. */
export const EXTRAS_DA_BANDEJA: { id: number; rotulo: string; classe: string; titulo: string }[] = [
  { id: -2, rotulo: '−2', classe: 'm-d', titulo: '2 dados de penalidade' },
  { id: -1, rotulo: '−1', classe: 'm-d', titulo: '1 dado de penalidade' },
  { id: 0, rotulo: 'NORMAL', classe: 'm-n', titulo: 'Sem dados extras' },
  { id: 1, rotulo: '+1', classe: 'm-v', titulo: '1 dado de bônus' },
  { id: 2, rotulo: '+2', classe: 'm-v', titulo: '2 dados de bônus' },
]

const TIPOS_QUE_FORCAM = ['skill', 'ability']
/** Sorte vale também no ataque (combate não se força, mas aceita Sorte). */
const TIPOS_COM_SORTE = [...TIPOS_QUE_FORCAM, 'attack']

/**
 * Forçar: um fracasso (não desastre) num teste de perícia ou característica, que ainda não foi
 * forçado nem teve Sorte gasta. O teste oposto a API recusa (o front não sabe de que pedido veio).
 */
export function podeForcar(r: Rolagem) {
  const t = r.check
  return (
    comNivel(t) &&
    TIPOS_QUE_FORCAM.includes(t.type) &&
    t.level === 'failure' &&
    !t.pushed &&
    !t.pushedBy &&
    !t.luckSpent
  )
}

/**
 * Gastar Sorte: depois de um fracasso (não desastre) num teste de perícia ou característica, que
 * não é forçado nem foi forçado, uma vez só, e com Sorte na ficha.
 */
export function podeGastarSorte(r: Rolagem, sorte: number) {
  const t = r.check
  return (
    comNivel(t) &&
    TIPOS_COM_SORTE.includes(t.type) &&
    t.level === 'failure' &&
    !t.pushed &&
    !t.pushedBy &&
    !t.luckSpent &&
    sorte > 0 &&
    (r.total ?? 0) > 1
  )
}
