import { NOME_DA_AFINIDADE } from './conflito'
import { useQuery } from '@tanstack/react-query'
import { buscarEstudo } from '@/lib/api/rolagens'
import type { Atributo } from './dados'
import { NOME_DA_ESPECIE, NOME_DO_POSTO, type EspecieDeNpc } from './npc/modelo'
import { NOME_DO_ATRIBUTO, nomeDoCodigo } from './textos'

/**
 * O que um Estudo (livro, p. 70 e 319) revelou da ficha do NPC, lido do servidor pela rolagem: usado no
 * card Estudar e na janela "O que descobri" do histórico de rolagens.
 */
export function Revelado({ campanhaId, rolagemId }: { campanhaId: string; rolagemId: string }) {
  const q = useQuery({
    queryKey: ['estudo', campanhaId, rolagemId],
    queryFn: () => buscarEstudo(campanhaId, rolagemId),
    staleTime: Infinity,
  })
  const e = q.data
  if (!e)
    return <span className="fx-pq">{q.isError ? 'Não deu para ler o estudo.' : 'Lendo…'}</span>
  if (e.tier === 0) return <span className="fx-pq">Você não descobriu nada de útil.</span>
  return (
    <ul className="fu-regras fx-pq">
      <li>
        {e.rank ? NOME_DO_POSTO[e.rank] : ''}
        {e.species ? ` · ${NOME_DA_ESPECIE[e.species as EspecieDeNpc] ?? e.species}` : ''} · PV{' '}
        {e.hpMax} · PM {e.mpMax}
      </li>
      {e.tier >= 2 && (
        <>
          <li>
            Defesa {e.defense} · M.Def {e.magicDefense} ·{' '}
            {e.attributes &&
              Object.entries(e.attributes)
                .map(([a, d]) => `${NOME_DO_ATRIBUTO[a as Atributo].sigla} d${d}`)
                .join(' · ')}
          </li>
          {!!e.traits?.some((t) => t.trim()) && (
            <li>Traços: {e.traits.filter(Boolean).join(' · ')}</li>
          )}
          {e.affinities && Object.keys(e.affinities).length > 0 && (
            <li>
              Afinidades:{' '}
              {Object.entries(e.affinities)
                .map(
                  ([t, a]) =>
                    `${nomeDoCodigo(t)}: ${NOME_DA_AFINIDADE[a as keyof typeof NOME_DA_AFINIDADE] ?? a}`,
                )
                .join(' · ')}
            </li>
          )}
        </>
      )}
      {e.tier >= 3 && (
        <>
          {e.attacks?.map((a) => (
            <li key={a.name}>
              Ataque {a.name}: dano {a.damage} {nomeDoCodigo(a.damageType ?? '')}
            </li>
          ))}
          {e.spells?.map((s) => (
            <li key={s.name}>
              Feitiço {s.name} ({s.cost} PM){s.effect ? `: ${s.effect}` : ''}
            </li>
          ))}
        </>
      )}
    </ul>
  )
}
