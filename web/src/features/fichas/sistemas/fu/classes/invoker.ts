import type { ClasseFu } from './tipos'

/**
 * Invoker (Invocador; Atlas Natural Fantasy, p. 154–157). Nomes em inglês incertos (glossário). Os
 * mananciais (Wellsprings) e as invocações ficam em `../natural/`. "NP" é o SL da Skill na ficha.
 */
export const invoker: ClasseFu = {
  id: 'invoker',
  nome: 'Invocador',
  pagina: 154,
  livro: 'natural-fantasy',
  frase: 'Canaliza os mananciais elementais da cena em invocações baratas e fortes.',
  beneficios: { hpOuMp: 5 },
  skills: [
    {
      id: 'cascade',
      nome: 'Cascata',
      maximo: 5,
      resumo:
        'Depois que um aliado tira PV de um inimigo com dano adicional de uma invocação "Praga", faz um ataque livre contra ele com +NP no teste de Precisão; o dano é do tipo do aliado e as Pragas do alvo se dissipam.',
    },
    {
      id: 'expand-wellspring',
      nome: 'Expandir Manancial',
      maximo: 5,
      resumo:
        'Com arco, arma arcana, arremesso, luta, espada ou mangual: as invocações "Explosão" causam NP a mais e o dano extra das "Praga" sobe NP.',
    },
    {
      id: 'elemental-harmony',
      nome: 'Harmonia Elemental',
      maximo: 2,
      resumo:
        'Conversa com criaturas elementais. Ao restaurar PV com invocação ou feitiço, havendo um elemental na cena, restaura NP × 5 PV a mais.',
    },
    {
      id: 'invocation',
      nome: 'Invocação',
      maximo: 3,
      resumo:
        'Uma ação e 5 PM fazem uma invocação com um dos mananciais da cena. O NP decide o acesso: 1 = Explosão; 2 = Explosão e Praga; 3 = todas.',
    },
    {
      id: 'connected-invocations',
      nome: 'Invocações Conectadas',
      maximo: 3,
      resumo: 'Ao invocar, gasta até NP × 10 PM a mais: a cada 10 PM, mais um alvo que você vê.',
    },
  ],
}
