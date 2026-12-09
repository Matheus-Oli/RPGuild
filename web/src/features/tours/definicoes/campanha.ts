import { acharAlvo, esperar } from '../dom'
import type { PassoDoTour, Tour } from '../tipos'

/** Abre a seção se ela estiver recolhida (o título abre e fecha a seção). */
function abrirSecao(alvo: string): () => Promise<void> {
  return async () => {
    const secao = acharAlvo(alvo)
    const titulo = secao?.querySelector<HTMLElement>(
      ':scope > div:first-child button[aria-expanded="false"]',
    )
    if (!titulo) return
    titulo.click()
    await esperar(350)
  }
}

/** Um passo que destaca uma seção da página da campanha (o `data-tour` é `campanha-<seção>`). */
function secao(id: string, titulo: string, texto: string): PassoDoTour {
  const alvo = `campanha-${id}`
  return { alvo, titulo, texto, alto: true, preparar: abrirSecao(alvo) }
}

/** A engrenagem do banner: Configurações (mestre) ou Sair da campanha (jogador). */
const engrenagem = (titulo: string, texto: string): PassoDoTour => ({
  alvo: 'campanha-engrenagem',
  titulo,
  texto,
})

/** As abas das seções (PC) ou a barra de baixo (celular): o `data-tour` é o mesmo nas duas. */
const menuDaCampanha = (texto: string, textoNoCelular: string): PassoDoTour => ({
  alvo: 'campanha-menu',
  titulo: 'Seções da campanha',
  texto,
  textoNoCelular,
})

/** Campanha vista pelo mestre. */
export const tourDaCampanhaDoMestre: Tour = {
  id: 'campaign_gm',
  version: 3,
  steps: [
    menuDaCampanha(
      'Pule direto para qualquer parte: jogadores, visão geral, sessões, fichas, documentos e rolagens. As abas ficam no topo enquanto você rola, e dá para abrir ou recolher tudo no fim delas.',
      'Pule direto para os jogadores, as sessões, as fichas e os documentos por esta barra. A visão geral e as rolagens ficam na página, é só rolar.',
    ),
    secao(
      'jogadores',
      'Jogadores',
      'Quem está na mesa. Clique em um jogador para ver os detalhes ou convide alguém novo.',
    ),
    secao(
      'visao',
      'Onde paramos',
      'Resumo da última sessão e o que aconteceu de novo na campanha.',
    ),
    secao('sessoes', 'Sessões', 'Marque a próxima sessão e acompanhe quem confirmou presença.'),
    secao(
      'fichas',
      'Fichas dos NPCs',
      'As fichas dos seus NPCs ficam aqui. Crie uma nova quando precisar.',
    ),
    secao('documentos', 'Documentos', 'Diário, anotações e materiais da campanha, num lugar só.'),
    engrenagem(
      'Configurações',
      'Nome, descrição, capa e banner, regras da mesa, jogadores e excluir a campanha ficam aqui.',
    ),
    {
      alvo: 'bandeja',
      titulo: 'Bandeja da mesa',
      texto:
        'Rolagens compartilhadas. Como mestre, você escolhe o modo da mesa, pede testes aos jogadores e pode rolar oculto. No computador, ela é uma janela: arraste pelo título para mover, pelas bordas para mudar o tamanho, ou maximize com o botão ou dois cliques no título.',
      textoNoCelular:
        'Rolagens compartilhadas. Como mestre, você escolhe o modo da mesa, pede testes aos jogadores e pode rolar oculto.',
    },
  ],
}

/** Campanha vista pelo jogador. */
export const tourDaCampanhaDoJogador: Tour = {
  id: 'campaign_player',
  version: 3,
  steps: [
    menuDaCampanha(
      'Pule direto para qualquer parte da campanha por estas abas. Elas ficam no topo enquanto você rola.',
      'Pule direto para os jogadores, as sessões, as fichas e os documentos por esta barra.',
    ),
    secao(
      'visao',
      'Onde paramos',
      'Resumo da última sessão e o que aconteceu de novo na campanha.',
    ),
    secao(
      'sessoes',
      'Sessões e presença',
      'Veja a próxima sessão e quem vai. Para responder se você vai, talvez vá ou não vai, use a Agenda.',
    ),
    secao('fichas', 'Sua ficha', 'Sua ficha fica aqui. Ainda não tem? Crie uma em Nova ficha.'),
    secao('documentos', 'Documentos', 'Diário, anotações e materiais que a mesa compartilha.'),
    engrenagem('Sair da campanha', 'Para sair da mesa, peça aqui ao mestre.'),
    {
      alvo: 'bandeja',
      titulo: 'Bandeja da mesa',
      texto:
        'Abra para rolar junto com a mesa. O mestre também pode pedir testes por aqui. No computador, ela é uma janela: arraste pelo título para mover, pelas bordas para mudar o tamanho, ou maximize com o botão ou dois cliques no título.',
      textoNoCelular:
        'Abra para rolar junto com a mesa. O mestre também pode pedir testes por aqui.',
    },
    {
      alvo: 'bandeja',
      titulo: 'Pedido do mestre',
      texto:
        'Quando o mestre pede um teste, aparece "O mestre pediu" no topo da bandeja, com um botão para rolar. Ele vale mesmo com a mesa em "Só quando pedido" ou pausada.',
    },
  ],
}
