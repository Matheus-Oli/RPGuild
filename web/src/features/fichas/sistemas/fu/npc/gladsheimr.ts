import type { DadosDoNpc } from './modelo'

/** O Gladsheimr, o veículo de grupo de exemplo do Atlas Techno Fantasy (p. 69), como modelo de NPC. */
export const GLADSHEIMR: DadosDoNpc = {
  name: 'Gladsheimr',
  level: 5,
  species: 'construct',
  rank: 'soldier',
  replaces: 1,
  attributes: { dex: 10, ins: 8, mig: 10, wlp: 8 },
  raises: [],
  affinities: { poison: 'immune', earth: 'resistant' },
  immunities: ['poisoned'],
  attacks: [
    {
      id: 'gl-1',
      name: 'Baterias de Arma Laser',
      attributes: ['dex', 'ins'],
      accuracy: 3,
      damage: 10,
      type: 'fire',
      ranged: true,
      notes: 'multi (2)',
    },
    {
      id: 'gl-2',
      name: 'Foguete de Energia Espiritual',
      attributes: ['dex', 'mig'],
      accuracy: 3,
      damage: 15,
      type: 'light',
      ranged: true,
      notes: '',
    },
  ],
  spells: [
    {
      id: 'gl-3',
      name: 'Artilharia de Pulso',
      cost: 10,
      target: 'Uma criatura',
      damage: 20,
      type: 'bolt',
      attributes: ['ins', 'wlp'],
      effect: 'A criatura atingida fica lenta.',
    },
  ],
  specials: [
    {
      id: 'gl-4',
      name: 'Construto',
      text: 'Imune a veneno e resistente a terra; não pode ser envenenado.',
    },
    { id: 'gl-5', name: 'Voo', text: 'Veja o Livro Básico, p. 307.' },
    {
      id: 'gl-6',
      name: 'Baterias de Mira Rápida',
      text: 'Quando o resultado do teste de ataque é par, um contra-ataque grátis com as baterias, sem multi (2) e com o RA contado como 0.',
    },
  ],
  notes: '',
  adjust: { hp: 0, mp: 0, defense: 0, magicDefense: 0, initiative: 0 },
}
