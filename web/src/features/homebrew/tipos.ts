import type { Criacao, TipoDeCriacao } from '@/lib/api/homebrew'

export const TIPOS: TipoDeCriacao[] = ['weapon', 'spell', 'skill', 'item', 'occupation']

export const TEXTOS_DO_TIPO: Record<
  TipoDeCriacao,
  { plural: string; novo: string; editar: string; exemplo: string; vazio: string; comoUsar: string }
> = {
  weapon: {
    plural: 'Armas',
    novo: 'Nova arma',
    editar: 'Editar arma',
    exemplo: 'Ex.: Adaga cerimonial',
    vazio: 'Nenhuma arma criada ainda.',
    comoUsar: 'Para usar, abra sua ficha e procure "Da campanha" em Adicionar arma.',
  },
  spell: {
    plural: 'Magias',
    novo: 'Nova magia',
    editar: 'Editar magia',
    exemplo: 'Ex.: Chamar a névoa',
    vazio: 'Nenhuma magia criada ainda.',
    comoUsar: 'Para usar, abra sua ficha e procure "Da campanha" em Adicionar feitiço.',
  },
  skill: {
    plural: 'Perícias',
    novo: 'Nova perícia',
    editar: 'Editar perícia',
    exemplo: 'Ex.: Radioamadorismo',
    vazio: 'Nenhuma perícia criada ainda.',
    comoUsar: 'Para usar, abra sua ficha e procure "Da campanha" em Adicionar perícia.',
  },
  item: {
    plural: 'Itens',
    novo: 'Novo item',
    editar: 'Editar item',
    exemplo: 'Ex.: Lanterna a óleo',
    vazio: 'Nenhum item criado ainda.',
    comoUsar: 'Para usar, abra sua ficha e escolha em Adicionar item da campanha.',
  },
  occupation: {
    plural: 'Ocupações',
    novo: 'Nova ocupação',
    editar: 'Editar ocupação',
    exemplo: 'Ex.: Faroleiro',
    vazio: 'Nenhuma ocupação criada ainda.',
    comoUsar: 'Para usar, escolha a aba "Criadas pelo mestre" na ocupação ao criar um personagem.',
  },
}

/** Os erros do formulário, pelo nome do campo. */
export type Erros = Record<string, string | undefined>

/** Como um tipo é preenchido: o estado do formulário é só texto e escolhas; `montar` faz o `data`. */
export interface Formulario<F> {
  /** O formulário vazio ou o da criação que está sendo editada. */
  ler: (data: Record<string, unknown> | null) => F
  validar: (f: F) => Erros
  montar: (f: F, pericias: Criacao[]) => Record<string, unknown>
  Campos: (p: PropsDosCampos<F>) => React.ReactNode
}

export interface PropsDosCampos<F> {
  id: string
  f: F
  mudar: (r: Partial<F>) => void
  erros: Erros
  /** As perícias criadas nesta campanha. */
  pericias: Criacao[]
}

/** Um número inteiro digitado; vazio é null e o que não dá para ler é NaN. */
export function lerInteiro(texto: string): number | null {
  const t = texto.trim()
  if (!t) return null
  return /^\d+$/.test(t) ? Number(t) : NaN
}

export const foraDaFaixa = (n: number | null, min: number, max: number) =>
  n !== null && !(n >= min && n <= max)
