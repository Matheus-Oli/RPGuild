import type { ClasseFu } from './tipos'

export const tinkerer: ClasseFu = {
  id: 'tinkerer',
  nome: 'Inventor',
  pagina: 206,
  frase: 'Inventor sonhador que desafia as regras com poções, infusões e tecnomagia.',
  beneficios: { ip: 2, projects: true },
  skills: [
    {
      id: 'potion-rain',
      nome: 'Chuva de Poções',
      maximo: 2,
      resumo:
        'Uma poção que restaura PV e/ou PM de uma criatura pode atingir até NP criaturas a mais, restaurando metade em cada uma.',
    },
    {
      id: 'gadgets',
      nome: 'Engenhocas',
      maximo: 5,
      resumo:
        'O primeiro NP dá os benefícios básicos de um tipo de invenção: Alquimia, Infusões ou Tecnomagia. Cada NP a mais dá o básico de outro tipo, ou o avançado, ou o superior de um que você já tem.',
    },
    {
      id: 'secret-formula',
      nome: 'Fórmula Secreta',
      maximo: 5,
      resumo:
        'Poções e magisferas que restauram PV ou PM restauram NP × 5 a mais; Fragmentos elementais, magisferas e poções que causam dano causam +NP.',
    },
    {
      id: 'emergency-item',
      nome: 'Item Emergencial',
      maximo: 1,
      resumo:
        'Uma vez por conflito, em crise, ganha uma ação a mais no turno, só para a ação Inventário.',
    },
    {
      id: 'visionary',
      nome: 'Visionário',
      maximo: 5,
      resumo:
        'Num projeto, até NP × 100 zênites do custo de materiais saem de graça e você gera +NP de progresso por dia. Soma com outros personagens que tenham o poder.',
    },
  ],
}
