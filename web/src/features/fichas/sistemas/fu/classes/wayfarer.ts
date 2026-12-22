import type { ClasseFu } from './tipos'

export const wayfarer: ClasseFu = {
  id: 'wayfarer',
  nome: 'Andarilho',
  pagina: 176,
  frase: 'Vive pela estrada: explora, rastreia e aprende com cada lugar novo.',
  beneficios: { ip: 2 },
  skills: [
    {
      id: 'faithful-companion',
      nome: 'Companheiro Fiel',
      maximo: 5,
      resumo:
        'Cria com o grupo um companheiro (construto, elemental, fera ou planta, nível 5) que age quando você gasta sua ação. Ganha NP em testes de Precisão e de Magia; PV máximo = NP × o dado base de VIG dele + metade do seu nível. Com 0 PV, foge e volta na cena seguinte.',
    },
    {
      id: 'resourceful',
      nome: 'Prático',
      maximo: 4,
      resumo: 'Recupera NP PI depois de cada teste de viagem.',
    },
    {
      id: 'tavern-talk',
      nome: 'Papo de Taverna',
      maximo: 3,
      resumo:
        'Ao descansar numa estalagem ou taverna, faz NP perguntas ao mestre sobre a região e quem vive nela; as respostas são verdadeiras e você conta como as conseguiu.',
    },
    {
      id: 'treasure-hunter',
      nome: 'Caçador de Tesouros',
      maximo: 2,
      resumo:
        'Nas viagens pelo mapa, o grupo faz uma descoberta se tirar NP + 1 ou menos no teste de viagem (em vez de só 1).',
    },
    {
      id: 'well-traveled',
      nome: 'Viajante Experiente',
      maximo: 1,
      resumo:
        'O dado rolado nos testes de viagem cai um tamanho (mínimo d6). Não soma com outro personagem que tenha o mesmo poder.',
    },
  ],
}
