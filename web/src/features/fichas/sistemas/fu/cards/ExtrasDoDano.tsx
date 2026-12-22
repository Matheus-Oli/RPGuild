import { useState } from 'react'
import type { TipoDeDano } from '@/lib/api/rolagens'
import { Escolha } from '@/components/comum/Escolha'
import { SECOES_DO_RELOGIO_MENTAL } from '../dados'
import { atualDa, perder } from '../regras'
import { custoDoDom, danoDoDom, DONS, TIPOS_DO_DOM } from '../techno/dons'
import { DANO_DA_ARPATIDA } from '../techno/terioformas'
import { deDano } from '../textos'
import { useFu } from '../useFu'

/**
 * O que soma no dano de um ataque ou feitiço ofensivo, escolhido antes de rolar (passo B dos efeitos
 * automáticos):
 * - os dons de dano do Esper (Atmo, Foto, Gravito e Termocinese): +2 + as seções do Relógio Mental e
 *   o tipo trocado; o PM sai e o Relógio avança só se acertar;
 * - a terioforma Arpátida: +5 se algum alvo estiver em crise (na primeira vez no turno).
 */
export function useExtrasDoDano() {
  const { dados, mudarDados } = useFu()
  const [escolhaDoDom, setDom] = useState('')
  const [crise, setCrise] = useState(false)
  const secoes = dados.mentalClock
  const custo = custoDoDom(secoes)
  const podePagar = atualDa(dados, 'mp') >= custo
  const dons = dados.learned
    .filter((l) => l.kind === 'gift' && TIPOS_DO_DOM[l.catalog])
    .map((l) => l.catalog)
  const opcoes = dons.flatMap((id) =>
    TIPOS_DO_DOM[id].map((t) => ({
      valor: `${id}:${t}`,
      rotulo: `${DONS.find((x) => x.id === id)?.nome} (${deDano(t)})`,
      detalhe: `+${danoDoDom(secoes)} de dano · ${custo} PM`,
    })),
  )
  const [idDoDom, tipoDoDom] = podePagar && escolhaDoDom ? escolhaDoDom.split(':') : []
  const arpatida = dados.mutant.active.includes('arpatid')
  const extra = (idDoDom ? danoDoDom(secoes) : 0) + (arpatida && crise ? DANO_DA_ARPATIDA : 0)
  const tipo = (tipoDoDom as TipoDeDano | undefined) || undefined

  const controles =
    opcoes.length || arpatida ? (
      <div className="fx-row">
        {opcoes.length > 0 && (
          <>
            <Escolha
              rotulo="Dom no dano"
              compacta
              vazia="Sem dom"
              valor={podePagar ? escolhaDoDom : ''}
              opcoes={opcoes}
              aoMudar={setDom}
            />
            <span className="fx-pq">
              {podePagar
                ? `O dom custa ${custo} PM e avança o Relógio Mental; sai só se acertar.`
                : `Falta PM para um dom (${custo}).`}
            </span>
          </>
        )}
        {arpatida && (
          <label className="fu-marcar">
            <input type="checkbox" checked={crise} onChange={(e) => setCrise(e.target.checked)} />
            Algum alvo em crise (Arpátida: +{DANO_DA_ARPATIDA}, na primeira vez no turno)
          </label>
        )}
      </div>
    ) : null

  /** Depois de rolar: paga o dom se acertou e limpa as escolhas. Devolve o aviso (ou ''). */
  const depois = (acertou: boolean) => {
    setCrise(false)
    if (!idDoDom) return ''
    setDom('')
    if (!acertou) return ''
    mudarDados((d) => ({
      ...perder(d, 'mp', custo),
      mentalClock: Math.min(SECOES_DO_RELOGIO_MENTAL, d.mentalClock + 1),
    }))
    const nome = DONS.find((x) => x.id === idDoDom)?.nome
    return `${nome} (−${custo} PM, o Relógio Mental avançou): +${danoDoDom(secoes)} de dano ${deDano(tipo ?? 'physical')}.`
  }

  return { controles, extra, tipo, depois }
}
