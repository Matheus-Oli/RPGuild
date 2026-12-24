import type { Tour } from '../tipos'
import { chamadaDeVoz } from './comuns'

/**
 * Tour de Mensagens, com uma conversa aberta. No celular a lista não está na tela com a conversa, e
 * só as conversas de campanha têm voz: esses passos são pulados.
 */
export const tourDeMensagens: Tour = {
  id: 'messages',
  version: 1,
  steps: [
    {
      alvo: 'mensagens-lista',
      titulo: 'Suas conversas',
      texto:
        'Amigos, grupos e o chat de cada campanha. Passe o mouse para ver o nome; a lupa busca uma conversa e o + cria um grupo.',
      alto: true,
      soNoPc: true,
    },
    chamadaDeVoz,
    {
      alvo: 'conversa-mensagens',
      titulo: 'Reagir e responder',
      texto:
        'Em cada mensagem você pode reagir, responder e, em Mais opções, copiar, fixar, editar ou apagar. Uma rolagem mandada aqui cai em 3D na bandeja de quem rolou: clique nela para ver de novo.',
    },
    {
      alvo: 'conversa-escrever',
      titulo: 'Mandar mais que texto',
      texto:
        'No + você manda foto, rolagem, ficha ou documento. No chat de uma campanha, ele também abre a votação do melhor dia da sessão. Em grupos e campanhas, use @ para chamar alguém.',
    },
    {
      alvo: 'conversa-cabecalho',
      titulo: 'Buscar e silenciar',
      texto:
        'A lupa acha uma mensagem antiga. Nos três pontos você silencia a conversa e abre este tour de novo.',
    },
  ],
}
