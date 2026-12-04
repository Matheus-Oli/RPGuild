import { Heart, Swords } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { CampoNumerico } from '../../../componentes/campos'
import { Contador } from '../../../componentes/Contador'
import { useEdicao } from '../../../componentes/edicao'
import { Rolavel } from '../../../componentes/Rolavel'
import { useTextoQueCabe } from '../../../componentes/useTextoQueCabe'
import { comSinal, iniciativa } from '../calculos'
import { DADOS_DE_VIDA, type DadosDnd2024 } from '../dados'
import type { Remendo } from '../../../remendo'
import { testeDeIniciativa } from '../testes'
import { useDnd } from '../useDnd'

/** Cura: soma no atual, sem passar do máximo; sair do 0 zera os testes contra a morte. */
function curar(d: DadosDnd2024, qtd: number): Remendo<DadosDnd2024> {
  const atual = Math.min(d.hp.max, d.hp.current + qtd)
  return {
    hp: { current: atual },
    ...(d.hp.current === 0 && atual > 0 ? { deathSaves: { successes: 0, failures: 0 } } : {}),
  }
}

/** Dano: os PV temporários absorvem primeiro; o resto sai do atual (mínimo 0). */
function sofrerDano(d: DadosDnd2024, qtd: number): Remendo<DadosDnd2024> {
  const doTemp = Math.min(d.hp.temp, qtd)
  return { hp: { temp: d.hp.temp - doTemp, current: Math.max(0, d.hp.current - (qtd - doTemp)) } }
}

const corDoPV = (atual: number, max: number) =>
  atual === 0
    ? '#7a1212'
    : atual / max <= 0.25
      ? '#b04a2d'
      : atual / max <= 0.5
        ? '#b07a1a'
        : '#315b85'

const estadoDoPV = (atual: number, max: number) =>
  atual === 0
    ? 'Caído'
    : atual === max
      ? 'Ileso'
      : atual / max <= 0.25
        ? 'Muito ferido'
        : atual / max <= 0.5
          ? 'Ferido'
          : 'Arranhado'

/** Quantidade com − e +, e os botões CURAR e DANO. */
export function ControlesDePV({ compacto = false }: { compacto?: boolean }) {
  const { dados, mudarDados } = useDnd()
  const [qtd, setQtd] = useState(5)
  const [efeito, setEfeito] = useState<{ tipo: 'cura' | 'dano'; texto: string; n: number } | null>(
    null,
  )
  const curaRef = useTextoQueCabe<HTMLButtonElement>()
  const danoRef = useTextoQueCabe<HTMLButtonElement>()
  if (!useEdicao()) return null

  const aplicar = (tipo: 'cura' | 'dano') => {
    const remendo = tipo === 'cura' ? curar(dados, qtd) : sofrerDano(dados, qtd)
    mudarDados(remendo)
    setEfeito((e) => ({ tipo, texto: `${tipo === 'cura' ? '+' : '−'}${qtd}`, n: (e?.n ?? 0) + 1 }))
  }

  return (
    <div className={cn('hp-ctrl', compacto && 'hp-ctrl-c')}>
      <div className="hp-step">
        <button
          type="button"
          aria-label="Diminuir quantidade"
          onClick={() => setQtd((q) => Math.max(1, q - 1))}
        >
          −
        </button>
        <CampoNumerico rotulo="Quantidade" valor={qtd} min={1} max={999} aoMudar={setQtd} />
        <button
          type="button"
          aria-label="Aumentar quantidade"
          onClick={() => setQtd((q) => Math.min(999, q + 1))}
        >
          +
        </button>
      </div>
      <div className="hp-acoes">
        <button
          ref={curaRef}
          type="button"
          className="hp-b hp-cura"
          onClick={() => aplicar('cura')}
        >
          <Heart aria-hidden="true" size={14} strokeWidth={2} />
          CURAR
        </button>
        <button
          ref={danoRef}
          type="button"
          className="hp-b hp-dano"
          onClick={() => aplicar('dano')}
        >
          <Swords aria-hidden="true" size={14} strokeWidth={2} />
          DANO
        </button>
      </div>
      {efeito && (
        <span
          key={efeito.n}
          className="hp-pop on"
          style={{ color: efeito.tipo === 'cura' ? '#1c3a69' : '#7a1212' }}
          aria-hidden="true"
        >
          {efeito.texto}
        </span>
      )}
    </div>
  )
}

export function PontosDeVida() {
  const { dados, mudarDados } = useDnd()
  const editavel = useEdicao()
  const { current, max, temp } = dados.hp
  const r = 54
  const volta = 2 * Math.PI * r
  const fracao = Math.min(1, current / max)
  const fracaoTemp = Math.min(1, temp / max)
  const cor = corDoPV(current, max)

  return (
    <div className="hp">
      <div className="hp-anel">
        <svg viewBox="0 0 132 132" aria-hidden="true">
          <circle className="hp-trilho" cx="66" cy="66" r={r} />
          <circle
            className="hp-arco"
            cx="66"
            cy="66"
            r={r}
            stroke={cor}
            strokeDasharray={`${fracao * volta} ${volta}`}
          />
          {temp > 0 && (
            <circle
              className="hp-temp"
              cx="66"
              cy="66"
              r={r + 8}
              strokeDasharray={`${fracaoTemp * 2 * Math.PI * (r + 8)} ${2 * Math.PI * (r + 8)}`}
            />
          )}
        </svg>
        <div className="hp-num num">
          <span className="hp-atual" style={{ color: current === 0 ? '#7a1212' : undefined }}>
            {current}
          </span>
          <span className="hp-de">de {max}</span>
        </div>
      </div>
      <div className="hp-lado">
        <div className="hp-estado" role="status">
          <span className="hp-pt" style={{ background: cor }} />
          <b>{estadoDoPV(current, max)}</b>
          {temp > 0 && <span className="hp-tag">+{temp} temp.</span>}
        </div>
        <ControlesDePV />
        <div className="hp-mini">
          <label>
            Atual
            <CampoNumerico
              rotulo="PV atual"
              valor={current}
              min={0}
              max={max}
              aoMudar={(v) => mudarDados({ hp: { current: v } })}
            />
          </label>
          <label>
            Máximo
            <CampoNumerico
              rotulo="PV máximo"
              valor={max}
              min={1}
              max={9999}
              aoMudar={(v) => mudarDados({ hp: { max: v, current: Math.min(current, v) } })}
            />
          </label>
          <label>
            Temp.
            <CampoNumerico
              rotulo="PV temporários"
              valor={temp}
              min={0}
              max={9999}
              aoMudar={(v) => mudarDados({ hp: { temp: v } })}
            />
          </label>
        </div>
        <div className="hp-mini hp-dv">
          <span title="Dados de vida disponíveis">DV</span>
          <CampoNumerico
            rotulo="Dados de vida disponíveis"
            valor={dados.hitDice.total - dados.hitDice.used}
            min={0}
            max={dados.hitDice.total}
            aoMudar={(v) => mudarDados({ hitDice: { used: dados.hitDice.total - v } })}
          />
          <span>de</span>
          <CampoNumerico
            rotulo="Total de dados de vida"
            valor={dados.hitDice.total}
            min={0}
            max={20}
            aoMudar={(v) =>
              mudarDados({ hitDice: { total: v, used: Math.min(dados.hitDice.used, v) } })
            }
          />
          {editavel ? (
            <select
              className="ed hp-die"
              aria-label="Dado de vida"
              value={dados.hitDice.die}
              onChange={(e) =>
                mudarDados({ hitDice: { die: e.target.value as DadosDnd2024['hitDice']['die'] } })
              }
            >
              {DADOS_DE_VIDA.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          ) : (
            <b>{dados.hitDice.die}</b>
          )}
        </div>
        {current === 0 && (
          <div className="hp-morte">
            <div className="hp-mrow">
              <span>Sucessos</span>
              <Contador
                forma="bola"
                cor="#315b85"
                total={3}
                usados={dados.deathSaves.successes}
                rotulo={(i, u) => `Sucesso ${i + 1}${u ? ', marcado' : ''}`}
                aoMudar={(v) => mudarDados({ deathSaves: { successes: v } })}
              />
            </div>
            <div className="hp-mrow">
              <span>Falhas</span>
              <Contador
                forma="bola"
                cor="#7a1212"
                total={3}
                usados={dados.deathSaves.failures}
                rotulo={(i, u) => `Falha ${i + 1}${u ? ', marcada' : ''}`}
                aoMudar={(v) => mudarDados({ deathSaves: { failures: v } })}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** O topo fixo do celular: PV com CURAR/DANO, CA e Iniciativa. */
export function TopoDoCelular() {
  const { dados } = useDnd()
  const { current, max, temp } = dados.hp
  return (
    <div className="fm-topo-d">
      <div className="fm-pv num">
        <span className="lb">PV</span>
        <b style={{ color: corDoPV(current, max) }}>{current}</b>
        <span>/ {max}</span>
        {temp > 0 && <span className="hp-tag">+{temp}</span>}
      </div>
      <div className="fm-mini num">
        <span className="lb">CA</span>
        <b>{dados.combat.ac}</b>
      </div>
      <Rolavel teste={testeDeIniciativa(dados)} className="fm-mini num" como="div">
        <span className="lb">Inic.</span>
        <b>{comSinal(iniciativa(dados))}</b>
      </Rolavel>
      <ControlesDePV compacto />
    </div>
  )
}
