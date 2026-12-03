import { esperar } from '../dom'
import type { Tour } from '../tipos'

/** No celular, vai para a primeira aba da ficha (é nela que está o "i" do passo das dicas). */
async function irParaAPrimeiraAba() {
  const aba = document.querySelector<HTMLElement>('[data-tour="ficha-abas"] [role="tab"]')
  if (!aba || aba.getAttribute('aria-selected') === 'true') return
  aba.click()
  await esperar(80)
}

/**
 * Tour da Ficha (também a de NPC e a de um jogador vista pelo mestre, que não tem o lápis: esse
 * passo é pulado). No celular, o PV é o topo fixo da ficha.
 */
export const tourDaFicha: Tour = {
  id: 'character',
  version: 1,
  steps: [
    // Versão 2 (depois do módulo Rolagens): "Rolar é só clicar" (os números com borda rolam o
    // dado) e "Histórico e vantagem" (últimas rolagens e Vantagem / Desvantagem), antes dos PV.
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
    {
      alvo: 'ficha-dica',
      titulo: 'Ficou com dúvida? Toque no i',
      texto: 'Cada card tem um ícone de informação que explica os termos em linguagem simples.',
      preparar: irParaAPrimeiraAba,
    },
    // Versão 2: "Bandeja da mesa" (o pote compartilhado de rolagens), por último.
  ],
}
