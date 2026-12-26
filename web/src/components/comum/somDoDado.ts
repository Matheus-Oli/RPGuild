import type { SomDoDado } from '@/lib/corDosDados'

/**
 * Os arquivos de cada som (`public/dados/sounds/dicehit/dicehit_<arquivo><n>.mp3`). O plástico, a
 * madeira e o metal são da biblioteca, que carrega sozinha o plástico; os outros são gravações CC0 ou
 * foram feitos para o site (origem em `public/dados/sounds/LICENSE.txt`).
 */
const ARQUIVOS: Record<SomDoDado, { arquivo: string; quantos: number }> = {
  plastico: { arquivo: 'plastic', quantos: 12 },
  madeira: { arquivo: 'wood', quantos: 12 },
  metal: { arquivo: 'metal', quantos: 12 },
  cristal: { arquivo: 'glass', quantos: 6 },
  neon: { arquivo: 'neon', quantos: 6 },
  perola: { arquivo: 'pearl', quantos: 6 },
  borracha: { arquivo: 'rubber', quantos: 6 },
  porcelana: { arquivo: 'porcelain', quantos: 6 },
  vidro: { arquivo: 'crystal', quantos: 6 },
  pedra: { arquivo: 'stone', quantos: 6 },
  osso: { arquivo: 'bone', quantos: 6 },
  escovado: { arquivo: 'brushed', quantos: 6 },
  magia: { arquivo: 'holo', quantos: 6 },
  brasa: { arquivo: 'ember', quantos: 6 },
  miado: { arquivo: 'cat', quantos: 12 },
}

const endereco = (som: SomDoDado, n: number) =>
  `sounds/dicehit/dicehit_${ARQUIVOS[som].arquivo}${n}.mp3`

/** Quando cada batida da amostra toca, em ms, e o volume dela. */
const AMOSTRA = [
  [0, 0.9],
  [110, 0.7],
  [340, 0.6],
  [430, 0.45],
  [560, 0.3],
]
let amostra: number[] = []

/** Toca uma rolagem curta com o som, para a pessoa escolher. */
export function ouvirSom(som: SomDoDado) {
  amostra.forEach(clearTimeout)
  const batidas = AMOSTRA.map(([, volume], i) => {
    const audio = new Audio(`/dados/${endereco(som, i + 1)}`)
    audio.volume = volume
    return audio
  })
  amostra = batidas.map((audio, i) =>
    window.setTimeout(() => void audio.play().catch(() => {}), AMOSTRA[i][0]),
  )
}

/** As partes da biblioteca que tocam as batidas. */
export interface CaixaComSom {
  assetPath: string
  loadAudio(endereco: string): Promise<HTMLAudioElement | undefined>
  /** Os sons já baixados, por nome, e o que está tocando. */
  sounds_dice: Record<string, HTMLAudioElement[] | undefined>
  sound_dieMaterial: string
  /** Os sons da batida no fundo e nas paredes, por superfície, e a superfície que está tocando. */
  sounds_table: Record<string, HTMLAudioElement[] | undefined>
  surface: string
}

/** O feltro do tema (`red-felt`): o som da mesa para o plástico. */
const FELTRO = 'felt'

/** Os sons de cada caixa que já foram pedidos. */
const pedidos = new WeakMap<CaixaComSom, Map<string, Promise<void>>>()

async function baixar(caixa: CaixaComSom, som: SomDoDado) {
  const sons = await Promise.all(
    Array.from({ length: ARQUIVOS[som].quantos }, (_, i) =>
      caixa.loadAudio(`${caixa.assetPath}${endereco(som, i + 1)}`),
    ),
  )
  const prontos = sons.filter((s) => s !== undefined)
  if (!prontos.length) return
  caixa.sounds_dice[som] = prontos
  caixa.sounds_table[som] = prontos
}

/** O som que bate: dado com dado, no fundo da bandeja e nas paredes. */
function tocar(caixa: CaixaComSom, som: SomDoDado) {
  const pronto = !!caixa.sounds_dice[som]
  caixa.sound_dieMaterial = pronto ? som : 'plastic'
  caixa.surface = pronto ? som : FELTRO
}

/**
 * Faz os dados baterem com o som escolhido, com a caixa já iniciada. Os arquivos só são baixados
 * quando um dado com aquele som aparece (a promessa resolve com eles prontos): até chegarem, toca o
 * plástico. `emUso` diz o som de quando eles chegam, porque outra pessoa pode ter rolado nesse meio
 * tempo.
 */
export function usarSom(caixa: CaixaComSom, emUso: () => SomDoDado): Promise<void> {
  const som = emUso()
  tocar(caixa, som)
  if (som === 'plastico' || caixa.sounds_dice[som]) return Promise.resolve()
  const daCaixa = pedidos.get(caixa) ?? new Map<string, Promise<void>>()
  pedidos.set(caixa, daCaixa)
  const pedido = daCaixa.get(som) ?? baixar(caixa, som)
  daCaixa.set(som, pedido)
  return pedido.then(() => {
    if (emUso() === som) tocar(caixa, som)
  })
}
