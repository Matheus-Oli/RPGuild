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
