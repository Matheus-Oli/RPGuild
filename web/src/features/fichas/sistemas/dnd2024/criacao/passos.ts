import type { OpcoesDeRegras } from '@/lib/api/campanhas'
import type { RegistroDoConteudo } from '@/lib/api/conteudo'
import { erroDoNome } from '../../../useCriarFicha'
import type { CriadosPeloMestre } from '../criadosPeloMestre'
import { ATRIBUTOS, type DadosDnd2024 } from '../dados'
import type { Numeros } from '../motor'
import { completa, type EscolhaAtiva, type PassoDaEscolha } from './escolhas'
import { baseDosAtributos, PONTOS_DA_COMPRA, pontosGastos, type EstadoDaCriacao } from './estado'
import { opcoesDeEquipamento, type RegistrosDaCriacao } from './montar'

/** Os passos do assistente (12.1) e o que falta em cada um para liberar o "Próximo". */

export type IdDoPasso =
  | 'classe'
  | 'antecedente'
  | 'especie'
  | 'atributos'
  | 'equipamento'
  | 'magias'
  | 'detalhes'
  | 'resumo'

export const PASSOS: { id: IdDoPasso; titulo: string }[] = [
  { id: 'classe', titulo: 'Classe' },
  { id: 'antecedente', titulo: 'Antecedente' },
  { id: 'especie', titulo: 'Espécie' },
  { id: 'atributos', titulo: 'Atributos' },
  { id: 'equipamento', titulo: 'Equipamento' },
  { id: 'magias', titulo: 'Magias' },
  { id: 'detalhes', titulo: 'Detalhes' },
  { id: 'resumo', titulo: 'Resumo' },
]

/** O que cada passo recebe do assistente. */
export interface PropsDoPasso {
  estado: EstadoDaCriacao
  mudar: (mudanca: Partial<EstadoDaCriacao>) => void
  mudarEscolha: (chave: string, valores: string[]) => void
  regs: RegistrosDaCriacao
  ativas: EscolhaAtiva[]
  /** Os números do motor na ficha montada até aqui (undefined: carregando o catálogo). */
  numeros: Numeros | undefined
  ficha: DadosDnd2024
  campanhaId: string
  mestre: boolean
  /** As criações do mestre (null: a campanha não usa homebrew). */
  doMestre: CriadosPeloMestre | null
  /** As regras da mesa da campanha (rolar atributos). */
  opcoes: OpcoesDeRegras
  listas: {
    classes: RegistroDoConteudo<'class'>[] | undefined
    antecedentes: RegistroDoConteudo<'background'>[] | undefined
    especies: RegistroDoConteudo<'species'>[] | undefined
    subespecies: RegistroDoConteudo<'subspecies'>[]
    idiomas: RegistroDoConteudo<'language'>[] | undefined
    tendencias: RegistroDoConteudo<'alignment'>[] | undefined
  }
}

const pendentesDoPasso = (e: EstadoDaCriacao, ativas: EscolhaAtiva[], passo: PassoDaEscolha) =>
  ativas
    .filter((a) => a.passo === passo && !completa(e, a))
    .map((a) => `${a.escolha.label} (${a.dono})`)

/** O que falta no passo (vazio: pode seguir). */
export function pendencias(id: IdDoPasso, p: PropsDoPasso): string[] {
  const { estado: e, regs, ativas } = p
  switch (id) {
    case 'classe':
      if (!regs.classe) return ['Escolha uma classe.']
      return pendentesDoPasso(e, ativas, 'classe')
    case 'antecedente': {
      if (!regs.antecedente) return ['Escolha um antecedente.']
      const falta: string[] = []
      if (e.modoDosAumentos === 'doisUm' && (!e.mais2 || !e.mais1 || e.mais2 === e.mais1))
        falta.push('Escolha o atributo do +2 e o do +1.')
      return [...falta, ...pendentesDoPasso(e, ativas, 'antecedente')]
    }
    case 'especie': {
      if (!regs.especie) return ['Escolha uma espécie.']
      const falta: string[] = []
      if (regs.especie.data.subspecies?.length && !regs.subespecie)
        falta.push(`Escolha: ${regs.especie.data.subspeciesLabel ?? 'subespécie'}.`)
      if (e.idiomas.length !== 2) falta.push('Escolha 2 idiomas.')
      return [...falta, ...pendentesDoPasso(e, ativas, 'especie')]
    }
    case 'atributos': {
      if (e.metodo === 'rolled' && !e.rolados) return ['Role os atributos.']
      const base = baseDosAtributos(e)
      if (ATRIBUTOS.some((a) => base[a] === null)) return ['Defina os seis atributos.']
      if (e.metodo === 'pointBuy' && pontosGastos(base) > PONTOS_DA_COMPRA)
        return [`Use no máximo ${PONTOS_DA_COMPRA} pontos.`]
      return []
    }
    case 'equipamento': {
      const falta = (
        dono: 'class' | 'background',
        opcao: string,
        r: { data: { startingEquipment?: unknown[] } } | null,
      ) =>
        (opcoesDeEquipamento(r).find((o) => o.option === opcao)?.items ?? []).some(
          (item, i) => 'choiceOf' in item && !e.itensEscolhidos[`${dono}:${i}`],
        )
      return falta('class', e.equipamentoDaClasse, regs.classe) ||
        falta('background', e.equipamentoDoAntecedente, regs.antecedente)
        ? ['Escolha os itens que faltam.']
        : []
    }
    case 'magias':
      return pendentesDoPasso(e, ativas, 'magias')
    case 'detalhes': {
      const erro = erroDoNome(e.nome)
      return erro ? [erro] : []
    }
    case 'resumo':
      return p.numeros?.doCatalogo ? [] : ['Calculando a ficha…']
  }
}
