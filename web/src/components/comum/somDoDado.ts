import type { MaterialDoDado } from '@/lib/corDosDados'

/** O fosco também é plástico. */
type SemSomProprio = 'plastico' | 'fosco'

/**
 * O som da batida de cada material (`public/dados/sounds/dicehit/dicehit_<arquivo><n>.mp3`). A
 * madeira e o metal são da biblioteca, como o plástico, que ela carrega sozinha; os outros foram
 * feitos para o site. Os materiais mais novos usam o som do mais parecido com eles.
 */
const SONS: Record<Exclude<MaterialDoDado, SemSomProprio>, { arquivo: string; quantos: number }> = {
  madeira: { arquivo: 'wood', quantos: 12 },
  metal: { arquivo: 'metal', quantos: 12 },
  translucido: { arquivo: 'glass', quantos: 6 },
  neon: { arquivo: 'neon', quantos: 6 },
  perolado: { arquivo: 'pearl', quantos: 6 },
  porcelana: { arquivo: 'pearl', quantos: 6 },
  vidro: { arquivo: 'glass', quantos: 6 },
  pedra: { arquivo: 'wood', quantos: 12 },
  osso: { arquivo: 'wood', quantos: 12 },
  escovado: { arquivo: 'metal', quantos: 12 },
  holografico: { arquivo: 'pearl', quantos: 6 },
  brasa: { arquivo: 'neon', quantos: 6 },
}

/** As partes da biblioteca que tocam as batidas. */
export interface CaixaComSom {
  assetPath: string
  loadAudio(endereco: string): Promise<HTMLAudioElement | undefined>
  /** Os sons já baixados, por material, e o material que está tocando. */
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

async function baixar(caixa: CaixaComSom, material: keyof typeof SONS) {
  const { arquivo, quantos } = SONS[material]
  const sons = await Promise.all(
    Array.from({ length: quantos }, (_, i) =>
      caixa.loadAudio(`${caixa.assetPath}sounds/dicehit/dicehit_${arquivo}${i + 1}.mp3`),
    ),
  )
  const prontos = sons.filter((s) => s !== undefined)
  if (!prontos.length) return
  caixa.sounds_dice[material] = prontos
  caixa.sounds_table[material] = prontos
}

/** O material que bate: dado com dado, no fundo da bandeja e nas paredes. */
function tocar(caixa: CaixaComSom, material: MaterialDoDado) {
  const pronto = !!caixa.sounds_dice[material]
  caixa.sound_dieMaterial = pronto ? material : 'plastic'
  caixa.surface = pronto ? material : FELTRO
}

/**
 * Faz os dados baterem com o som do material, com a caixa já iniciada. Os sons só são baixados quando
 * um dado daquele material aparece (a promessa resolve com eles prontos): até chegarem, toca o
 * plástico. `emUso` diz o material de quando eles chegam, porque outra pessoa pode ter rolado nesse
 * meio tempo.
 */
export function usarSomDoMaterial(caixa: CaixaComSom, emUso: () => MaterialDoDado): Promise<void> {
  const material = emUso()
  tocar(caixa, material)
  if (material === 'plastico' || material === 'fosco' || caixa.sounds_dice[material])
    return Promise.resolve()
  const daCaixa = pedidos.get(caixa) ?? new Map<string, Promise<void>>()
  pedidos.set(caixa, daCaixa)
  const pedido = daCaixa.get(material) ?? baixar(caixa, material)
  daCaixa.set(material, pedido)
  return pedido.then(() => {
    if (emUso() === material) tocar(caixa, material)
  })
}
