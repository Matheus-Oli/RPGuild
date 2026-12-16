import type { ClasseFu } from './tipos'

export const tinkerer: ClasseFu = {
  id: 'tinkerer',
  nome: 'Tinkerer',
  pagina: 206,
  frase: 'Inventor sonhador que desafia as regras com poções, infusões e tecnomagia.',
  beneficios: { ip: 2, projects: true },
  skills: [
    {
      id: 'potion-rain',
      nome: 'Potion Rain',
      maximo: 2,
      resumo:
        'Uma poção que restaura HP e/ou MP de uma criatura pode atingir até SL criaturas a mais, restaurando metade em cada uma.',
    },
    {
      id: 'gadgets',
      nome: 'Gadgets',
      maximo: 5,
      resumo:
        'O primeiro SL dá os benefícios básicos de um tipo de invenção: Alchemy, Infusions ou Magitech. Cada SL a mais dá o básico de outro tipo, ou o avançado, ou o superior de um que você já tem.',
    },
    {
      id: 'secret-formula',
      nome: 'Secret Formula',
      maximo: 5,
      resumo:
        'Poções e magispheres que restauram HP ou MP restauram SL × 5 a mais; Elemental Shards, magispheres e poções que causam dano causam +SL.',
    },
    {
      id: 'emergency-item',
      nome: 'Emergency Item',
      maximo: 1,
      resumo:
        'Uma vez por conflito, em Crisis, ganha uma ação a mais no turno, só para a ação Inventory.',
    },
    {
      id: 'visionary',
      nome: 'Visionary',
      maximo: 5,
      resumo:
        'Num Project, até SL × 100 zenit do custo de materiais saem de graça e você gera +SL de progresso por dia. Soma com outros personagens que tenham a Skill.',
    },
  ],
}
