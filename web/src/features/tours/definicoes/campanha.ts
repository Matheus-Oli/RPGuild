import { esperar, seletorDoAlvo } from '../dom'
import type { PassoDoTour, Tour } from '../tipos'

/** Abre a seção se ela estiver recolhida (o título abre e fecha a seção). */
function abrirSecao(alvo: string): () => Promise<void> {
  return async () => {
    const secao = document.querySelector(seletorDoAlvo(alvo))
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

const menuDaCampanha = (texto: string): PassoDoTour => ({
  alvo: 'campanha-menu',
  titulo: 'Seções da campanha',
  texto,
})

/** Campanha vista pelo mestre. O menu lateral não existe no celular: esse passo é pulado lá. */
export const tourDaCampanhaDoMestre: Tour = {
  id: 'campaign_gm',
  version: 2,
  steps: [
    menuDaCampanha(
      'Pule direto para qualquer parte: jogadores, visão geral, sessões, fichas, documentos, rolagens e configurações.',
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
    {
      alvo: 'bandeja',
      titulo: 'Bandeja da mesa',
      texto:
        'Rolagens compartilhadas. Como mestre, você escolhe o modo da mesa, pede testes aos jogadores e pode rolar oculto.',
    },
  ],
}

/** Campanha vista pelo jogador. */
export const tourDaCampanhaDoJogador: Tour = {
  id: 'campaign_player',
  version: 2,
  steps: [
    menuDaCampanha('Pule direto para qualquer parte da campanha por aqui.'),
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
    {
      alvo: 'bandeja',
      titulo: 'Bandeja da mesa',
      texto: 'Abra para rolar junto com a mesa. O mestre também pode pedir testes por aqui.',
    },
    {
      alvo: 'bandeja',
      titulo: 'Pedido do mestre',
      texto:
        'Quando o mestre pede um teste, aparece "O mestre pediu" no topo da bandeja, com um botão para rolar. Ele vale mesmo com a mesa em "Só quando pedido" ou pausada.',
    },
  ],
}
