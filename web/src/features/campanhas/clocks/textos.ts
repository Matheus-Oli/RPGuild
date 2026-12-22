import type { TipoDoClock } from '@/lib/api/clocks'

export const NOME_DO_TIPO: Record<TipoDoClock, string> = {
  progress: 'Progresso',
  threat: 'Ameaça',
}

/** O resumo do Clock para leitores de tela: "Alarme, Ameaça, 3 de 6 seções preenchidas". */
export const descricaoDoClock = (c: {
  name: string
  type: TipoDoClock
  filled: number
  sections: number
}) => `${c.name}, ${NOME_DO_TIPO[c.type]}, ${c.filled} de ${c.sections} seções preenchidas`
