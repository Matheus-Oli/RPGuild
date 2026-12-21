import { useState } from 'react'
import { useAlvosDeEstudo } from '@/lib/api/fichas'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import { Revelado } from '../EstudoRevelado'
import { slTotal } from '../motor'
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

/** Estudar um NPC em cena (livro, p. 70 e 319): INS + INS, e o resultado libera a ficha por faixas. */
export function Estudar() {
  const { ficha, dados } = useFu()
  const { podeRolar, rolar } = useRolarNaFicha()
  const alvos = useAlvosDeEstudo(ficha.campaignId, true)
  const [guardado, setGuardado] = useState<Guardado>(() => ler(ficha.id))
  const lista = alvos.data ?? []
  const acessorio = dados.inventory.items.find((i) => i.id === dados.equipment.accessory)
  const omnidex = acessorio?.rare?.example === 'omnidex'
  const licao = slTotal(dados, 'painful-lessons')
  const estudar = async (a: (typeof lista)[number], licaoDolorosa = false) => {
    const r = await rolar(estudoDeNpc(dados, a.id, a.name, { licaoDolorosa }))
    if (!r) return
    const novo = { ...guardado, [a.id]: { epoch: a.epoch, rolagemId: r.id } }
    setGuardado(novo)
    localStorage.setItem(chaveDoArmazem(ficha.id), JSON.stringify(novo))
  }
  if (!lista.length) return <span className="fx-pq">Nenhum NPC em cena para estudar agora.</span>
  return (
    <ul className="fu-acoes">
      {omnidex && (
        <li className="fx-pq">Omnidex equipado: 12 ou menos vale 13 (menos a falha crítica).</li>
      )}
      {lista.map((a) => {
        const g = guardado[a.id]
        const jaEstudou = g !== undefined && g.epoch === a.epoch
        return (
          <li key={a.id} className="fu-acao">
            <b>{a.name}</b>
            {g && <Revelado campanhaId={ficha.campaignId} rolagemId={g.rolagemId} />}
            {podeRolar && (
              <div className="fx-row">
                <button
                  type="button"
                  className="fu-botao self-start"
                  disabled={jaEstudou}
                  title={
                    jaEstudou ? 'Já estudado (só de novo se o NPC mudar ou escalonar)' : undefined
                  }
                  onClick={() => void estudar(a)}
                >
                  {jaEstudou ? 'Estudado' : g ? 'Estudar de novo' : 'Estudar (AST + AST)'}
                </button>
                {licao > 0 && !jaEstudou && (
                  <button
                    type="button"
                    className="fu-botao self-start"
                    title="Lição Dolorosa: quando esta criatura faz você perder PV, estude-a na hora."
                    onClick={() => void estudar(a, true)}
                  >
                    Me feriu: Lição Dolorosa (+{licao})
                  </button>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
