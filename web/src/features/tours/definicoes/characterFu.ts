import { irAteOAlvo, irParaAPrimeiraAba } from '../dom'
import type { PassoDoTour, Tour } from '../tipos'
import { baixarFicha } from './comuns'

const ID = 'character_fu'
/** Suba junto nas duas fichas: as duas usam o mesmo id na API. */
const VERSAO = 2

/** Os passos do fim, iguais na ficha do PJ e na do NPC. */
const comuns = (editar: PassoDoTour): PassoDoTour[] => [
  editar,
  {
    alvo: 'ficha-organizar',
    titulo: 'Organizar ficha',
    texto:
      'Organizar ficha deixa você arrastar, redimensionar e recolher os cards. No celular, você muda a ordem dos blocos de cada aba.',
  },
  baixarFicha(2),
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
      'Abre o pote compartilhado da mesa: o que você rola aparece para todos, e é nela que chegam os pedidos de teste do mestre, com o nível de dificuldade, a Iniciativa e os alvos. No computador, ela é uma janela: arraste pelo título para mover, pelas bordas para mudar o tamanho, ou maximize com o botão ou dois cliques no título.',
    textoNoCelular:
      'Abre o pote compartilhado da mesa: o que você rola aparece para todos, e é nela que chegam os pedidos de teste do mestre.',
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
  titulo: 'PV e PM',
  texto:
    'Digite um número e use os botões para tirar ou devolver. Com o PV na metade do máximo ou menos, o personagem entra em crise e os lembretes dos poderes de crise aparecem aqui.',
  preparar: irAteOAlvo('fu-medidas'),
}

const conflito: PassoDoTour = {
  alvo: 'fu-conflito',
  titulo: 'Conflito',
  texto:
    'Em "Tomar dano", escolha o tipo: a afinidade (Vulnerável, Resistente, Imune, Absorção) e a Guarda já entram na conta. Aqui também ficam as condições que o efeito causa, a rendição, o sacrifício e o descanso.',
  preparar: irAteOAlvo('fu-conflito'),
}

const clocks: PassoDoTour = {
  alvo: 'fu-clocks',
  titulo: 'Relógios',
  texto:
    'Os relógios da campanha, os mesmos em todas as fichas. O mestre cria e preenche as seções; todos veem mudar na hora. Eles também ficam sempre à vista, abaixo do painel Rolagens (no celular, no topo da ficha), e você pode recolher.',
  preparar: irAteOAlvo('fu-clocks'),
}

const rolagens: PassoDoTour = {
  alvo: 'ficha-rolagens',
  titulo: 'Histórico e invocações',
  texto:
    'Aqui ficam as últimas rolagens, com a rolagem alta, o sucesso crítico e a falha crítica. Na última, gaste 1 Ponto de Fabula para invocar um Traço (rolar os dados de novo) ou um Laço (somar a força dele).',
  textoNoCelular:
    'Em Rolagens você vê as últimas rolagens e, na última, invoca um Traço ou um Laço com 1 Ponto de Fabula.',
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
        'Destreza, Astúcia, Vigor e Vontade, cada um com um dado de d6 a d12. As condições baixam o dado atual; os máximos de PV e PM saem do dado base.',
      preparar: irAteOAlvo('fu-atributos'),
    },
    {
      alvo: 'fu-checks',
      titulo: 'Testes',
      texto:
        'Escolha os dois atributos e role, ou use um dos testes frequentes. O nível de dificuldade vem do mestre; dois dados iguais de 6 para cima são sucesso crítico, e dois 1 são falha crítica (com 1 Ponto de Fabula de consolo).',
      preparar: irAteOAlvo('fu-checks'),
    },
    rolagens,
    {
      alvo: 'ficha-pv',
      titulo: 'Sempre à vista',
      texto: 'No topo ficam o PV, o PM, o PI e os Pontos de Fabula.',
    },
    medidas,
    {
      alvo: 'fu-bonds',
      titulo: 'Laços',
      texto:
        'Até seis laços, cada um com até três emoções. A força do Laço é o número de emoções: é o que ele soma no teste quando você o invoca.',
      preparar: irAteOAlvo('fu-bonds'),
    },
    {
      alvo: 'fu-classes',
      titulo: 'Classes e subir de nível',
      texto:
        'As classes com os poderes e o NP de cada uma. Com 10 EXP, "Subir de nível" põe o nível numa classe e escolhe o poder; a classe dominada no nível 10 dá um poder heroico. Os poderes que mudam números já entram nas contas da ficha.',
      preparar: irAteOAlvo('fu-classes'),
    },
    {
      alvo: 'fu-equipamento',
      titulo: 'Equipamento',
      texto:
        'Compre da lista ou crie itens, equipe nas mãos, na armadura e no acessório. Defesa, Defesa Mágica e Iniciativa mudam sozinhas; os ataques ficam no card Ataques.',
      preparar: irAteOAlvo('fu-equipamento'),
    },
    {
      alvo: 'fu-feiticos',
      titulo: 'Feitiços',
      texto:
        'Os feitiços que as classes ensinam. "Lançar" desconta o PM e, no feitiço ofensivo, rola o teste de Magia contra a Defesa Mágica dos alvos.',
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
        'Nível, espécie, patente, atributos, ataques, feitiços e poderes. PV, PM, Defesa e Iniciativa saem das contas do livro. Para começar pronto, use o Bestiário na seção Fichas da campanha.',
      preparar: irAteOAlvo('fu-npc'),
    },
    {
      alvo: 'fu-vilao',
      titulo: 'Vilão e Pontos de Ultima',
      texto:
        'Escolha o tipo de vilão (menor, maior ou supremo) para dar 5, 10 ou 15 Pontos de Ultima, que não recarregam. Com eles, o vilão evoca os Traços na última rolagem, foge ou se recupera.',
      preparar: irAteOAlvo('fu-vilao'),
    },
    {
      alvo: 'fu-acoes-npc',
      titulo: 'Ataques e feitiços',
      texto:
        'Atacar rola o teste de Precisão com os dados do NPC; Lançar rola o teste de Magia e desconta o PM.',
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
