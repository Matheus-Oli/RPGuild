import { Hammer } from 'lucide-react'
import type { DefinicaoDeSistema } from '../tipos'
import { dadosIniciais, lerDados, VERSAO, type DadosFu } from './dados'
import { EmConstrucao, TopoDoCelular } from './EmConstrucao'

const DICAS = {
  emConstrucao:
    'A ficha de Fabula Ultima ainda está sendo feita. Os cards de verdade aparecem aqui conforme os passos forem entrando.',
}

/** Fabula Ultima: a definição que a página da ficha usa quando a campanha é `fu` (placeholder). */
export const fu: DefinicaoDeSistema<DadosFu> = {
  slug: 'fu',
  nome: 'Fabula Ultima',
  versao: VERSAO,
  lerDados,
  dadosIniciais,
  cards: [
    {
      id: 'em-construcao',
      titulo: 'Em construção',
      dica: DICAS.emConstrucao,
      icone: Hammer,
      Componente: EmConstrucao,
      minimo: { w: 4, h: 4 },
      recolhivel: false,
    },
  ],
  layoutPadrao: [{ i: 'em-construcao', x: 0, y: 0, w: 12, h: 5 }],
  abas: [{ id: 'ficha', rotulo: 'Ficha', cards: ['em-construcao'] }],
  TopoDoCelular,
  resumo: () => 'Fabula Ultima',
  testes: () => [],
  calculos: {},
  dicas: DICAS,
}
