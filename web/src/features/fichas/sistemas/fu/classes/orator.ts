import type { ClasseFu } from './tipos'

export const orator: ClasseFu = {
  id: 'orator',
  nome: 'Orator',
  pagina: 216,
  frase: 'Lê emoções e junta aliados: suas palavras erguem reinos ou derrubam nações.',
  beneficios: { mp: 5 },
  skills: [
    {
      id: 'unexpected-ally',
      nome: 'Unexpected Ally',
      maximo: 1,
      resumo:
        'Com uma ação e 1 Fabula Point, uma criatura não hostil que entende você passa a ajudar, se tratada com respeito e com pedidos razoáveis.',
    },
    {
      id: 'condemn',
      nome: 'Condemn',
      maximo: 4,
      resumo:
        'Com uma ação e 5 MP, Opposed Check de INS + WLP (+SL) contra um inimigo que entende você: se vencer, ele perde SL × 10 MP, fica Shaken ou Dazed (você escolhe) e toda fonte causa +SL de dano nele até o seu próximo turno.',
    },
    {
      id: 'my-trust-in-you',
      nome: 'My Trust In You',
      maximo: 2,
      resumo:
        'Quando outro PJ que ouve você faz um Check, você gasta 1 Fabula Point para invocar um Trait ou Bond dele; se você tem Bond com ele, ele ainda recupera SL × 10 MP.',
    },
    {
      id: 'encourage',
      nome: 'Encourage',
      maximo: 6,
      resumo:
        'Com uma ação e 5 MP, um aliado que entende você recupera SL × 5 HP e escolhe um atributo, que sobe um tamanho de dado até o começo do seu próximo turno (até d12).',
    },
    {
      id: 'persuasive',
      nome: 'Persuasive',
      maximo: 2,
      resumo:
        'Ao passar num Check que enche ou apaga um Clock usando charme, diplomacia, mentira ou intimidação, gasta até SL × 20 MP: cada 20 MP mexe uma seção a mais.',
    },
  ],
}
