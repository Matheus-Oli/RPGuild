/** Atraso de uma nota para a outra (s). */
const PASSO = 0.09

/** Notas curtas e baixas, uma atrás da outra, feitas na hora (sem arquivo para baixar). */
export function tocarNotas(audio: AudioContext, notas: number[]) {
  notas.forEach((nota, i) => {
    const inicio = audio.currentTime + i * PASSO
    const som = audio.createOscillator()
    const volume = audio.createGain()
    som.type = 'sine'
    som.frequency.value = nota
    volume.gain.setValueAtTime(0.0001, inicio)
    volume.gain.exponentialRampToValueAtTime(0.09, inicio + 0.015)
    volume.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.22)
    som.connect(volume).connect(audio.destination)
    som.start(inicio)
    som.stop(inicio + 0.24)
  })
}
