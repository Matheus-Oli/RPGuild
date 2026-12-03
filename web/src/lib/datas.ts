const MINUTO = 60 * 1000
const HORA = 60 * MINUTO

/** Dias de calendário entre as duas datas (no fuso de quem está vendo). */
function diasEntre(antes: Date, depois: Date): number {
  const a = new Date(antes.getFullYear(), antes.getMonth(), antes.getDate())
  const b = new Date(depois.getFullYear(), depois.getMonth(), depois.getDate())
  return Math.round((b.getTime() - a.getTime()) / (24 * HORA))
}

/**
 * Data relativa curta: "agora", "há 5 min", "há 2 h", "ontem", "há 3 dias" (até 6) e, depois,
 * a data ("12/10/2026").
 */
export function quandoFoi(iso: string, agora: Date = new Date()): string {
  const data = new Date(iso)
  const passou = agora.getTime() - data.getTime()
  if (passou < MINUTO) return 'agora'
  if (passou < HORA) return `há ${Math.floor(passou / MINUTO)} min`
  if (passou < 24 * HORA) return `há ${Math.floor(passou / HORA)} h`
  const dias = diasEntre(data, agora)
  if (dias <= 1) return 'ontem'
  if (dias <= 6) return `há ${dias} dias`
  return data.toLocaleDateString('pt-BR')
}

/**
 * Dia e hora de uma sessão, no fuso de quem está vendo: "sábado, 29/11, às 20h" ("às 20h30" com
 * minutos; o ano só aparece quando não é o atual).
 */
export function dataDaSessao(iso: string, agora: Date = new Date()): string {
  const data = new Date(iso)
  if (Number.isNaN(data.getTime())) return ''
  const dia = data.toLocaleDateString('pt-BR', { weekday: 'long' })
  const outroAno = data.getFullYear() !== agora.getFullYear()
  const diaMes = data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    ...(outroAno ? { year: 'numeric' } : null),
  })
  return `${dia}, ${diaMes}, às ${hora(data)}`
}

/** Hora no formato do protótipo: "20h" ou "20h30". */
function hora(data: Date): string {
  const minutos = data.getMinutes()
  return `${data.getHours()}h${minutos ? String(minutos).padStart(2, '0') : ''}`
}

/** "29/11" (com o ano, "29/11/2025", quando não é o atual). */
export function diaDoMes(iso: string, agora: Date = new Date()): string {
  const data = new Date(iso)
  return data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    ...(data.getFullYear() !== agora.getFullYear() ? { year: 'numeric' } : null),
  })
}

/** Dia da semana curto, data e hora, no fuso de quem está vendo: "dom, 29/11 · 20h". */
export function diaEHora(iso: string, agora: Date = new Date()): string {
  const data = new Date(iso)
  if (Number.isNaN(data.getTime())) return ''
  const semana = data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')
  return `${semana}, ${diaDoMes(iso, agora)} · ${hora(data)}`
}

/** Início e fim da sessão: "Dom, 29/11 · 20h às 23h". */
export function horarioDaSessao(inicio: string, fim: string, agora: Date = new Date()): string {
  const texto = `${diaEHora(inicio, agora)} às ${hora(new Date(fim))}`
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Dias de calendário daqui até a data (0 = hoje). */
export function diasAte(iso: string, agora: Date = new Date()): number {
  return diasEntre(agora, new Date(iso))
}

/** Mês curto e ano: "set/2026". */
export function mesEAno(iso: string): string {
  const data = new Date(iso)
  const mes = data.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
  return `${mes}/${data.getFullYear()}`
}

/** Dia da semana, dia e mês curtos do cartão de data ("DOM", "29", "NOV"), no fuso de quem vê. */
export function cartaoDeData(iso: string): { semana: string; dia: string; mes: string } {
  const data = new Date(iso)
  const curto = (opcoes: Intl.DateTimeFormatOptions) =>
    data.toLocaleDateString('pt-BR', opcoes).replace('.', '').toUpperCase()
  return {
    semana: curto({ weekday: 'short' }),
    dia: String(data.getDate()),
    mes: curto({ month: 'short' }),
  }
}

/** "Domingo, 29/11 · 20h às 23h" (o dia da semana por extenso). */
export function horarioCompletoDaSessao(
  inicio: string,
  fim: string,
  agora: Date = new Date(),
): string {
  const semana = new Date(inicio).toLocaleDateString('pt-BR', { weekday: 'long' })
  const texto = `${semana}, ${diaDoMes(inicio, agora)} · ${faixaDeHoras(inicio, fim)}`
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** "20h às 23h". */
export function faixaDeHoras(inicio: string, fim: string): string {
  return `${hora(new Date(inicio))} às ${hora(new Date(fim))}`
}

/** "hoje", "há 1 dia" ou "há 3 dias" (dias de calendário, no fuso de quem vê). */
export function haQuantosDias(iso: string, agora: Date = new Date()): string {
  const dias = Math.max(0, diasEntre(new Date(iso), agora))
  if (dias === 0) return 'hoje'
  return dias === 1 ? 'há 1 dia' : `há ${dias} dias`
}
