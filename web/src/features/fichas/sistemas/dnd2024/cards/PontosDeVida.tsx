import { Heart, Swords } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { CampoNumerico } from '../../../componentes/campos'
import { Contador } from '../../../componentes/Contador'
import { useEdicao } from '../../../componentes/edicao'
import { EdicaoDoMestre } from '../../../componentes/EdicaoDoMestre'
import { useMudarComoMestre } from '../../../componentes/edicao'
import { Rolavel } from '../../../componentes/Rolavel'
import { useTextoQueCabe } from '../../../componentes/useTextoQueCabe'
import { comSinal, corDoPV, dadosDeVida } from '../calculos'
import type { DadosDnd2024 } from '../dados'
import type { Remendo } from '../../../remendo'
import { testeDeIniciativa, testeDeSalvaguarda } from '../testes'
import { cdDaConcentracao } from '../uso/regras'
import { semConcentracao, useUso } from '../uso/useUso'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import { useDnd, useNumeros } from '../useDnd'
import { DicaDoNumero } from './DicaDoNumero'

/** Cura: soma no atual, sem passar do máximo; sair do 0 zera os testes contra a morte. */
function curar(d: DadosDnd2024, qtd: number, maximo: number): Remendo<DadosDnd2024> {
  const atual = Math.min(maximo, d.hp.current + qtd)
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

/** Um aviso de concentração: um por dano sofrido. */
interface AvisoDeConcentracao {
  id: number
  cd: number
  estado: 'aberto' | 'rolando' | 'mantida' | 'perdida'
  total?: number
}

/** Quantidade com − e +, e os botões CURAR e DANO (com o aviso de concentração ao sofrer dano). */
export function ControlesDePV({ compacto = false }: { compacto?: boolean }) {
  const { dados, mudarDados } = useDnd()
  const numeros = useNumeros()
  const maximo = numeros.pvMaximo.valor
  const { nomeDaConcentracao } = useUso()
  const { rolar } = useRolarNaFicha()
  const [avisos, setAvisos] = useState<AvisoDeConcentracao[]>([])
  const [qtd, setQtd] = useState(5)
  const [efeito, setEfeito] = useState<{ tipo: 'cura' | 'dano'; texto: string; n: number } | null>(
    null,
  )
  const curaRef = useTextoQueCabe<HTMLButtonElement>()
  const danoRef = useTextoQueCabe<HTMLButtonElement>()
  if (!useEdicao()) return null

  const aplicar = (tipo: 'cura' | 'dano') => {
    const remendo = tipo === 'cura' ? curar(dados, qtd, maximo) : sofrerDano(dados, qtd)
    mudarDados(remendo)
    setEfeito((e) => ({ tipo, texto: `${tipo === 'cura' ? '+' : '−'}${qtd}`, n: (e?.n ?? 0) + 1 }))
    // Concentrando: cada dano pede a sua salvaguarda (a 0 PV a concentração acaba sozinha).
    const caiu = dados.hp.current - Math.max(0, qtd - dados.hp.temp) <= 0
    if (tipo === 'dano' && dados.concentration && !caiu)
      setAvisos((l) => [
        ...l,
        { id: (l.at(-1)?.id ?? 0) + 1, cd: cdDaConcentracao(qtd), estado: 'aberto' },
      ])
  }

  const mudarAviso = (id: number, mudanca: Partial<AvisoDeConcentracao>) =>
    setAvisos((l) => l.map((a) => (a.id === id ? { ...a, ...mudanca } : a)))

  const rolarSalvaguarda = async (a: AvisoDeConcentracao) => {
    mudarAviso(a.id, { estado: 'rolando' })
    const r = await rolar(testeDeSalvaguarda(numeros, 'con'))
    if (r?.total === null || r?.total === undefined) {
      mudarAviso(a.id, { estado: 'aberto' })
      return
    }
    const manteve = r.total >= a.cd
    mudarAviso(a.id, { estado: manteve ? 'mantida' : 'perdida', total: r.total })
    if (!manteve) mudarDados((agora) => (agora.concentration ? semConcentracao(agora) : {}))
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
      {avisos
        .filter((a) => a.estado !== 'aberto' || !!dados.concentration)
        .map((a) => (
          <div key={a.id} className="cn-aviso" role="alert">
            {a.estado === 'mantida' || a.estado === 'perdida' ? (
              <span>
                Salvaguarda de CON: <b>{a.total}</b> contra CD {a.cd}.{' '}
                {a.estado === 'mantida' ? 'Manteve a concentração.' : 'Concentração encerrada.'}
              </span>
            ) : (
              <span>
                Concentrando em <b>{nomeDaConcentracao ?? 'uma magia'}</b>: salvaguarda de CON, CD{' '}
                <b>{a.cd}</b>.
              </span>
            )}
            <span className="cn-aviso-bt">
              {(a.estado === 'aberto' || a.estado === 'rolando') && (
                <button
                  type="button"
                  className="bj-link"
                  disabled={a.estado === 'rolando'}
                  onClick={() => void rolarSalvaguarda(a)}
                >
                  {a.estado === 'rolando' ? 'Rolando…' : 'Rolar salvaguarda de CON'}
                </button>
              )}
              <button
                type="button"
                className="bj-link"
                onClick={() => setAvisos((l) => l.filter((x) => x.id !== a.id))}
              >
                {a.estado === 'aberto' ? 'Dispensar' : 'Fechar'}
              </button>
            </span>
          </div>
        ))}
      {efeito && (
        <span
          key={efeito.n}
          className="hp-pop on"
          style={{ color: efeito.tipo === 'cura' ? 'var(--azul-escuro)' : 'var(--vinho)' }}
          aria-hidden="true"
        >
          {efeito.texto}
        </span>
      )}
    </div>
  )
}

/** A barra de vida: o PV atual na cor do estado e os temporários em dourado, depois dele. */
function BarraDeVida({
  atual,
  temp,
  maximo,
  cor,
}: {
  atual: number
  temp: number
  maximo: number
  cor: string
}) {
  // Com temporários, a barra cresce para caber o atual + temp (sem passar de 100%).
  const escala = Math.max(maximo, atual + temp, 1)
  return (
    <div
      className="hp-barra"
      role="meter"
      aria-label="Pontos de vida"
      aria-valuemin={0}
      aria-valuemax={maximo}
      aria-valuenow={atual}
      aria-valuetext={`${atual} de ${maximo}${temp > 0 ? `, mais ${temp} temporários` : ''}`}
    >
      <span
        className="hp-barra-pv"
        style={{ width: `${(atual / escala) * 100}%`, background: cor }}
      />
      {temp > 0 && (
        <span className="hp-barra-temp" style={{ width: `${(temp / escala) * 100}%` }} />
      )}
    </div>
  )
}

export function PontosDeVida() {
  const { dados, mudarDados } = useDnd()
  const mudarPV = useMudarComoMestre<DadosDnd2024>()
  const n = useNumeros()
  const { current, temp } = dados.hp
  const max = n.pvMaximo.valor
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
            style={{ stroke: cor }}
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
          <span className="hp-atual" style={{ color: current === 0 ? 'var(--vinho)' : undefined }}>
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
        <BarraDeVida atual={current} temp={temp} maximo={max} cor={cor} />
        <ControlesDePV />
        <div className="hp-mini">
          <label>
            Atual
            <EdicaoDoMestre>
              <CampoNumerico
                rotulo="PV atual"
                valor={current}
                min={0}
                max={max}
                aoMudar={(v) => mudarPV({ hp: { current: v } })}
              />
            </EdicaoDoMestre>
          </label>
          <label>
            <span>
              Máximo
              <DicaDoNumero numeros={n} nome="PV máximo" numero={n.pvMaximo} />
            </span>
            <span className="ed ed-ro" aria-label="PV máximo" title="PV dos níveis + CON × nível">
              {max}
            </span>
          </label>
          <label>
            Temp.
            <EdicaoDoMestre>
              <CampoNumerico
                rotulo="PV temporários"
                valor={temp}
                min={0}
                max={9999}
                aoMudar={(v) => mudarPV({ hp: { temp: v } })}
              />
            </EdicaoDoMestre>
          </label>
        </div>
        {/* Um por dado: o total sai dos níveis das classes com aquele dado. */}
        {dadosDeVida(dados).map(({ dado, total, usados }) => (
          <div key={dado} className="hp-mini hp-dv">
            <span title="Dados de vida disponíveis">DV</span>
            <CampoNumerico
              rotulo={`Dados de vida ${dado} disponíveis`}
              valor={total - usados}
              min={0}
              max={total}
              aoMudar={(v) => mudarDados({ hitDice: { used: { [dado]: total - v } } })}
            />
            <span>de</span>
            <b>{total}</b>
            <b>{dado}</b>
          </div>
        ))}
        {current === 0 && (
          <div className="hp-morte">
            <div className="hp-mrow">
              <span>Sucessos</span>
              <Contador
                forma="bola"
                cor="var(--azul)"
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
                cor="var(--vinho)"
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
  const n = useNumeros()
  const { current, temp } = dados.hp
  const max = n.pvMaximo.valor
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
        <b>{n.ca.valor}</b>
      </div>
      <Rolavel teste={testeDeIniciativa(n)} className="fm-mini num" como="div">
        <span className="lb">Inic.</span>
        <b>{comSinal(n.iniciativa.valor)}</b>
      </Rolavel>
      <ControlesDePV compacto />
    </div>
  )
}
