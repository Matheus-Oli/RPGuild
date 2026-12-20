import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { buscarEstudo } from '@/lib/api/rolagens'
import { useAlvosDeEstudo } from '@/lib/api/fichas'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import { NOME_DA_ESPECIE, NOME_DO_POSTO, type EspecieDeNpc } from '../npc/modelo'
import { sigla } from '../resumoDoItem'
import { estudoDeNpc } from '../testes'
import { useFu } from '../useFu'

/** O que cada estudo guardou neste aparelho: a rolagem e a época do NPC (para não estudar duas vezes). */
type Guardado = Record<string, { epoch: number; rolagemId: string }>

const chaveDoArmazem = (fichaId: string) => `rpguild:fu-estudo:${fichaId}`

function ler(fichaId: string): Guardado {
  try {
    return JSON.parse(localStorage.getItem(chaveDoArmazem(fichaId)) ?? '{}') as Guardado
  } catch {
    return {}
  }
}

function Revelado({ campanhaId, rolagemId }: { campanhaId: string; rolagemId: string }) {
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
            Defense {e.defense} · M.Def {e.magicDefense} ·{' '}
            {e.attributes &&
              Object.entries(e.attributes)
                .map(([a, d]) => `${sigla(a as 'dex')} d${d}`)
                .join(' · ')}
          </li>
          {!!e.traits?.some((t) => t.trim()) && (
            <li>Traços: {e.traits.filter(Boolean).join(' · ')}</li>
          )}
          {e.affinities && Object.keys(e.affinities).length > 0 && (
            <li>
              Afinidades:{' '}
              {Object.entries(e.affinities)
                .map(([t, a]) => `${t}: ${a}`)
                .join(' · ')}
            </li>
          )}
        </>
      )}
      {e.tier >= 3 && (
        <>
          {e.attacks?.map((a) => (
            <li key={a.name}>
              Ataque {a.name}: dano {a.damage} {a.damageType}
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

/** Estudar um NPC em cena (livro, p. 70 e 319): INS + INS, e o resultado libera a ficha por faixas. */
export function Estudar() {
  const { ficha, dados } = useFu()
  const { podeRolar, rolar } = useRolarNaFicha()
  const alvos = useAlvosDeEstudo(ficha.campaignId, true)
  const [guardado, setGuardado] = useState<Guardado>(() => ler(ficha.id))
  const lista = alvos.data ?? []
  const acessorio = dados.inventory.items.find((i) => i.id === dados.equipment.accessory)
  const omnidex = acessorio?.rare?.example === 'omnidex'
  if (!lista.length) return <span className="fx-pq">Nenhum NPC em cena para estudar agora.</span>
  return (
    <ul className="fu-acoes">
      {omnidex && (
        <li className="fx-pq">Omnidex equipado: 12 ou menos vale 13 (menos o Fumble).</li>
      )}
      {lista.map((a) => {
        const g = guardado[a.id]
        const jaEstudou = g !== undefined && g.epoch === a.epoch
        return (
          <li key={a.id} className="fu-acao">
            <b>{a.name}</b>
            {g && <Revelado campanhaId={ficha.campaignId} rolagemId={g.rolagemId} />}
            {podeRolar && (
              <button
                type="button"
                className="fu-botao self-start"
                disabled={jaEstudou}
                title={
                  jaEstudou ? 'Já estudado (só de novo se o NPC mudar ou escalonar)' : undefined
                }
                onClick={async () => {
                  const r = await rolar(estudoDeNpc(dados, a.id, a.name))
                  if (!r) return
                  const novo = { ...guardado, [a.id]: { epoch: a.epoch, rolagemId: r.id } }
                  setGuardado(novo)
                  localStorage.setItem(chaveDoArmazem(ficha.id), JSON.stringify(novo))
                }}
              >
                {jaEstudou ? 'Estudado' : g ? 'Estudar de novo' : 'Estudar (INS + INS)'}
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
