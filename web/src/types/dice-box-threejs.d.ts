// Tipos mínimos da @3d-dice/dice-box-threejs (a biblioteca não traz os dela).
declare module '@3d-dice/dice-box-threejs' {
  export interface ColorsetDosDados {
    name: string
    foreground: string | string[]
    background: string | string[]
    outline?: string | string[]
    edge?: string | string[]
    texture?: string
    material?: 'none' | 'metal' | 'wood' | 'glass' | 'plastic'
  }

  export interface ConfigDaDiceBox {
    assetPath?: string
    framerate?: number
    sounds?: boolean
    volume?: number
    color_spotlight?: number
    shadows?: boolean
    theme_surface?: string
    sound_dieMaterial?: string
    theme_customColorset?: ColorsetDosDados | null
    theme_colorset?: string
    theme_texture?: string
    theme_material?: string
    gravity_multiplier?: number
    light_intensity?: number
    baseScale?: number
    strength?: number
    iterationLimit?: number
    onRollComplete?: (resultado: ResultadoDaDiceBox) => void
  }

  export interface RolagemDaDiceBox {
    type: string
    sides: number
    id: number
    value: number
    reason?: string
  }

  export interface ResultadoDaDiceBox {
    notation: string
    sets: { num: number; type: string; sides: number; rolls: RolagemDaDiceBox[]; total: number }[]
    modifier: number
    total: number
  }

  export default class DiceBox {
    constructor(seletor: string, config?: ConfigDaDiceBox)
    renderer?: { domElement: HTMLCanvasElement; dispose(): void; forceContextLoss(): void }
    initialize(): Promise<void>
    roll(notacao: string): Promise<ResultadoDaDiceBox> | undefined
    clearDice(): void
  }
}
