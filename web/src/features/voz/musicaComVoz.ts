/** Quanto sobra do volume da música enquanto alguém fala. */
const COM_VOZ = 0.35
/** A música só volta depois deste silêncio, para não subir e descer entre as frases (ms). */
const SILENCIO_MS = 1500
const DESCE_EM_MS = 150
const SOBE_EM_MS = 600

let falandoAte = 0
let ganho = 1
let medidoEm = 0

/** Alguém da chamada (menos a própria pessoa) está falando agora. */
export function alguemFalou(): void {
  falandoAte = Date.now() + SILENCIO_MS
}

/** Fora da chamada, a música volta logo ao volume da pessoa. */
export function ninguemFala(): void {
  falandoAte = 0
}

/**
 * De `COM_VOZ` a 1: por quanto multiplicar o volume da música agora. Anda aos poucos entre um e outro,
 * então quem toca a música deve perguntar várias vezes por segundo.
 */
export function ganhoComVoz(): number {
  const agora = Date.now()
  const passou = agora - medidoEm
  medidoEm = agora
  const passo = 1 - COM_VOZ
  ganho =
    agora < falandoAte
      ? Math.max(COM_VOZ, ganho - (passo * passou) / DESCE_EM_MS)
      : Math.min(1, ganho + (passo * passou) / SOBE_EM_MS)
  return ganho
}
