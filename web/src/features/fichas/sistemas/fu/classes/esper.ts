import type { ClasseFu } from './tipos'

/**
 * Esper (Atlas Techno Fantasy, p. 150–153). Nomes em inglês incertos (glossário). Os Dons Psíquicos
 * e o Relógio Mental ficam em `../techno/dons.ts`. "SL" é o nível da Skill (o "NP" do livro).
 */
export const esper: ClasseFu = {
  id: 'esper',
  nome: 'Esper',
  pagina: 150,
  livro: 'techno-fantasy',
  frase:
    'Usa a rede de almas para ler mentes e reforçar o corpo, com dons que gastam MP em reação.',
  beneficios: { mp: 5 },
  skills: [
    {
      id: 'psychic-gifts',
      nome: 'Psychic Gifts',
      maximo: 5,
      resumo:
        'Cada nível dá um dom psíquico. Dons só se usam em reação ao evento deles, por 5 MP × as seções preenchidas do Relógio Mental (mínimo 5), um por evento; depois, o Relógio ganha 1 seção.',
    },
    {
      id: 'cognitive-focus',
      nome: 'Cognitive Focus',
      maximo: 5,
      resumo:
        'No início do turno em conflito, escolha um aliado que ouça você ou um inimigo que veja e esteja abalado, atordoado ou enfurecido: é o seu foco. Bônus de SL nos Checks para examiná-lo e nos testes de Precisão e Magia ofensivos contra ele; quando o faz recuperar HP ou MP, recupera SL × 2 a mais.',
    },
    {
      id: 'hypercognition',
      nome: 'Hypercognition',
      maximo: 5,
      resumo:
        'O custo total em MP dos seus feitiços e versos que têm o seu foco entre os alvos cai SL (SL × 2 se for o único alvo), até 0.',
    },
    {
      id: 'navigator',
      nome: 'Navigator',
      maximo: 1,
      resumo:
        'Telepatia com qualquer aliado consciente a até 1 dia de viagem. Faz Rituals de Ritualism e pode levar criaturas para dentro e fora da rede de almas, juntar informações e rastrear entidades nela.',
    },
    {
      id: 'psychokinesis',
      nome: 'Psychokinesis',
      maximo: 1,
      resumo:
        'No teste de Precisão, troca um dos atributos por WLP (como DEX + WLP no arco curto). Ataques corpo a corpo com espadas ou armas arcanas alcançam criaturas voadoras.',
    },
  ],
}
