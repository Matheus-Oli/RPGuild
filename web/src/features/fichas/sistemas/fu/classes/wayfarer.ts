import type { ClasseFu } from './tipos'

export const wayfarer: ClasseFu = {
  id: 'wayfarer',
  nome: 'Wayfarer',
  pagina: 176,
  frase: 'Vive pela estrada: explora, rastreia e aprende com cada lugar novo.',
  beneficios: { ip: 2 },
  skills: [
    {
      id: 'faithful-companion',
      nome: 'Faithful Companion',
      maximo: 5,
      resumo:
        'Cria com o grupo um companheiro (construto, elemental, fera ou planta, nível 5) que age quando você gasta sua ação. Ganha SL em Accuracy e Magic Checks; HP máximo = SL × o dado base de MIG dele + metade do seu nível. Com 0 HP, foge e volta na cena seguinte.',
    },
    {
      id: 'resourceful',
      nome: 'Resourceful',
      maximo: 4,
      resumo: 'Recupera SL IP depois de cada Check de viagem.',
    },
    {
      id: 'tavern-talk',
      nome: 'Tavern Talk',
      maximo: 3,
      resumo:
        'Ao descansar numa estalagem ou taverna, faz SL perguntas ao mestre sobre a região e quem vive nela; as respostas são verdadeiras e você conta como as conseguiu.',
    },
    {
      id: 'treasure-hunter',
      nome: 'Treasure Hunter',
      maximo: 2,
      resumo:
        'Nas viagens pelo mapa, o grupo faz uma descoberta se tirar SL + 1 ou menos no Check de viagem (em vez de só 1).',
    },
    {
      id: 'well-traveled',
      nome: 'Well-Traveled',
      maximo: 1,
      resumo:
        'O dado rolado nos Checks de viagem cai um tamanho (mínimo d6). Não soma com outro personagem que tenha a mesma Skill.',
    },
  ],
}
