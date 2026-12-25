import { useState } from 'react'
import { siglaDoSistema } from '@/features/campanhas/textos'
import { Pilulas } from '@/features/fichas/componentes/campos'
import { tiposDoSistema } from '@/features/homebrew/sistemas'
import type { TipoDeCriacao } from '@/lib/api/homebrew'

/** Os sistemas da oficina, na ordem das pílulas. */
export const SISTEMAS_DA_OFICINA = ['coc', 'dnd2024', 'fu']

export const nomeDoSistema = (slug: string) => siglaDoSistema({ slug, name: slug })

export const tipoDoItem = (i: { system: string; type: TipoDeCriacao }) =>
  tiposDoSistema(i.system).find((t) => t.tipo === i.type)

const comContagem = (rotulo: string, n: number) => (n ? `${rotulo} (${n})` : rotulo)

const TODOS = 'todos'

/**
 * As pílulas de sistema e de tipo de uma lista já pronta (as salvas, a oficina de alguém): só o que
 * tem alguma coisa, começando por tudo.
 */
export function useFiltroDaLista<T extends { system: string; type: TipoDeCriacao }>(itens: T[]) {
  const [sistema, setSistema] = useState(TODOS)
  const [tipo, setTipo] = useState<TipoDeCriacao | typeof TODOS>(TODOS)

  const sistemas = SISTEMAS_DA_OFICINA.filter((s) => itens.some((i) => i.system === s))
  // Com um sistema só, os tipos já aparecem.
  const atual = sistemas.length === 1 ? sistemas[0] : sistemas.includes(sistema) ? sistema : TODOS
  const doSistema = atual === TODOS ? itens : itens.filter((i) => i.system === atual)
  const tipos = tiposDoSistema(atual).filter((t) => doSistema.some((i) => i.type === t.tipo))
  const tipoAtual = tipos.some((t) => t.tipo === tipo) ? tipo : TODOS

  return {
    lista: tipoAtual === TODOS ? doSistema : doSistema.filter((i) => i.type === tipoAtual),
    pilulas: (
      <>
        {sistemas.length > 1 && (
          <Pilulas
            rotulo="Sistema"
            opcoes={[
              { id: TODOS, rotulo: 'Todos os sistemas' },
              ...sistemas.map((s) => ({
                id: s,
                rotulo: comContagem(nomeDoSistema(s), itens.filter((i) => i.system === s).length),
              })),
            ]}
            valor={atual}
            aoMudar={setSistema}
          />
        )}
        {tipos.length > 1 && (
          <Pilulas
            rotulo="Tipo de criação"
            opcoes={[
              { id: TODOS, rotulo: 'Tudo' },
              ...tipos.map((t) => ({
                id: t.tipo,
                rotulo: comContagem(
                  t.textos.plural,
                  doSistema.filter((i) => i.type === t.tipo).length,
                ),
              })),
            ]}
            valor={tipoAtual}
            aoMudar={setTipo}
          />
        )}
      </>
    ),
  }
}

/** A linha abaixo do nome: "D&D 2024 · Armas". */
export const sistemaETipo = (i: { system: string; type: TipoDeCriacao }) =>
  [nomeDoSistema(i.system), tipoDoItem(i)?.textos.plural].filter(Boolean).join(' · ')
