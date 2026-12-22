import { CRIATURAS_1 } from './criaturas1'
import { F, M, npc, R, type GrupoDeNpc } from './modelo'

const lanterna = CRIATURAS_1.find((c) => c.id === 'lanterna-arcana')!
const peixeEspinho = CRIATURAS_1.find((c) => c.id === 'peixe-espinho')!

/** Os Exemplos de Chefes do livro básico (p. 312–317), prontos para criar na campanha. */
export const CHEFES: GrupoDeNpc[] = [
  {
    id: 'angela',
    nome: 'Ângela',
    tipo: 'boss',
    vilao: 'minor',
    nivel: 20,
    desc: 'Piromante e maga das trevas, cofundadora de uma organização que rouba tomos raros. Elite, vilã menor, cercada por duas lanternas arcanas. Vem com o relógio "Do pó viemos".',
    membros: [
      {
        papel: 'Chefe',
        modelo: npc({
          id: 'angela',
          nome: 'Ângela',
          nivel: 20,
          especie: 'humanoid',
          posto: 'elite',
          desc: 'Conjuradora habilidosa, orgulhosa e impiedosa; destrói as provas se não tiver saída.',
          tracos: 'ambiciosa, arrogante, erudita, impiedosa',
          atr: [8, 8, 8, 10],
          pv: 160,
          pm: 80,
          inic: 8,
          def: '+1',
          dm: '+2',
          af: 'RE:d,f VU:i',
          equip: 'Férula e vestes de sábio.',
          vilao: 'minor',
          atq: [
            M('Férula', 'ins wlp', 2, 7, 'physical'),
            R(
              'Dardo de Fogo',
              'ins wlp',
              2,
              10,
              'fire',
              'O alvo fica fraco. Atinge a Defesa Mágica.',
            ),
          ],
          fei: [
            F(
              'Drenar Vigor',
              'ins wlp',
              3,
              10,
              'Uma criatura',
              'Instantânea',
              20,
              'dark',
              'Ela recupera PV iguais à metade dos PV que o alvo perdeu.',
            ),
            F(
              'Névoa Sombria',
              'ins wlp',
              3,
              10,
              'Uma criatura',
              'Instantânea',
              null,
              '',
              'O alvo fica atordoado e fraco.',
            ),
            F(
              'Ignis',
              'ins wlp',
              3,
              10,
              'Até três criaturas',
              'Instantânea',
              20,
              'fire',
              'Oportunidade: os alvos atingidos ficam abalados.',
              true,
            ),
          ],
          reg: [
            [
              'Vulnerabilidade a gelo',
              'Troca por um efeito único: no fim de cada rodada, se houver menos de três lanternas, surge uma nova.',
            ],
            [
              'Do Pó Viemos',
              'Ao entrar em crise pela primeira vez, canaliza a magia para destruir o laboratório: relógio de 6 seções que avança 1 no início de cada turno dela. Reduzir o relógio a 0 e derrotar ou expulsar Ângela preserva as provas.',
            ],
          ],
        }),
      },
      {
        papel: 'Lanterna',
        quantidade: 2,
        modelo: {
          ...lanterna,
          id: 'lanterna-de-angela',
          nome: 'Lanterna Arcana de Ângela',
          atr: [8, 8, 6, 10],
          reg: [
            [
              'Explosão de Mana',
              'Ao chegar a 0 PV, estilhaça-se: todas as outras criaturas em cena (aliadas ou inimigas) recuperam 10 PM. Substitui a Transferência de Mana.',
            ],
          ],
        },
      },
    ],
    relogios: [{ nome: 'Do pó viemos', tipo: 'threat', secoes: 6, visivel: true }],
  },
  {
    id: 'tubarao-espinho',
    nome: 'Tubarão-Espinho',
    tipo: 'boss',
    vilao: 'none',
    nivel: 10,
    desc: 'Peixe-espinho gigante: campeão que substitui três soldados, mergulha para ficar imune a ataques e é imune a gelo.',
    membros: [
      {
        papel: 'Campeão',
        modelo: {
          ...peixeEspinho,
          id: 'tubarao-espinho',
          nome: 'Tubarão-Espinho',
          posto: 'champion',
          substitui: 3,
          desc: 'Grande peixe voador numa batalha marítima direta.',
          tracos: ['agressivo', 'atento', 'pele grossa', 'rápido'],
          atr: [10, 10, 6, 6],
          pv: 150,
          pm: 80,
          inic: 17,
          af: 'VU:b RE:d,f,t IM:i',
          atq: [
            M('Mergulho de Espinhos', 'dex dex', 1, 10, 'physical'),
            R('Jato Oceânico', 'dex ins', 1, 5, 'ice', 'O alvo fica lento.'),
          ],
          reg: [
            [
              'Mergulho Profundo',
              'Ação Única: mergulha e não pode ser alvo de ataques (feitiços e outros efeitos ainda podem). Dura até o início do próximo turno dele ou até perder PV.',
            ],
            ['Efeito de Crise', 'Em crise, o Jato Oceânico ganha multi (2).'],
            ['Voo', 'Veja o poder Voo do livro (p. 309).'],
          ],
        },
      },
    ],
  },
]
