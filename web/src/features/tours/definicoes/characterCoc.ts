import { acharAlvo, esperar, esperarAlvo, estaVisivel } from '../dom'
import type { Tour } from '../tipos'

const abasDoCelular = () => [
  ...document.querySelectorAll<HTMLElement>('[data-tour="ficha-abas"] [role="tab"]'),
]

/**
 * No celular, troca de aba até o alvo aparecer (as abas do investigador e as da ficha simplificada
 * de NPC são outras). No PC não há abas: não faz nada. Sem o alvo em nenhuma aba, o passo é pulado.
 */
const irAteOAlvo = (alvo: string) => async () => {
  if (estaVisivel(acharAlvo(alvo))) return
  for (const aba of abasDoCelular()) {
    if (aba.getAttribute('aria-selected') !== 'true') {
      aba.click()
      await esperar(80)
    }
    if (await esperarAlvo(alvo, 250)) return
  }
}

/** No celular, volta para a primeira aba (é nela que está o "i" do passo das dicas). */
async function irParaAPrimeiraAba() {
  const aba = abasDoCelular()[0]
  if (!aba || aba.getAttribute('aria-selected') === 'true') return
  aba.click()
  await esperar(80)
}

const ID = 'character_coc'
/** Suba junto nas duas fichas: as duas usam o mesmo id na API. */
const VERSAO = 1

/**
 * Tour da ficha do investigador no Call of Cthulhu. Separado do `character` (D&D): quem já viu um
 * não perde o outro. Passos sem alvo na tela são pulados: o aviso da fase de desenvolvimento só
 * existe com a fase aberta pelo mestre; o topo fixo, só no celular; o lápis e as rolagens, só para
 * quem edita a ficha.
 */
export const tourDaFichaDoCoc: Tour = {
  id: ID,
  version: VERSAO,
  steps: [
    {
      alvo: 'coc-caracteristicas',
      titulo: 'Características',
      texto:
        'Clique na sigla (FOR, DES, POD…) para rolar 1D100 contra o valor. Os números menores são a metade e um quinto: o que você precisa tirar num teste Difícil ou Extremo.',
      preparar: irAteOAlvo('coc-caracteristicas'),
    },
    {
      alvo: 'coc-pericias',
      titulo: 'Perícias',
      texto:
        'O dadinho no fim da linha rola a perícia. Ao passar num teste, a marca de melhoria fica acesa sozinha: na fase de desenvolvimento, as perícias marcadas podem subir. Use a busca para achar uma perícia rápido.',
      alto: true,
      preparar: irAteOAlvo('coc-pericias'),
    },
    {
      alvo: 'coc-fase',
      titulo: 'Fase de desenvolvimento',
      texto:
        'O mestre abriu a fase de desenvolvimento. Clique em "Fazer a fase" para rolar as perícias marcadas: as que subirem ganham 1D10.',
      preparar: irAteOAlvo('coc-fase'),
    },
    {
      alvo: 'ficha-rolagens',
      titulo: 'Bônus, penalidade e histórico',
      texto:
        'Antes de rolar, escolha dados de bônus (+1, +2) ou de penalidade (−1, −2); vale para uma rolagem e volta para Normal. Aqui ficam as últimas rolagens com o nível de sucesso, e na última aparecem Forçar e Gastar Sorte.',
      textoNoCelular:
        'Em Rolagens você escolhe dados de bônus ou de penalidade antes de rolar e vê as últimas rolagens com o nível de sucesso, além de Forçar e Gastar Sorte na última.',
    },
    {
      alvo: 'ficha-pv',
      titulo: 'Sempre à vista',
      texto:
        'No topo ficam os Pontos de vida, a Sanidade, a Sorte e os Pontos de magia. Toque na Sorte para rolar um teste de Sorte.',
    },
    {
      alvo: 'coc-pv',
      titulo: 'Pontos de vida',
      texto:
        'Digite o dano ou a cura e confirme; a armadura já é descontada. Lesão grave, morrendo e estabilizado aparecem aqui com o teste que cada um pede, e os cuidados (Primeiros Socorros, Medicina e recuperação) ficam embaixo.',
      preparar: irAteOAlvo('coc-pv'),
    },
    {
      alvo: 'coc-sanidade',
      titulo: 'Sanidade',
      texto:
        'Digite a perda (ex.: 1/1D6) e role o TESTE DE SAN: o servidor rola o lado certo e desconta. A perda de hoje e o "Novo dia" controlam a insanidade, e "Recuperar entre sessões" traz a autoajuda, a psicoterapia e a recompensa.',
      preparar: irAteOAlvo('coc-sanidade'),
    },
    {
      alvo: 'coc-armas',
      titulo: 'Armas e armadura',
      texto:
        'Escolha armas da lista pronta ou crie as suas. Clique na chance (o alvo com %) para atacar e no dadinho para o dano; a munição desconta sozinha e a pane aparece quando a rolagem chega ao número da arma.',
      preparar: irAteOAlvo('coc-armas'),
    },
    {
      alvo: 'coc-magias',
      titulo: 'Magias',
      texto:
        'Adicione feitiços da lista ou escreva os seus. CONJURAR paga os Pontos de magia, a Sanidade e o POD; sem PM suficiente, a diferença sai dos Pontos de vida.',
      preparar: irAteOAlvo('coc-magias'),
    },
    {
      alvo: 'ficha-editar',
      titulo: 'Editar investigador',
      texto: 'No lápis você muda o nome, a ocupação, a idade e os outros dados do investigador.',
    },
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
        'Abre o pote compartilhado da mesa: o que você rola aparece para todos, e é nela que chegam os pedidos de teste do mestre, com a dificuldade. No computador, ela é uma janela: arraste pelo título para mover, pelas bordas para mudar o tamanho, ou maximize com o botão ou dois cliques no título.',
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
  ],
}

/**
 * O mesmo tour na ficha simplificada de NPC e criatura (só o mestre a vê): os cards dela no lugar
 * de características, perícias e Sanidade. Ver um conta como ver o outro.
 */
export const tourDaCriaturaDoCoc: Tour = {
  id: ID,
  version: VERSAO,
  steps: [
    {
      alvo: 'coc-criatura',
      titulo: 'Ficha simplificada',
      texto:
        'Características, PV, PM, movimento, armadura e Esquivar do NPC ou da criatura, tudo editável. Esconda as características que ela não tem.',
      preparar: irAteOAlvo('coc-criatura'),
    },
    {
      alvo: 'coc-pv',
      titulo: 'Pontos de vida',
      texto:
        'Digite o dano ou a cura e confirme; a armadura já é descontada. Lesão grave, morrendo e estabilizado aparecem aqui com o teste que cada um pede, e os cuidados (Primeiros Socorros, Medicina e recuperação) ficam embaixo.',
      preparar: irAteOAlvo('coc-pv'),
    },
    {
      alvo: 'coc-horror',
      titulo: 'Perda de Sanidade ao ver',
      texto:
        'Escreva a perda (ex.: 0/1D6) e use PEDIR TESTE DE SAN: a bandeja abre com o pedido pronto para os investigadores.',
      preparar: irAteOAlvo('coc-horror'),
    },
    {
      alvo: 'coc-armas',
      titulo: 'Armas e armadura',
      texto:
        'Escolha armas da lista pronta ou crie as suas. Clique na chance (o alvo com %) para atacar e no dadinho para o dano; a munição desconta sozinha e a pane aparece quando a rolagem chega ao número da arma.',
      preparar: irAteOAlvo('coc-armas'),
    },
    {
      alvo: 'coc-magias',
      titulo: 'Magias',
      texto:
        'Adicione feitiços da lista ou escreva os seus. CONJURAR paga os Pontos de magia, a Sanidade e o POD; sem PM suficiente, a diferença sai dos Pontos de vida.',
      preparar: irAteOAlvo('coc-magias'),
    },
    {
      alvo: 'ficha-rolagens',
      titulo: 'Bônus, penalidade e histórico',
      texto:
        'Antes de rolar, escolha dados de bônus (+1, +2) ou de penalidade (−1, −2); vale para uma rolagem e volta para Normal. Aqui ficam as últimas rolagens com o nível de sucesso, e na última aparecem Forçar e Gastar Sorte.',
      textoNoCelular:
        'Em Rolagens você escolhe dados de bônus ou de penalidade antes de rolar e vê as últimas rolagens com o nível de sucesso, além de Forçar e Gastar Sorte na última.',
    },
    {
      alvo: 'ficha-editar',
      titulo: 'Editar NPC',
      texto: 'No lápis você muda o nome do NPC ou da criatura.',
    },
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
        'Abre o pote compartilhado da mesa: o que você rola aparece para todos, e é nela que chegam os pedidos de teste do mestre, com a dificuldade. No computador, ela é uma janela: arraste pelo título para mover, pelas bordas para mudar o tamanho, ou maximize com o botão ou dois cliques no título.',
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
  ],
}
