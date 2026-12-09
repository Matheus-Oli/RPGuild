import type { Sessao } from '@/lib/api/sessoes'

/**
 * As cores das mesas, na ordem da grade de campanhas do usuário (1ª campanha, 1ª cor; acabou,
 * recomeça). Todas escuras o bastante para o texto em papiro por cima e para o papiro de fundo.
 */
export const PALETA_DAS_MESAS = [
  '#1c3a69',
  '#7a1212',
  '#315b85',
  '#b04a2d',
  '#4f6b3a',
  '#6b4a7a',
  '#8a6a1c',
  '#2f6b6b',
  '#5c3a2a',
  '#3f4a8a',
]

/** A cor de cada campanha, pela posição dela na grade. */
export function coresDasMesas(campanhaIds: string[]): Map<string, string> {
  return new Map(campanhaIds.map((id, i) => [id, PALETA_DAS_MESAS[i % PALETA_DAS_MESAS.length]]))
}

/** Sessão de uma campanha que não está na grade (não deveria acontecer): a cor da tinta. */
export const COR_SEM_MESA = '#121212'

/** "#1c3a69" com transparência ("rgb(28 58 105 / 0.28)"). */
export function comAlfa(hex: string, alfa: number): string {
  const n = Number.parseInt(hex.slice(1), 16)
  return `rgb(${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255} / ${alfa})`
}

/** O estado da sessão para quem vê: mestre ou a resposta ao convite. */
export type Estado = 'mestre' | 'going' | 'maybe' | 'pending' | 'not_going'

export function estadoDa(sessao: Sessao): Estado {
  if (sessao.isGm) return 'mestre'
  return sessao.myResponse?.status ?? 'pending'
}

export const temConflito = (sessao: Sessao) => sessao.conflictsWith.length > 0

/** As cores da sessão no calendário, como no protótipo: cheia, clara, contornada ou riscada. */
export interface Visual {
  fundo: string
  borda: string
  texto: string
  riscada: boolean
  /** Cor do ícone de conflito (claro sobre a sessão cheia). */
  alerta: string
  /** O ponto do dia no celular. */
  ponto: string
}

/** A cor da mesa como texto sobre o fundo: no modo escuro, puxada para a tinta (clara) para dar leitura. */
const legivel = (cor: string) => `color-mix(in srgb, ${cor}, var(--tinta) var(--clarear))`

export function visualDa(estado: Estado, cor: string): Visual {
  switch (estado) {
    case 'mestre':
    case 'going':
      return {
        fundo: cor,
        borda: cor,
        texto: 'var(--claro)',
        riscada: false,
        alerta: 'var(--claro)',
        ponto: cor,
      }
    case 'maybe':
      return {
        fundo: comAlfa(cor, 0.28),
        borda: comAlfa(cor, 0.28),
        texto: 'var(--tinta)',
        riscada: false,
        alerta: 'var(--terracota)',
        ponto: comAlfa(cor, 0.45),
      }
    case 'pending':
      return {
        fundo: 'rgb(var(--papiro-rgb) / 0.9)',
        borda: cor,
        texto: legivel(cor),
        riscada: false,
        alerta: 'var(--terracota)',
        ponto: cor,
      }
    case 'not_going':
      return {
        fundo: 'transparent',
        borda: 'rgb(var(--tinta-rgb) / 0.3)',
        texto: 'rgb(var(--tinta-rgb) / 0.72)',
        riscada: true,
        alerta: 'var(--terracota)',
        ponto: 'rgb(var(--tinta-rgb) / 0.35)',
      }
  }
}

/** A frase do estado na lista do dia (celular). */
export const TEXTO_DO_ESTADO: Record<Estado, string> = {
  mestre: 'Você é o mestre',
  going: 'Vou',
  maybe: 'Talvez',
  pending: 'Sem resposta',
  not_going: 'Não vou',
}

/** Status de cada convidado no painel. */
export const STATUS_DO_CONVIDADO: Record<
  Exclude<Estado, 'mestre'>,
  { texto: string; cor: string }
> = {
  going: { texto: 'Vou', cor: 'var(--azul-escuro)' },
  maybe: { texto: 'Talvez', cor: 'var(--azul)' },
  not_going: { texto: 'Não vou', cor: 'var(--vinho)' },
  pending: { texto: 'Sem resposta', cor: 'rgb(var(--tinta-rgb) / 0.55)' },
}

export const MOTIVO_MAXIMO = 200

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]
const SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

/** O primeiro dia do mês da data (meia-noite, no fuso do navegador). */
export const inicioDoMes = (data: Date) => new Date(data.getFullYear(), data.getMonth(), 1)

export const somarMeses = (mes: Date, n: number) =>
  new Date(mes.getFullYear(), mes.getMonth() + n, 1)

export const mesmoMes = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()

export const mesmoDia = (a: Date, b: Date) => mesmoMes(a, b) && a.getDate() === b.getDate()

/** "Novembro de 2026". */
export function tituloDoMes(mes: Date): string {
  const nome = MESES[mes.getMonth()]
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)} de ${mes.getFullYear()}`
}

/** "Domingo, 29 de novembro" (o título da lista do dia, no celular). */
export function tituloDoDia(dia: Date): string {
  return `${SEMANA[dia.getDay()]}, ${dia.getDate()} de ${MESES[dia.getMonth()]}`
}

/** "29 de novembro, 2 sessões" (o rótulo do dia no celular, para leitor de tela). */
export function rotuloDoDia(dia: Date, sessoes: number): string {
  const qtas = sessoes === 0 ? '' : sessoes === 1 ? ', 1 sessão' : `, ${sessoes} sessões`
  return `${dia.getDate()} de ${MESES[dia.getMonth()]}${qtas}`
}

/** "1 nov." no primeiro dia do mês, como no protótipo. */
export function numeroDoDia(dia: Date): string {
  if (dia.getDate() !== 1) return String(dia.getDate())
  return `1 ${MESES[dia.getMonth()].slice(0, 3)}.`
}

/**
 * A grade do mês, semanas de domingo a sábado: do domingo em que (ou antes de que) o mês começa
 * até o domingo depois do último sábado. São no máximo 6 semanas (42 dias), dentro dos 62 que a
 * API aceita.
 */
export function gradeDoMes(mes: Date): { de: Date; ate: Date } {
  const primeiro = inicioDoMes(mes)
  const de = new Date(primeiro.getFullYear(), primeiro.getMonth(), 1 - primeiro.getDay())
  const ultimo = new Date(primeiro.getFullYear(), primeiro.getMonth() + 1, 0)
  const ate = new Date(
    ultimo.getFullYear(),
    ultimo.getMonth(),
    ultimo.getDate() + 7 - ultimo.getDay(),
  )
  return { de, ate }
}

/** A chave do dia no fuso do navegador ("2026-11-29"), também o formato do campo de data. */
export function chaveDoDia(data: Date): string {
  const dd = (n: number) => String(n).padStart(2, '0')
  return `${data.getFullYear()}-${dd(data.getMonth() + 1)}-${dd(data.getDate())}`
}

/**
 * As sessões por dia, na ordem de início. Sessão que atravessa a meia-noite fica só no dia em
 * que começa.
 */
export function sessoesPorDia(sessoes: Sessao[]): Map<string, Sessao[]> {
  const mapa = new Map<string, Sessao[]>()
  const ordenadas = [...sessoes].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
  for (const s of ordenadas) {
    const chave = chaveDoDia(new Date(s.start))
    mapa.set(chave, [...(mapa.get(chave) ?? []), s])
  }
  return mapa
}

/** Dia de hoje ou futuro (o mestre marca sessão clicando nele). */
export function hojeOuDepois(dia: Date, agora: Date = new Date()): boolean {
  return dia >= new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
}
