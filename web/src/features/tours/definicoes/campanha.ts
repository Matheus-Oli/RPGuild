import { pedirSecao, type IdDaSecao } from '@/features/campanhas/pagina/secoes'
import { esperar } from '../dom'
import type { PassoDoTour, Tour } from '../tipos'
import { chamadaDeVoz } from './comuns'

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
  // O menu mudou de lugar na versão 4.
  desde: 4,
})

/** A voz e o texto ficam na mesma área; com o chat de texto desligado, o segundo é pulado. */
const chat: PassoDoTour[] = [
  { ...chamadaDeVoz, preparar: irParaSecao('chat'), desde: 5 },
  {
    alvo: 'conversa-escrever',
    titulo: 'Chat da mesa',
    texto:
      'Escreva para todos da campanha. No + você manda foto, rolagem, ficha ou documento e abre a votação do melhor dia da próxima sessão.',
    preparar: irParaSecao('chat'),
    desde: 5,
  },
]

const mapaMental = (texto: string): PassoDoTour => ({
  ...secao('mapas-mentais', 'Mapa mental', texto),
  desde: 5,
})

/** Fica no alto do menu lateral, que só existe no computador. Volta para a Mesa. */
const modoSessao = (texto: string): PassoDoTour => ({
  alvo: 'campanha-modo-sessao',
  titulo: 'Modo sessão',
  texto,
  soNoPc: true,
  preparar: irParaSecao('visao'),
  desde: 5,
})

/** Campanha vista pelo mestre. */
const tourDaCampanhaDoMestre: Tour = {
  id: 'campaign_gm',
  version: 5,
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
    {
      ...secao(
        'jogadores',
        'Jogadores',
        'Quem está na mesa. Clique em um jogador para ver os detalhes, ou convide alguém novo: um amigo do site ou qualquer pessoa, por link.',
      ),
      desde: 5,
    },
    secao(
      'fichas',
      'Fichas dos NPCs',
      'As fichas dos seus NPCs ficam aqui. Crie uma nova quando precisar.',
    ),
    ...chat,
    {
      ...secao(
        'documentos',
        'Documentos',
        'Diário, anotações e materiais da campanha, num lugar só. Dá para importar arquivos do Word ou Markdown e, com o documento aberto, baixar.',
      ),
      desde: 5,
    },
    mapaMental(
      'Ligue pessoas, lugares e pistas num mapa que a mesa toda edita. Você liga e desliga esta seção em Configurações.',
    ),
    {
      ...secao(
        'musicas',
        'Música',
        'Envie músicas ou cole links do YouTube: elas tocam para a mesa toda ao mesmo tempo. Cada um ajusta o próprio volume no botão de som do menu do site.',
      ),
      desde: 5,
    },
    modoSessao(
      'Na hora de jogar, abra tudo numa tela só: o grupo, o mapa, a bandeja, a música, o chat e os documentos.',
    ),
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

/** Campanha vista pelo jogador, com os mapas mentais ligados pelo mestre. */
const tourDaCampanhaDoJogador: Tour = {
  id: 'campaign_player',
  version: 5,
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
    ...chat,
    {
      ...secao(
        'documentos',
        'Documentos',
        'Diário, anotações e materiais que a mesa compartilha. Dá para importar arquivos do Word ou Markdown e, com o documento aberto, baixar.',
      ),
      desde: 5,
    },
    mapaMental('Ligue pessoas, lugares e pistas num mapa que a mesa toda edita.'),
    {
      alvo: 'som',
      titulo: 'Música e volume',
      texto:
        'Quando o mestre põe uma música, ela toca para a mesa toda. Neste botão você vê o que está tocando e ajusta só o seu volume.',
      desde: 5,
    },
    modoSessao(
      'Na hora de jogar, abra tudo numa tela só: a sua ficha, o mapa, a bandeja, a música, o chat e os documentos.',
    ),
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

/** O mesmo tour com os mapas mentais desligados: para o jogador, a seção não existe. */
const tourDoJogadorSemMapasMentais: Tour = {
  ...tourDaCampanhaDoJogador,
  steps: tourDaCampanhaDoJogador.steps.filter((p) => p.alvo !== 'campanha-mapas-mentais'),
}

/**
 * Com o Homebrew ligado, um passo a mais depois das fichas. A versão sobe só aqui, para o passo não
 * reabrir o tour em quem não tem a seção: a próxima versão dos tours é a 7.
 */
const comHomebrew = (tour: Tour, texto: string): Tour => ({
  ...tour,
  version: 6,
  steps: tour.steps.flatMap((p) =>
    p.alvo === 'campanha-fichas' ? [p, { ...secao('homebrew', 'Homebrew', texto), desde: 6 }] : [p],
  ),
})

/** O que dá para criar em cada sistema, no meio da frase. */
const CRIACOES: Record<string, string> = {
  coc: 'armas, magias, perícias, itens e ocupações',
  dnd2024: 'armas, magias, itens, talentos, espécies e antecedentes',
  fu: 'equipamento, feitiços, poderes heroicos e classes',
}

// Prontos aqui fora: o tour precisa ser o mesmo objeto a cada desenho da página.
const COM_HOMEBREW = Object.fromEntries(
  Object.entries(CRIACOES).map(([sistema, criacoes]) => {
    const paraOJogador = `Aqui ficam as criações do mestre: ${criacoes}. Para usar, procure "Da campanha" nas listas de adicionar da sua ficha.`
    return [
      sistema,
      {
        mestre: comHomebrew(
          tourDaCampanhaDoMestre,
          `Crie ${criacoes} da sua mesa. Tudo nasce escondido: libere para os jogadores quando quiser, ou dê direto para a ficha de um deles.`,
        ),
        jogador: comHomebrew(tourDaCampanhaDoJogador, paraOJogador),
        jogadorSemMapas: comHomebrew(tourDoJogadorSemMapasMentais, paraOJogador),
      },
    ]
  }),
)

/** O tour da página da campanha para quem está vendo, com as seções que ela tem. */
export function tourDaCampanha(tem: {
  mestre: boolean
  mapasMentais: boolean
  /** O sistema da campanha, quando ela tem a seção Homebrew. */
  homebrew: string | null
}) {
  const com = tem.homebrew ? COM_HOMEBREW[tem.homebrew] : undefined
  if (tem.mestre) return com?.mestre ?? tourDaCampanhaDoMestre
  if (tem.mapasMentais) return com?.jogador ?? tourDaCampanhaDoJogador
  return com?.jogadorSemMapas ?? tourDoJogadorSemMapasMentais
}
