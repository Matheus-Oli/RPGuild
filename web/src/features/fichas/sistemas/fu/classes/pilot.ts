import type { ClasseFu } from './tipos'

/**
 * Pilot (Atlas Techno Fantasy, p. 158–163). Nomes em inglês incertos (glossário). O Personal
 * Vehicle (estruturas e módulos) fica para o passo 17: aqui a Skill é só texto. "SL" é o nível da
 * Skill (o "NP" do livro).
 */
export const pilot: ClasseFu = {
  id: 'pilot',
  nome: 'Pilot',
  pagina: 158,
  livro: 'techno-fantasy',
  frase: 'Tem um veículo pessoal único, com módulos que reforçam o resto do que o personagem faz.',
  beneficios: { hp: 5, martial: ['melee', 'ranged'] },
  skills: [
    {
      id: 'technological-compression',
      nome: 'Technological Compression',
      maximo: 1,
      resumo:
        'Com o veículo pessoal vazio, ele pode sumir do mundo a qualquer momento. Se não estiver presente e houver espaço, a ação Inventory com 2 IP o faz aparecer perto de você, e você embarca sem custo.',
    },
    {
      id: 'flexible-configuration',
      nome: 'Flexible Configuration',
      maximo: 4,
      resumo:
        'Ao fazer a ação Equipment ou Guard pilotando o veículo pessoal, desative até SL módulos ativos e ative até SL módulos inativos.',
    },
    {
      id: 'heart-in-the-engine',
      nome: 'Heart in the Engine',
      maximo: 3,
      resumo:
        'No início do turno, pilotando o veículo pessoal, gaste 10 MP e escolha: SL × 2 de dano a mais no próximo dano do turno; reduzir em SL × 2 o próximo dano sofrido (antes das afinidades); ou sair de slow ou weak.',
    },
    {
      id: 'steady-hand',
      nome: 'Steady Hand',
      maximo: 1,
      resumo:
        'No Accuracy Check com um módulo de arma, troque um dos atributos por MIG (como MIG + WLP num módulo arcano).',
    },
    {
      id: 'personal-vehicle',
      nome: 'Personal Vehicle',
      maximo: 5,
      resumo:
        'No primeiro nível, um veículo pessoal com uma estrutura (Montaria, Exoesqueleto ou Mecha) e três módulos; cada nível seguinte dá mais dois módulos. Os módulos e a estrutura chegam no passo 17: por enquanto, anote os módulos nas Anotações da ficha.',
    },
  ],
}
