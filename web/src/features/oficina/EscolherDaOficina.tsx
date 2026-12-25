import { useState } from 'react'
import { AbasDoCard } from '@/features/fichas/componentes/campos'
import type { LevarDaOficina } from '@/lib/api/oficina'
import type { useDaOficina } from './daOficina'
import { tipoDoItem } from './filtros'

/** Marcar o que vai da oficina para a campanha: as minhas criações numa aba, as salvas na outra. */
export function EscolherDaOficina({
  opcoes,
  escolhidas,
  aoMudar,
}: {
  opcoes: NonNullable<ReturnType<typeof useDaOficina>>
  escolhidas: LevarDaOficina
  aoMudar: (l: LevarDaOficina) => void
}) {
  const [aba, setAba] = useState<keyof LevarDaOficina>(opcoes.items.length ? 'items' : 'saves')
  const lista = opcoes[aba]
  const marcadas = escolhidas[aba]
  const todas = lista.length > 0 && lista.every((i) => marcadas.includes(i.id))
  const mudar = (ids: string[]) => aoMudar({ ...escolhidas, [aba]: ids })
  const rotulo = (texto: string, n: number) => (n ? `${texto} (${n})` : texto)

  return (
    <div className="flex flex-col gap-3">
      <AbasDoCard
        rotulo="De onde levar"
        opcoes={[
          { id: 'items', rotulo: rotulo('Suas criações', opcoes.items.length) },
          { id: 'saves', rotulo: rotulo('Da comunidade', opcoes.saves.length) },
        ]}
        valor={aba}
        aoMudar={setAba}
      />
      {lista.length ? (
        <>
          <ul className="of-escolher">
            {lista.map((i) => (
              <li key={i.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={marcadas.includes(i.id)}
                    onChange={(e) =>
                      mudar(
                        e.target.checked
                          ? [...marcadas, i.id]
                          : marcadas.filter((id) => id !== i.id),
                      )
                    }
                  />
                  <span>
                    <b className="font-semibold">{i.name}</b>{' '}
                    <span className="text-[15px] text-muted-foreground">
                      {tipoDoItem(i)?.textos.plural}
                      {'savedAt' in i && i.author && ` · de ${i.author.name}`}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {lista.length > 1 && (
            <button
              type="button"
              className="bj-link self-start"
              onClick={() => mudar(todas ? [] : lista.map((i) => i.id))}
            >
              {todas ? 'Desmarcar todas' : 'Marcar todas'}
            </button>
          )}
        </>
      ) : (
        <p className="m-0 text-muted-foreground">
          {aba === 'items'
            ? 'Você ainda não criou nada para este sistema.'
            : 'Você ainda não salvou nada deste sistema.'}
        </p>
      )}
    </div>
  )
}
