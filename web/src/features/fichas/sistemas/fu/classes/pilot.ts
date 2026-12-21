import type { ClasseFu } from './tipos'

/**
 * Pilot (Atlas Techno Fantasy, p. 158–163). Nomes em inglês incertos (glossário). O Personal
 * Vehicle (estruturas e módulos) fica para o passo 17: aqui a Skill é só texto. "SL" é o nível da
 * Skill (o "NP" do livro).
 */
export const pilot: ClasseFu = {
  id: 'pilot',
  nome: 'Piloto',
  pagina: 158,
  livro: 'techno-fantasy',
  frase: 'Tem um veículo pessoal único, com módulos que reforçam o resto do que o personagem faz.',
  beneficios: { hp: 5, martial: ['melee', 'ranged'] },
  skills: [
    {
      id: 'technological-compression',
      nome: 'Compressão Tecnológica',
      maximo: 1,
      resumo:
        'Com o veículo pessoal vazio, ele pode sumir do mundo a qualquer momento. Se não estiver presente e houver espaço, a ação Inventário com 2 PI o faz aparecer perto de você, e você embarca sem custo.',
    },
    {
      id: 'flexible-configuration',
      nome: 'Configuração Flexível',
      maximo: 4,
      resumo:
        'Ao fazer a ação Equipamento ou Guarda pilotando o veículo pessoal, desative até NP módulos ativos e ative até NP módulos inativos.',
    },
    {
      id: 'heart-in-the-engine',
      nome: 'Coração no Motor',
      maximo: 3,
      resumo:
        'No início do turno, pilotando o veículo pessoal, gaste 10 PM e escolha: NP × 2 de dano a mais no próximo dano do turno; reduzir em NP × 2 o próximo dano sofrido (antes das afinidades); ou sair de lento ou fraco.',
    },
    {
      id: 'steady-hand',
      nome: 'Pulso Firme',
      maximo: 1,
      resumo:
        'No teste de Precisão com um módulo de arma, troque um dos atributos por VIG (como VIG + VON num módulo arcano).',
    },
    {
      id: 'personal-vehicle',
      nome: 'Veículo Pessoal',
      maximo: 5,
      resumo:
        'No primeiro nível, um veículo pessoal com uma estrutura (Montaria, Exoesqueleto ou Mecha) e três módulos; cada nível seguinte dá mais dois módulos. A estrutura, os módulos e o interruptor Pilotando ficam no card Techno.',
    },
  ],
}
