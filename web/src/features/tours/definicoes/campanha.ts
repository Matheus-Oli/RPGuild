import { pedirSecao, type IdDaSecao } from '@/features/campanhas/pagina/secoes'
import { esperar } from '../dom'
import type { PassoDoTour, Tour } from '../tipos'

/** Um passo que destaca uma seção da página da campanha, na área do menu em que ela estiver. */
function secao(id: IdDaSecao, titulo: string, texto: string): PassoDoTour {
  return { alvo: `campanha-${id}`, titulo, texto, alto: true, preparar: irParaSecao(id) }
}

/** Troca de área, se precisar, e abre a seção; espera ela abrir e a rolagem assentar. */
function irParaSecao(id: IdDaSecao): () => Promise<void> {
  return async () => {
    pedirSecao(id)
    await esperar(350)
  }
}

/** A engrenagem do banner: Configurações (mestre) ou Sair da campanha (jogador). */
const engrenagem = (titulo: string, texto: string): PassoDoTour => ({
  alvo: 'campanha-engrenagem',
  titulo,
  texto,
  // Volta para a Mesa, para o tour não terminar na última seção visitada.
  preparar: irParaSecao('visao'),
})

/** O menu lateral (PC) ou a barra de baixo (celular): o `data-tour` é o mesmo nas duas. */
const menuDaCampanha = (texto: string, textoNoCelular: string): PassoDoTour => ({
  alvo: 'campanha-menu',
  titulo: 'Seções da campanha',
  texto,
  textoNoCelular,
})

/** Campanha vista pelo mestre. */
export const tourDaCampanhaDoMestre: Tour = {
  id: 'campaign_gm',
  version: 4,
  steps: [
    menuDaCampanha(
      'Tudo da campanha está neste menu. Mesa e Grupo abrem mais opções: clique de novo para esconder. O botão no alto recolhe o menu e deixa só os ícones.',
      'Tudo da campanha está nesta barra. Mesa e Grupo abrem uma lista com mais opções.',
    ),
    secao(
      'visao',
      'Onde paramos',
      'Resumo da última sessão e o que aconteceu de novo na campanha.',
    ),
    secao('sessoes', 'Sessões', 'Marque a próxima sessão e acompanhe quem confirmou presença.'),
    secao(
      'jogadores',
      'Jogadores',
      'Quem está na mesa. Clique em um jogador para ver os detalhes ou convide alguém novo.',
    ),
    secao(
      'fichas',
      'Fichas dos NPCs',
      'As fichas dos seus NPCs ficam aqui. Crie uma nova quando precisar.',
    ),
    secao('documentos', 'Documentos', 'Diário, anotações e materiais da campanha, num lugar só.'),
    engrenagem(
      'Configurações',
      'Nome, capa e banner, as seções que aparecem, as regras da mesa, os jogadores e excluir a campanha ficam aqui.',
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
  version: 4,
  steps: [
    menuDaCampanha(
      'Tudo da campanha está neste menu. Mesa e Grupo abrem mais opções: clique de novo para esconder. O botão no alto recolhe o menu e deixa só os ícones.',
      'Tudo da campanha está nesta barra. Mesa e Grupo abrem uma lista com mais opções.',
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
