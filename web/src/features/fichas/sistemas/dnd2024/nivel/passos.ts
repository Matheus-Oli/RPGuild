import type { OpcoesDeRegras } from '@/lib/api/campanhas'
import type { RegistroDoConteudo } from '@/lib/api/conteudo'
import { completa, type EscolhaAtiva, type PassoDaEscolha } from '../criacao/escolhas'
import type { ExtrasDasOpcoes } from '../criacao/opcoes'
import type { DadosDnd2024 } from '../dados'
import type { Numeros } from '../motor'
import { talentosEscolhidos, type RegistrosDoNivel } from './escolhas'
import { chaveDoAumento, type EstadoDoNivel } from './estado'
import { aumentosDoTalento } from './montar'

/** Os passos do "Subir de nível" (só os que o nível novo pede) e o que falta em cada um. */

export type IdDoPassoDoNivel =
  'classe' | 'pv' | 'caracteristicas' | 'talentos' | 'magias' | 'resumo'

export const PASSOS_DO_NIVEL: { id: IdDoPassoDoNivel; titulo: string }[] = [
  { id: 'classe', titulo: 'Classe' },
  { id: 'pv', titulo: 'Pontos de vida' },
  { id: 'caracteristicas', titulo: 'Características' },
  { id: 'talentos', titulo: 'Talentos' },
  { id: 'magias', titulo: 'Magias' },
  { id: 'resumo', titulo: 'Resumo' },
]

export interface PropsDoPassoDoNivel {
  d: DadosDnd2024
  estado: EstadoDoNivel
  mudar: (mudanca: Partial<EstadoDoNivel>) => void
  mudarEscolha: (chave: string, valores: string[]) => void
  regs: RegistrosDoNivel
  ativas: EscolhaAtiva[]
  /** Os números da ficha como está. */
  antes: Numeros
  /** Os do motor na ficha com o nível novo (undefined: carregando o catálogo). */
  depois: Numeros | undefined
  fichaDepois: DadosDnd2024 | null
  classes: RegistroDoConteudo<'class'>[] | undefined
  subclasses: RegistroDoConteudo<'subclass'>[]
  /** O que a escolha não oferece de novo (o que a ficha já tem). */
  excluir: (a: EscolhaAtiva) => string[]
  extras: (a: EscolhaAtiva) => ExtrasDasOpcoes
  campanhaId: string
  /** As regras da mesa da campanha (rolar o PV). */
  opcoes: OpcoesDeRegras
  /** O XP que a tabela `characterAdvancement` pede para o nível total novo. */
  xpDoNivel: number | undefined
  /** Falta escolher a subclasse neste nível. */
  pedeSubclasse: boolean
}

const pendentes = (p: PropsDoPassoDoNivel, passo: PassoDaEscolha) =>
  p.ativas
    .filter((a) => a.passo === passo && !completa(p.estado, a))
    .map((a) => `${a.escolha.label} (${a.dono})`)

/** Os aumentos de atributo dos talentos escolhidos que ainda não foram marcados. */
function aumentosPendentes(p: PropsDoPassoDoNivel) {
  return talentosEscolhidos(p.ativas, p.estado).flatMap(({ ativa, slug }) => {
    const t = p.regs.talentos.get(slug)
    const info = t && aumentosDoTalento(t)
    if (!info) return []
    const feitos = p.estado.aumentos[chaveDoAumento(ativa.chave, slug)]?.length ?? 0
    return feitos === info.total ? [] : [`Aumentos de atributo (${t.name})`]
  })
}

export function pendenciasDoNivel(id: IdDoPassoDoNivel, p: PropsDoPassoDoNivel): string[] {
  switch (id) {
    case 'classe':
      return p.regs.classe ? [] : ['Escolha a classe.']
    case 'pv':
      return p.estado.pv === 'rolado' && p.estado.rolado === null ? ['Role o dado de vida.'] : []
    case 'caracteristicas':
      return [
        ...(p.pedeSubclasse && !p.regs.subclasse ? ['Escolha a subclasse.'] : []),
        ...pendentes(p, 'caracteristicas'),
      ]
    case 'talentos':
      return [...pendentes(p, 'talentos'), ...aumentosPendentes(p)]
    case 'magias':
      return pendentes(p, 'magias')
    case 'resumo':
      return p.depois?.doCatalogo ? [] : ['Calculando a ficha…']
  }
}
