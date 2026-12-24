import { esperar, esperarAlvo } from '../dom'
import type { Tour } from '../tipos'
import { baixarFicha } from './comuns'

/** No celular, vai para a aba com esse nome (no PC não há abas: não faz nada). */
async function irParaAba(rotulo: string) {
  const abas = document.querySelectorAll<HTMLElement>('[data-tour="ficha-abas"] [role="tab"]')
  const aba = [...abas].find((a) => a.textContent?.trim() === rotulo)
  if (!aba || aba.getAttribute('aria-selected') === 'true') return
  aba.click()
  await esperar(80)
}

/** No celular, vai para a primeira aba (é nela que estão os atributos e o "i" do passo das dicas). */
async function irParaAPrimeiraAba() {
  const aba = document.querySelector<HTMLElement>('[data-tour="ficha-abas"] [role="tab"]')
  if (!aba || aba.getAttribute('aria-selected') === 'true') return
  aba.click()
  await esperar(80)
}

/** No celular, os dadinhos estão na aba Ações (ataques) ou, sem ataques, na Magias. */
async function irParaODadinho() {
  await irParaAba('Ações')
  if (await esperarAlvo('ficha-dadinho', 300)) return
  await irParaAba('Magias')
}

/**
 * Tour da Ficha (também a de NPC). Na de um jogador vista pelo mestre não há o lápis nem os números
 * clicáveis: esses passos são pulados. No celular, o PV é o topo fixo da ficha e o painel ROLAGENS
 * é o botão flutuante "Rolagens".
 */
export const tourDaFicha: Tour = {
  id: 'character',
  version: 3,
  steps: [
    {
      alvo: 'ficha-rolar',
      titulo: 'Rolar clicando nos números',
      texto:
        'Clique no modificador de um atributo, de uma perícia ou de uma salvaguarda, ou na iniciativa, para rolar o dado. O resultado aparece na tela.',
      preparar: irParaAPrimeiraAba,
    },
    {
      alvo: 'ficha-dadinho',
      titulo: 'Dadinho nos ataques e magias',
      texto:
        'Nos ataques e nas magias, clicar no número edita o valor. Quem rola é o dadinho ao lado do acerto e do dano.',
      preparar: irParaODadinho,
    },
    {
      alvo: 'ficha-rolagens',
      titulo: 'Histórico e vantagem/desvantagem',
      texto:
        'Aqui ficam as últimas rolagens da ficha (no celular, é o botão Rolagens). Antes de um d20, escolha Vantagem ou Desvantagem; vale para uma rolagem e volta para Normal.',
    },
    {
      alvo: 'ficha-pv',
      titulo: 'Pontos de vida',
      texto: 'Digite o valor e use Dano ou Cura. PV temporários são gastos primeiro.',
    },
    {
      alvo: 'ficha-editar',
      titulo: 'Editar personagem',
      texto: 'No lápis você muda nome, espécie, classe e antecedente, e sobe ou desce de nível.',
    },
    {
      alvo: 'ficha-organizar',
      titulo: 'Organizar ficha',
      texto:
        'Organizar ficha deixa você arrastar, redimensionar e recolher os cards. No celular, você muda a ordem dos blocos de cada aba.',
    },
    baixarFicha(3),
    {
      alvo: 'ficha-dica',
      titulo: 'Ficou com dúvida? Toque no i',
      texto: 'Cada card tem um ícone de informação que explica os termos em linguagem simples.',
      preparar: irParaAPrimeiraAba,
    },
    {
      alvo: 'bandeja',
      titulo: 'Bandeja da mesa',
      texto:
        'Abre o pote compartilhado da mesa: o que você rola aparece para todos que estiverem com a bandeja aberta. No computador, ela é uma janela: arraste pelo título para mover, pelas bordas para mudar o tamanho, ou maximize com o botão ou dois cliques no título.',
      textoNoCelular:
        'Abre o pote compartilhado da mesa: o que você rola aparece para todos que estiverem com a bandeja aberta.',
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
