import type { EfeitoParaMandar } from '@/lib/api/fichas'
import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Remendo } from '../../remendo'
import { receberDano } from './conflito'
import type { DadosFu, Status } from './dados'
import { perder, recuperar, temDosagemPrecisa } from './regras'
import { NOME_DO_ATRIBUTO, NOME_DO_STATUS, deDano } from './textos'

/**
 * Efeitos automáticos (passos D e E): o efeito que uma criatura manda para a ficha de outra. Vai pela
 * API para a caixa de entrada (`incomingEffects`) e o dono aplica aqui.
 */
export type EfeitoRecebido = DadosFu['incomingEffects'][number]
export type EfeitoTemporario = DadosFu['temporaryEffects'][number]
type Temporario = NonNullable<EfeitoRecebido['temporary']>

/** Um efeito novo, com o que não foi dito zerado. */
export const efeito = (
  from: string,
  label: string,
  e: Partial<Omit<EfeitoParaMandar, 'from' | 'label'>>,
): EfeitoParaMandar => ({
  from: from.trim().slice(0, 60) || 'Alguém',
  label: label.slice(0, 60),
  hp: 0,
  mp: 0,
  damageType: null,
  ignoreResistance: false,
  statuses: [],
  clear: [],
  note: '',
  temporary: null,
  ...e,
})

const DURACAO: Record<Temporario['until'], string> = {
  turn: 'até o próximo turno de quem lançou',
  scene: 'até o fim da cena',
  manual: 'até encerrar',
}

/** "VIG um tamanho maior até o fim da cena". */
export function textoDoTemporario(t: Temporario, from = '') {
  const quanto = (() => {
    switch (t.kind) {
      case 'sizeUp':
        return `${t.attribute ? NOME_DO_ATRIBUTO[t.attribute].sigla : 'Atributo'} um tamanho maior`
      case 'damageTaken':
        return `toda fonte causa +${t.value} de dano`
      case 'mustTarget':
        return `precisa mirar ${from || 'quem lançou'} nos ataques e feitiços`
      case 'resistAll':
        return 'Resistente a todo dano'
      default:
        return ''
    }
  })()
  return [quanto, DURACAO[t.until]].filter(Boolean).join(' ')
}

/** O efeito em palavras: "−12 PV (fogo) · −10 PM · fica Abalado · ...". */
export function textoDoEfeito(e: EfeitoRecebido | EfeitoParaMandar) {
  const st = (l: readonly string[]) =>
    l.map((s) => NOME_DO_STATUS[s as Status]?.nome ?? s).join(', ')
  return [
    e.hp < 0
      ? `${-e.hp} de dano${e.damageType ? ` ${deDano(e.damageType)}` : ''}${e.ignoreResistance ? ' (ignora Resistência)' : ''}`
      : e.hp > 0
        ? `+${e.hp} PV`
        : '',
    e.mp < 0 ? `−${-e.mp} PM` : e.mp > 0 ? `+${e.mp} PM` : '',
    e.statuses.length ? `fica ${st(e.statuses)}` : '',
    e.clear.length ? `tira ${st(e.clear)}` : '',
    e.temporary ? textoDoTemporario(e.temporary as Temporario, e.from) : '',
    e.note,
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Aplica o efeito na ficha e o tira da caixa de entrada. */
export function aplicarEfeito(d: DadosFu, e: EfeitoRecebido): Remendo<DadosFu> {
  const dano =
    e.hp < 0
      ? receberDano(d, -e.hp, (e.damageType ?? 'physical') as TipoDeDano, {
          ignorarResistance: e.ignoreResistance,
          semTipo: !e.damageType,
          status: e.statuses,
        })
      : null
  const statusSemDano =
    !dano && e.statuses.length ? Object.fromEntries(e.statuses.map((s) => [s, true])) : {}
  const tira = Object.fromEntries(e.clear.map((s) => [s, false]))
  const cura = e.hp > 0 ? recuperar(d, 'hp', e.hp, undefined, temDosagemPrecisa(d)) : {}
  const pm =
    e.mp < 0 ? perder(d, 'mp', -e.mp) : e.mp > 0 ? recuperar(d, 'mp', e.mp) : ({} as object)
  const statuses = {
    ...((dano?.statuses as object | undefined) ?? {}),
    ...statusSemDano,
    ...tira,
  }
  return {
    ...cura,
    ...(dano ?? {}),
    ...pm,
    ...(Object.keys(statuses).length ? { statuses } : {}),
    incomingEffects: d.incomingEffects.filter((x) => x.id !== e.id),
    ...(e.temporary
      ? {
          temporaryEffects: [
            ...d.temporaryEffects,
            { id: crypto.randomUUID(), from: e.from, label: e.label, ...e.temporary },
          ].slice(-20),
        }
      : {}),
  }
}

/** Recusa: só tira da caixa de entrada. */
export const recusarEfeito = (d: DadosFu, id: string): Remendo<DadosFu> => ({
  incomingEffects: d.incomingEffects.filter((x) => x.id !== id),
})

// ---------------------------------------------------------------- efeitos que duram (passo E)

/** O atributo está um tamanho maior por um efeito que dura (Encorajar): o nome de quem deu, ou null. */
export const dadoMaiorPorEfeito = (d: DadosFu, atributo: string) => {
  const e = d.temporaryEffects.find((t) => t.kind === 'sizeUp' && t.attribute === atributo)
  return e ? `${e.label} de ${e.from}` : null
}

/** Encerra um efeito que dura. */
export const encerrarEfeito = (d: DadosFu, id: string): Remendo<DadosFu> => ({
  temporaryEffects: d.temporaryEffects.filter((x) => x.id !== id),
})

/** Começou o turno de quem lançou: acabam os efeitos dele que duram "até o próximo turno". */
export const comecouOTurnoDe = (d: DadosFu, from: string): Remendo<DadosFu> => ({
  temporaryEffects: d.temporaryEffects.filter((x) => !(x.until === 'turn' && x.from === from)),
})

/** Quem a ficha precisa mirar (Provocar), para avisar no ataque e no feitiço. */
export const precisaMirar = (d: DadosFu) =>
  d.temporaryEffects.filter((t) => t.kind === 'mustTarget').map((t) => t.from)
