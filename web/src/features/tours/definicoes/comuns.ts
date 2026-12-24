import type { PassoDoTour } from '../tipos'

/** O botão Baixar das fichas, igual nos três sistemas; `desde` é a versão de cada tour. */
export const baixarFicha = (desde: number): PassoDoTour => ({
  alvo: 'ficha-baixar',
  titulo: 'Baixar a ficha',
  texto: 'Leve a ficha com você em PDF, Word ou Markdown.',
  desde,
})

/** O chat de voz, na campanha e em Mensagens (só nas conversas de campanha). */
export const chamadaDeVoz: PassoDoTour = {
  alvo: 'chamada-de-voz',
  titulo: 'Chamada de voz',
  texto:
    'Converse por voz com a mesa sem sair do site. Entre por aqui e continue navegando: a chamada vai junto. Clique em uma pessoa para mudar o volume dela só para você.',
}
