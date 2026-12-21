import type { ClasseFu } from './tipos'

export const orator: ClasseFu = {
  id: 'orator',
  nome: 'Orador',
  pagina: 216,
  frase: 'Lê emoções e junta aliados: suas palavras erguem reinos ou derrubam nações.',
  beneficios: { mp: 5 },
  skills: [
    {
      id: 'unexpected-ally',
      nome: 'Aliado Inesperado',
      maximo: 1,
      resumo:
        'Com uma ação e 1 Ponto de Fabula, uma criatura não hostil que entende você passa a ajudar, se tratada com respeito e com pedidos razoáveis.',
    },
    {
      id: 'condemn',
      nome: 'Condenar',
      maximo: 4,
      resumo:
        'Com uma ação e 5 PM, teste oposto de AST + VON (+NP) contra um inimigo que entende você: se vencer, ele perde NP × 10 PM, fica abalado ou atordoado (você escolhe) e toda fonte causa +NP de dano nele até o seu próximo turno.',
    },
    {
      id: 'my-trust-in-you',
      nome: 'Confio em Você',
      maximo: 2,
      resumo:
        'Quando outro PJ que ouve você faz um teste, você gasta 1 Ponto de Fabula para invocar um Traço ou Laço dele; se você tem Laço com ele, ele ainda recupera NP × 10 PM.',
    },
    {
      id: 'encourage',
      nome: 'Encorajar',
      maximo: 6,
      resumo:
        'Com uma ação e 5 PM, um aliado que entende você recupera NP × 5 PV e escolhe um atributo, que sobe um tamanho de dado até o começo do seu próximo turno (até d12).',
    },
    {
      id: 'persuasive',
      nome: 'Persuasivo',
      maximo: 2,
      resumo:
        'Ao passar num teste que enche ou apaga um relógio usando charme, diplomacia, mentira ou intimidação, gasta até NP × 20 PM: cada 20 PM mexe uma seção a mais.',
    },
  ],
}
