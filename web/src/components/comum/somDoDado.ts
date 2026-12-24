import type { MaterialDoDado } from '@/lib/corDosDados'

/**
 * O som da batida de cada material (`public/dados/sounds/dicehit/dicehit_<arquivo><n>.mp3`). A
 * madeira e o metal são da biblioteca, como o plástico, que ela carrega sozinha; os outros foram
 * feitos para o site.
 */
const SONS: Record<Exclude<MaterialDoDado, 'plastico'>, { arquivo: string; quantos: number }> = {
  madeira: { arquivo: 'wood', quantos: 12 },
  metal: { arquivo: 'metal', quantos: 12 },
  translucido: { arquivo: 'glass', quantos: 6 },
  neon: { arquivo: 'neon', quantos: 6 },
  perolado: { arquivo: 'pearl', quantos: 6 },
}

/** As partes da biblioteca que tocam as batidas. */
export interface CaixaComSom {
  assetPath: string
  loadAudio(endereco: string): Promise<HTMLAudioElement | undefined>
  /** Os sons já baixados, por material, e o material que está tocando. */
  sounds_dice: Record<string, HTMLAudioElement[] | undefined>
  sound_dieMaterial: string
}

/** Os sons de cada caixa que já foram pedidos. */
const pedidos = new WeakMap<CaixaComSom, Map<string, Promise<void>>>()

async function baixar(caixa: CaixaComSom, material: keyof typeof SONS) {
  const { arquivo, quantos } = SONS[material]
  const sons = await Promise.all(
    Array.from({ length: quantos }, (_, i) =>
      caixa.loadAudio(`${caixa.assetPath}sounds/dicehit/dicehit_${arquivo}${i + 1}.mp3`),
    ),
  )
  const prontos = sons.filter((s) => s !== undefined)
  if (prontos.length) caixa.sounds_dice[material] = prontos
}

/**
 * Faz os dados baterem com o som do material, com a caixa já iniciada. Os sons só são baixados quando
 * um dado daquele material aparece, sem segurar a rolagem: até chegarem, toca o plástico. `emUso` diz
 * o material de quando eles chegam, porque outra pessoa pode ter rolado nesse meio tempo.
 */
export function usarSomDoMaterial(caixa: CaixaComSom, emUso: () => MaterialDoDado) {
  const material = emUso()
  caixa.sound_dieMaterial = caixa.sounds_dice[material] ? material : 'plastic'
  if (material === 'plastico' || caixa.sounds_dice[material]) return
  const daCaixa = pedidos.get(caixa) ?? new Map<string, Promise<void>>()
  pedidos.set(caixa, daCaixa)
  const pedido = daCaixa.get(material) ?? baixar(caixa, material)
  daCaixa.set(material, pedido)
  void pedido.then(() => {
    if (caixa.sounds_dice[material] && emUso() === material) caixa.sound_dieMaterial = material
  })
}
