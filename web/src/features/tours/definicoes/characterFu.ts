import { irAteOAlvo, irParaAPrimeiraAba } from '../dom'
import type { PassoDoTour, Tour } from '../tipos'

const ID = 'character_fu'
/** Suba junto nas duas fichas: as duas usam o mesmo id na API. */
const VERSAO = 1

/** Os passos do fim, iguais na ficha do PJ e na do NPC. */
const comuns = (editar: PassoDoTour): PassoDoTour[] => [
  editar,
  {
    alvo: 'ficha-organizar',
    titulo: 'Organizar ficha',
    texto:
      'Organizar ficha deixa você arrastar, redimensionar e recolher os cards. No celular, você muda a ordem dos blocos de cada aba.',
  },
  {
    alvo: 'ficha-dica',
    titulo: 'Ficou com dúvida? Toque no i',
    texto: 'Cada card tem um ícone de informação que explica as regras em linguagem simples.',
    preparar: irParaAPrimeiraAba,
  },
  {
    alvo: 'bandeja',
    titulo: 'Bandeja da mesa',
    texto:
      'Abre o pote compartilhado da mesa: o que você rola aparece para todos, e é nela que chegam os pedidos de Check do mestre, com a Difficulty Level, a Iniciativa e os alvos. No computador, ela é uma janela: arraste pelo título para mover, pelas bordas para mudar o tamanho, ou maximize com o botão ou dois cliques no título.',
    textoNoCelular:
      'Abre o pote compartilhado da mesa: o que você rola aparece para todos, e é nela que chegam os pedidos de Check do mestre.',
  },
  {
    alvo: 'janela-campanha',
    titulo: 'Documentos e mapa',
    texto:
      'Consulte e edite os documentos e o mapa da campanha sem sair da ficha. No computador, ela é uma janela: arraste pelo título para mover, pelas bordas para mudar o tamanho, ou maximize com o botão ou dois cliques no título.',
    textoNoCelular: 'Consulte e edite os documentos e o mapa da campanha sem sair da ficha.',
  },
]

const medidas: PassoDoTour = {
  alvo: 'fu-medidas',
  titulo: 'HP e MP',
  texto:
    'Digite um número e use os botões para tirar ou devolver. Com o HP na metade do máximo ou menos, o personagem entra em Crisis e os lembretes das Skills de Crisis aparecem aqui.',
  preparar: irAteOAlvo('fu-medidas'),
}

const conflito: PassoDoTour = {
  alvo: 'fu-conflito',
  titulo: 'Conflito',
  texto:
    'Em "Tomar dano", escolha o tipo: a afinidade (Vulnerable, Resistant, Immune, Absorb) e o Guard já entram na conta. Aqui também ficam os status que o efeito causa, o Surrender, o Sacrifice e o descanso.',
  preparar: irAteOAlvo('fu-conflito'),
}

const clocks: PassoDoTour = {
  alvo: 'fu-clocks',
  titulo: 'Clocks',
  texto:
    'Os Clocks da campanha, os mesmos em todas as fichas. O mestre cria e preenche as seções; todos veem mudar na hora.',
  preparar: irAteOAlvo('fu-clocks'),
}

const rolagens: PassoDoTour = {
  alvo: 'ficha-rolagens',
  titulo: 'Histórico e invocações',
  texto:
    'Aqui ficam as últimas rolagens, com o High Roll, o Critical Success e o Fumble. Na última, gaste 1 Fabula Point para invocar um Trait (rolar os dados de novo) ou um Bond (somar a força dele).',
  textoNoCelular:
    'Em Rolagens você vê as últimas rolagens e, na última, invoca um Trait ou um Bond com 1 Fabula Point.',
}

/**
 * Tour da ficha do Fabula Ultima. Separado do `character` (D&D) e do `character_coc`: quem já viu
 * um não perde o outro. Passos sem alvo na tela são pulados: o topo fixo só existe no celular; o
 * lápis e as rolagens, só para quem edita a ficha; os Feitiços, só com uma classe que os ensina.
 */
export const tourDaFichaDoFu: Tour = {
  id: ID,
  version: VERSAO,
  steps: [
    {
      alvo: 'fu-atributos',
      titulo: 'Atributos',
      texto:
        'Dexterity, Insight, Might e Willpower, cada um com um dado de d6 a d12. Os status baixam o dado atual; os máximos de HP e MP saem do dado base.',
      preparar: irAteOAlvo('fu-atributos'),
    },
    {
      alvo: 'fu-checks',
      titulo: 'Checks',
      texto:
        'Escolha os dois atributos e role, ou use um dos Checks frequentes. A Difficulty Level vem do mestre; dois dados iguais de 6 para cima são Critical Success, e dois 1 são Fumble (com 1 Fabula Point de consolo).',
      preparar: irAteOAlvo('fu-checks'),
    },
    rolagens,
    {
      alvo: 'ficha-pv',
      titulo: 'Sempre à vista',
      texto: 'No topo ficam o HP, o MP, o IP e os Fabula Points.',
    },
    medidas,
    {
      alvo: 'fu-bonds',
      titulo: 'Bonds',
      texto:
        'Até seis laços, cada um com até três emoções. A força do Bond é o número de emoções: é o que ele soma no Check quando você o invoca.',
      preparar: irAteOAlvo('fu-bonds'),
    },
    {
      alvo: 'fu-classes',
      titulo: 'Classes e subir de nível',
      texto:
        'As classes com as Skills e o SL de cada uma. Com 10 XP, "Subir de nível" põe o nível numa classe e escolhe a Skill; a classe dominada no nível 10 dá uma Heroic Skill. As Skills que mudam números já entram nas contas da ficha.',
      preparar: irAteOAlvo('fu-classes'),
    },
    {
      alvo: 'fu-equipamento',
      titulo: 'Equipamento',
      texto:
        'Compre da lista ou crie itens, equipe nas mãos, na armadura e no acessório. Defense, Magic Defense e Initiative mudam sozinhas; os ataques ficam no card Ataques.',
      preparar: irAteOAlvo('fu-equipamento'),
    },
    {
      alvo: 'fu-feiticos',
      titulo: 'Feitiços',
      texto:
        'Os feitiços que as classes ensinam. "Lançar" desconta o MP e, no feitiço ofensivo, rola o Magic Check contra a Magic Defense dos alvos.',
      preparar: irAteOAlvo('fu-feiticos'),
    },
    conflito,
    clocks,
    ...comuns({
      alvo: 'ficha-editar',
      titulo: 'Editar personagem',
      texto: 'No lápis você muda o nome e os outros dados do personagem.',
    }),
  ],
}

/**
 * O mesmo tour na ficha de NPC e Villain (só o mestre a vê): os cards dela no lugar dos do PJ. Ver
 * um conta como ver o outro.
 */
export const tourDoNpcDoFu: Tour = {
  id: ID,
  version: VERSAO,
  steps: [
    {
      alvo: 'fu-npc',
      titulo: 'Ficha do NPC',
      texto:
        'Nível, espécie, Rank, atributos, ataques, feitiços e poderes. HP, MP, Defense e Initiative saem das contas do livro. Para começar pronto, use o Bestiário na seção Fichas da campanha.',
      preparar: irAteOAlvo('fu-npc'),
    },
    {
      alvo: 'fu-vilao',
      titulo: 'Villain e Ultima Points',
      texto:
        'Escolha o tipo de Villain (menor, maior ou supremo) para dar 5, 10 ou 15 Ultima Points, que não recarregam. Com eles, o Villain evoca os Traits na última rolagem, foge ou se recupera.',
      preparar: irAteOAlvo('fu-vilao'),
    },
    {
      alvo: 'fu-acoes-npc',
      titulo: 'Ataques e feitiços',
      texto:
        'Atacar rola o Accuracy Check com os dados do NPC; Lançar rola o Magic Check e desconta o MP.',
      preparar: irAteOAlvo('fu-acoes-npc'),
    },
    medidas,
    conflito,
    clocks,
    ...comuns({
      alvo: 'ficha-editar',
      titulo: 'Editar NPC',
      texto: 'No lápis você muda o nome do NPC.',
    }),
  ],
}
