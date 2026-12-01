/** localStorage com try/catch: em aba anônima ou com o armazenamento bloqueado, só não guarda. */
export function lerJson<T>(chave: string, padrao: T): T {
  try {
    const bruto = window.localStorage.getItem(chave)
    return bruto ? (JSON.parse(bruto) as T) : padrao
  } catch {
    return padrao
  }
}

export function gravarJson(chave: string, valor: unknown): void {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    // sem armazenamento: segue sem guardar
  }
}
