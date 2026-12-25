import type { DiaDeCrescimento } from '@/lib/api/administracao'

export type Periodo = '7' | '30' | 'tudo'

/** Uma coluna do gráfico: um dia, uma semana ou um mês. */
export interface Coluna {
  /** "25/12", "semana de 20/12" ou "dez/2026". */
  rotulo: string
  accounts: number
  campaigns: number
}

/** Mais colunas que isto não dá para ler no celular. */
const MAXIMO_DE_COLUNAS = 31

const DIAS_DA_SEMANA = 7

// O dia vem sem hora: meio-dia não muda de data em nenhum fuso do Brasil.
const data = (dia: string) => new Date(`${dia}T12:00:00`)
const diaEMes = (dia: string) =>
  data(dia).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
const mes = (dia: string) =>
  `${data(dia).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}/${dia.slice(0, 4)}`

function somar(dias: DiaDeCrescimento[], rotulo: string): Coluna {
  return {
    rotulo,
    accounts: dias.reduce((t, d) => t + d.accounts, 0),
    campaigns: dias.reduce((t, d) => t + d.campaigns, 0),
  }
}

/** As colunas do período. "Tudo" junta em semanas e depois em meses quando os dias não cabem. */
export function colunasDoPeriodo(dias: DiaDeCrescimento[], periodo: Periodo): Coluna[] {
  const escolhidos = periodo === 'tudo' ? dias : dias.slice(-Number(periodo))
  if (escolhidos.length <= MAXIMO_DE_COLUNAS)
    return escolhidos.map((d) => somar([d], diaEMes(d.date)))

  if (escolhidos.length <= MAXIMO_DE_COLUNAS * DIAS_DA_SEMANA) {
    // De trás para a frente: a última semana é sempre inteira, e a primeira pode ser menor.
    const semanas: Coluna[] = []
    for (let fim = escolhidos.length; fim > 0; fim -= DIAS_DA_SEMANA) {
      const semana = escolhidos.slice(Math.max(0, fim - DIAS_DA_SEMANA), fim)
      semanas.unshift(somar(semana, `semana de ${diaEMes(semana[0]!.date)}`))
    }
    return semanas
  }

  const meses = new Map<string, DiaDeCrescimento[]>()
  for (const d of escolhidos) {
    const chave = d.date.slice(0, 7)
    meses.set(chave, [...(meses.get(chave) ?? []), d])
  }
  return [...meses.values()].map((m) => somar(m, mes(m[0]!.date)))
}
