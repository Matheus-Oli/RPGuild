import { useState } from 'react'
import { CampoNumerico } from '../../../componentes/campos'
import { useEdicao } from '../../../componentes/edicao'
import { EdicaoDoMestre } from '../../../componentes/EdicaoDoMestre'
import { useMudarComoMestre } from '../../../componentes/edicao'
import { DicaInfo } from '../../../componentes/DicaInfo'
import type { DadosFu } from '../dados'
import { DICAS } from '../dicas'
import {
  atualDa,
  contaDoMaximo,
  corDaBarra,
  definir,
  emCrisis,
  limiteDaCrisis,
  maximoDa,
  perder,
  recuperar,
  tetoDaDosagem,
  type Medida,
} from '../regras'
import { lembretesDe } from '../motor'
import { useRegraDoFu } from '../atlas/useRegras'
import { REGRA_FU } from '../regrasDaMesa'
import { useFu } from '../useFu'
import { EfeitosRecebidos } from './EfeitosRecebidos'
import { aplicarIguaria, efeitoDeIguaria } from '../natural/iguarias'
import { ehVilao, ultimaAtual } from '../npc/ficha'

const MEDIDAS: { m: Medida; sigla: string; nome: string; menos: string; mais: string }[] = [
  { m: 'hp', sigla: 'PV', nome: 'Pontos de Vida', menos: 'Dano', mais: 'Cura' },
  { m: 'mp', sigla: 'PM', nome: 'Pontos de Mana', menos: 'Gastar', mais: 'Recuperar' },
  { m: 'ip', sigla: 'PI', nome: 'Pontos de Inventário', menos: 'Gastar', mais: 'Recuperar' },
]

function Barra({ atual, maximo, rotulo }: { atual: number; maximo: number; rotulo: string }) {
  const fracao = maximo > 0 ? Math.max(0, Math.min(1, atual / maximo)) : 0
  return (
    <div
      className="hp-barra"
      role="meter"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={maximo}
      aria-valuenow={atual}
    >
      <span
        className="hp-barra-pv"
        style={{ width: `${fracao * 100}%`, background: corDaBarra(atual, maximo) }}
      />
    </div>
  )
}

/** As iguarias que aliados Gourmet mandaram (Atlas Natural Fantasy, p. 150): aplicar ou descartar. */
function IguariasRecebidas() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const recebidas = dados.recipes.received
  if (!recebidas.length) return null
  const tirar = (id: string) => (d: typeof dados) => ({
    recipes: { received: d.recipes.received.filter((x) => x.id !== id) },
  })
  return (
    <ul className="fu-lembretes" aria-label="Iguarias recebidas">
      {recebidas.map((r) => (
        <li key={r.id} className="fx-pq flex flex-col gap-1">
          <span>
            <b>Iguaria de {r.from || 'um aliado'}</b>
            {r.overMax ? ' (Dosagem Precisa: a cura passa do máximo, até 150%)' : ''}
          </span>
          {r.effects.map((e, i) => (
            <span key={i}>{efeitoDeIguaria(e.effect)?.texto(e.option, r.level)}</span>
          ))}
          {editavel && (
            <span className="flex gap-1">
              <button
                type="button"
                className="fu-botao"
                onClick={() =>
                  mudarDados((d) => ({
                    ...aplicarIguaria(d, r.effects, r.level, r.overMax),
                    ...tirar(r.id)(d),
                  }))
                }
              >
                Aplicar
              </button>
              <button type="button" className="fu-botao" onClick={() => mudarDados(tirar(r.id))}>
                Descartar
              </button>
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}

/** O "i" do card: a conta de cada máximo com os números desta ficha. */
export function DicaDasMedidas({ tour }: { tour?: string }) {
  const { dados } = useFu()
  const contas = MEDIDAS.map(
    ({ m, sigla }) => `${sigla} máximo: ${maximoDa(dados, m)} = ${contaDoMaximo(dados, m)}.`,
  )
  return <DicaInfo texto={[...contas, DICAS.medidasUso].join('\n\n')} tour={tour} />
}

/** HP, MP e IP: o atual (editável), o máximo e os botões de tirar e devolver pelo número. */
export function Medidas() {
  const { dados, mestre, naCriacao } = useFu()
  const editavel = useEdicao() || (mestre && !naCriacao)
  const mudarDados = useMudarComoMestre<DadosFu>()
  const [quantia, setQuantia] = useState(1)
  const [dosagem, setDosagem] = useState(false)
  const crisis = emCrisis(dados)
  const lembretes = crisis ? lembretesDe(dados, 'crisis') : []
  return (
    <div className="fu-medidas">
      {MEDIDAS.map(({ m, sigla, nome, menos, mais }) => {
        const atual = atualDa(dados, m)
        const max = maximoDa(dados, m)
        return (
          <div key={m} className="fu-medida">
            <span className="lb fu-medida-nome" title={nome}>
              {sigla}
              {m === 'hp' && crisis && <span className="fu-crisis">Crise</span>}
            </span>
            <span className="fu-medida-num num">
              <EdicaoDoMestre>
                <CampoNumerico
                  className="fu-atual"
                  rotulo={`${sigla} atual`}
                  valor={atual}
                  min={0}
                  max={m === 'ip' ? max : tetoDaDosagem(max)}
                  aoMudar={(v) => mudarDados((d) => definir(d, m, v))}
                />
              </EdicaoDoMestre>
              <span
                className="fu-de"
                title={
                  dados.kind === 'npc' ? undefined : `${sigla} máximo: ${contaDoMaximo(dados, m)}`
                }
              >
                / {max}
              </span>
            </span>
            {m !== 'ip' && <Barra atual={atual} maximo={max} rotulo={`${sigla} atual`} />}
            {editavel && (
              <span className="fu-medida-bt">
                <button
                  type="button"
                  className="fu-botao fu-botao-perigo"
                  onClick={() => mudarDados((d) => perder(d, m, quantia))}
                >
                  {menos} {quantia}
                </button>
                <button
                  type="button"
                  className="fu-botao"
                  onClick={() =>
                    mudarDados((d) => recuperar(d, m, quantia, undefined, dosagem && m !== 'ip'))
                  }
                >
                  {mais} {quantia}
                </button>
              </span>
            )}
          </div>
        )
      })}
      {editavel && (
        <label className="fu-quantia">
          <span className="lb">Quantos pontos</span>
          <input
            className="ed num"
            inputMode="numeric"
            aria-label="Quantos pontos os botões tiram ou devolvem"
            value={quantia}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const n = Number(e.target.value.replace(/\D/g, '').slice(0, 4))
              setQuantia(Math.max(1, n || 1))
            }}
          />
        </label>
      )}
      {editavel && (
        <label className="fx-pq flex items-center gap-1.5">
          <input type="checkbox" checked={dosagem} onChange={(e) => setDosagem(e.target.checked)} />
          Cura de quem tem Dosagem Precisa (PV e PM até 150% do máximo, até o fim da cena)
        </label>
      )}
      {editavel && dados.kind !== 'npc' && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="fx-pq">
            Ajuste permanente do máximo (artefato, Peculiaridade, mestre):
          </span>
          {(['hp', 'mp'] as const).map((m) => (
            <label key={m} className="fx-pq flex items-center gap-1.5">
              {m === 'hp' ? 'PV' : 'PM'}
              <CampoNumerico
                className="fu-atual"
                rotulo={`Ajuste permanente de ${m === 'hp' ? 'PV' : 'PM'} máximos`}
                valor={dados.maxAdjust[m]}
                min={-999}
                max={999}
                aoMudar={(v) => mudarDados({ maxAdjust: { [m]: v } })}
              />
            </label>
          ))}
        </div>
      )}
      <IguariasRecebidas />
      <EfeitosRecebidos />
      <span className="fx-pq">Crise com {limiteDaCrisis(dados)} de PV ou menos.</span>
      {lembretes.length > 0 && (
        <ul className="fu-lembretes" aria-label="Lembretes em crise">
          {lembretes.map((l) => (
            <li key={l.nome} className="fx-pq">
              <b>{l.nome}:</b> {l.nota}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function FabulaPoints() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const fp = dados.fabulaPoints
  const evocarFalha = useRegraDoFu(REGRA_FU.failEvoke)
  const jaEvocou = dados.conflict.failEvoked
  return (
    <div className="fu-fabula-card">
      <div className="fu-fabula">
        {editavel && (
          <button
            type="button"
            className="fu-botao"
            aria-label="Gastar 1 Ponto de Fabula"
            disabled={fp <= 0}
            onClick={() => mudarDados((d) => ({ fabulaPoints: Math.max(0, d.fabulaPoints - 1) }))}
          >
            −1
          </button>
        )}
        <CampoNumerico
          className="fx-val fu-fabula-num num"
          rotulo="Pontos de Fabula"
          valor={fp}
          min={0}
          max={999}
          aoMudar={(fabulaPoints) => mudarDados({ fabulaPoints })}
        />
        {editavel && (
          <button
            type="button"
            className="fu-botao"
            aria-label="Ganhar 1 Ponto de Fabula"
            onClick={() => mudarDados((d) => ({ fabulaPoints: Math.min(999, d.fabulaPoints + 1) }))}
          >
            +1
          </button>
        )}
      </div>
      {evocarFalha && editavel && (
        <button
          type="button"
          className="fu-botao self-start"
          disabled={jaEvocou}
          title="Antes do teste, descreva como um Laço ou Traço impede o sucesso: falha automática (resultado 0) e +1 Ponto de Fabula. Uma vez por cena (p. 47)."
          onClick={() =>
            mudarDados((d) => ({
              fabulaPoints: Math.min(999, d.fabulaPoints + 1),
              conflict: { failEvoked: true },
            }))
          }
        >
          {jaEvocou ? 'Falha já evocada nesta cena' : 'Evocar uma falha (+1 Ponto de Fabula)'}
        </button>
      )}
      <div className="fu-regras fx-pq">
        <p>
          <b>Ganha:</b> +1 se começar a sessão sem nenhum · +1 na falha crítica · +1 quando um vilão
          entra em cena · +2 ao se render.
        </p>
        <p>
          <b>Usa:</b> invocar um Traço · invocar um Laço (um por teste) · alterar a história (com a
          permissão de quem criou o elemento).
        </p>
      </div>
    </div>
  )
}

/** O topo fixo do celular: HP, MP, IP e Fabula Points. */
export function TopoDoCelular() {
  const { dados } = useFu()
  const hp = atualDa(dados, 'hp')
  const hpMax = maximoDa(dados, 'hp')
  const mp = atualDa(dados, 'mp')
  const mpMax = maximoDa(dados, 'mp')
  return (
    <div className="fm-topo-d">
      <div className="fm-pv num">
        <span className="lb">PV</span>
        <b style={{ color: corDaBarra(hp, hpMax) }}>{hp}</b>
        <span>/ {hpMax}</span>
      </div>
      <div className="fm-pv num">
        <span className="lb">PM</span>
        <b style={{ color: corDaBarra(mp, mpMax) }}>{mp}</b>
        <span>/ {mpMax}</span>
      </div>
      {/* O NPC não tem IP nem Fabula Points: o Villain mostra os Ultima Points. */}
      {dados.kind === 'npc' ? (
        ehVilao(dados) && (
          <div className="fm-mini num">
            <span className="lb">UP</span>
            <b>{ultimaAtual(dados)}</b>
          </div>
        )
      ) : (
        <>
          <div className="fm-mini num">
            <span className="lb">PI</span>
            <b>{atualDa(dados, 'ip')}</b>
          </div>
          <div className="fm-mini num">
            <span className="lb">FP</span>
            <b>{dados.fabulaPoints}</b>
          </div>
        </>
      )}
    </div>
  )
}
