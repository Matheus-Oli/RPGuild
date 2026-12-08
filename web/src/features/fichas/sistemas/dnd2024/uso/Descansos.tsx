import { BedDouble, Hourglass, Dices, X } from 'lucide-react'
import { useState } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'
import { rolarSemFicha } from '@/lib/api/rolagens'
import { avisar } from '@/lib/avisos'
import { comSinal } from '../calculos'
import { useDnd, useNumeros } from '../useDnd'
import {
  curaDoDado,
  dadosDisponiveis,
  descansoCurto,
  descansoLongo,
  ladosDoDado,
  mediaDoDado,
  type DadoGasto,
} from './regras'
import type { DadoDeVida } from '../dados'

/** "Descanso curto" e "Descanso longo" (12.3): painéis que só gravam ao confirmar. */

const SEM_PV = 'Você precisa ter pelo menos 1 PV para fazer um descanso.'

function Resumo({ linhas, manuais }: { linhas: string[]; manuais: string[] }) {
  return (
    <>
      <p className="lb">O que volta</p>
      {linhas.length ? (
        <ul className="ds-lista">
          {linhas.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : (
        <p className="fx-pq">Nada para recuperar agora.</p>
      )}
      {manuais.length > 0 && (
        <ul className="ds-lista fx-pq">
          {manuais.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
    </>
  )
}

function DescansoCurto({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const { dados: d, mudarDados, ficha } = useDnd()
  const n = useNumeros()
  const [gastos, setGastos] = useState<DadoGasto[]>([])
  const [escolhido, setEscolhido] = useState<DadoDeVida | null>(null)
  const [rolando, setRolando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const fechar = () => {
    setGastos([])
    setEscolhido(null)
    setErro(null)
    onFechar()
  }

  const dados = dadosDisponiveis(d).map((x) => ({
    ...x,
    restantes: x.restantes - gastos.filter((g) => g.dado === x.dado).length,
  }))
  const comDado = dados.filter((x) => x.restantes > 0)
  const dado = comDado.find((x) => x.dado === escolhido)?.dado ?? comDado[0]?.dado ?? null
  const con = n.atributos.con.mod
  const resumo = descansoCurto(d, n, gastos)

  const gastar = async (modo: DadoGasto['modo']) => {
    if (!dado) return
    setErro(null)
    if (modo === 'media') {
      setGastos((g) => [...g, { dado, valor: mediaDoDado(dado), modo }])
      return
    }
    setRolando(true)
    try {
      const r = await rolarSemFicha(ficha.campaignId, `1${dado}`, 'Dado de vida (descanso curto)')
      const valor = r.results.find((t) => t.dice?.length)?.subtotal ?? r.total
      if (typeof valor !== 'number') throw new Error('A rolagem não voltou com o valor.')
      setGastos((g) => [...g, { dado, valor, modo }])
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setRolando(false)
    }
  }

  const confirmar = () => {
    mudarDados((agora) => descansoCurto(agora, n, gastos).remendo)
    avisar('Descanso curto feito.')
    fechar()
  }

  return (
    <Modal aberto={aberto} onFechar={fechar} rotuloId="ds-curto-tit" className="ed-card">
      <div className="ed-cab">
        <h2 id="ds-curto-tit">Descanso curto</h2>
        <FecharModal onClick={fechar} className="static" />
      </div>
      <div className="ed-corpo">
        <p className="fx-pq">
          Pelo menos 1 hora. Se algo interromper (iniciativa, conjurar uma magia, sofrer dano), o
          descanso não vale: você decide. Nada é gravado até confirmar.
        </p>
        <p>
          PV: <b>{d.hp.current}</b> de {n.pvMaximo.valor}
          {gastos.length > 0 && (
            <>
              {' '}
              →{' '}
              <b>
                {Math.min(
                  n.pvMaximo.valor,
                  d.hp.current + gastos.reduce((t, g) => t + curaDoDado(g.valor, con), 0),
                )}
              </b>
            </>
          )}
        </p>
        <p className="lb">Dados de vida</p>
        {dados.length === 0 ? (
          <p className="fx-pq">Esta ficha não tem dados de vida.</p>
        ) : (
          <>
            <div className="bj-chips" role="group" aria-label="Tipo do dado de vida">
              {dados.map((x) => (
                <button
                  key={x.dado}
                  type="button"
                  className="bj-chip"
                  aria-pressed={dado === x.dado}
                  disabled={x.restantes === 0}
                  onClick={() => setEscolhido(x.dado)}
                >
                  {x.dado} · {x.restantes} de {x.total}
                </button>
              ))}
            </div>
            <div className="ds-gastar">
              <button
                type="button"
                className="bj-link"
                disabled={!dado || rolando}
                onClick={() => void gastar('rolado')}
              >
                <Dices aria-hidden="true" size={16} strokeWidth={1.8} />{' '}
                {rolando ? 'Rolando…' : `Rolar 1${dado ?? ''}`}
              </button>
              <button
                type="button"
                className="bj-link"
                disabled={!dado || rolando}
                onClick={() => void gastar('media')}
              >
                Média fixa ({dado ? mediaDoDado(dado) : '—'})
              </button>
            </div>
            <p className="fx-pq">
              Cada dado cura o valor {comSinal(con)} de CON (mínimo 1). Um por vez.
              {dado && ` O ${dado} vai de 1 a ${ladosDoDado(dado)}.`}
            </p>
          </>
        )}
        {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
        {gastos.length > 0 && (
          <ol className="ds-gastos" aria-label="Dados gastos">
            {gastos.map((g, i) => (
              <li key={i}>
                <span>
                  {g.dado} {g.modo === 'rolado' ? 'rolado' : 'pela média'}: {g.valor}{' '}
                  {comSinal(con)} = <b>+{curaDoDado(g.valor, con)} PV</b>
                </span>
                <button
                  type="button"
                  className="bj-link"
                  aria-label={`Desfazer o ${i + 1}º dado`}
                  disabled={g.modo === 'rolado'}
                  title={g.modo === 'rolado' ? 'A rolagem já saiu na bandeja' : 'Tirar este dado'}
                  onClick={() => setGastos((l) => l.filter((_, j) => j !== i))}
                >
                  <X aria-hidden="true" size={14} />
                </button>
              </li>
            ))}
          </ol>
        )}
        <Resumo linhas={resumo.linhas} manuais={resumo.manuais} />
      </div>
      <div className="ed-pe">
        <Button type="button" size="linha" onClick={fechar}>
          CANCELAR
        </Button>
        <Button type="button" size="linha" disabled={rolando} onClick={confirmar}>
          CONFIRMAR
        </Button>
      </div>
    </Modal>
  )
}

function DescansoLongo({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const { dados: d, mudarDados } = useDnd()
  const n = useNumeros()
  const resumo = descansoLongo(d, n)
  const confirmar = () => {
    mudarDados((agora) => descansoLongo(agora, n).remendo)
    avisar('Descanso longo feito.')
    onFechar()
  }
  return (
    <Modal aberto={aberto} onFechar={onFechar} rotuloId="ds-longo-tit" className="ed-card">
      <div className="ed-cab">
        <h2 id="ds-longo-tit">Descanso longo?</h2>
        <FecharModal onClick={onFechar} className="static" />
      </div>
      <div className="ed-corpo">
        <p className="fx-pq">
          Pelo menos 8 horas. Só vale um descanso longo a cada 16 horas (você controla). Se algo
          interromper, ele não vale. Nada é gravado até confirmar.
        </p>
        <Resumo linhas={resumo.linhas} manuais={resumo.manuais} />
      </div>
      <div className="ed-pe">
        <Button type="button" size="linha" onClick={onFechar}>
          CANCELAR
        </Button>
        <Button type="button" size="linha" onClick={confirmar}>
          DESCANSAR
        </Button>
      </div>
    </Modal>
  )
}

/** Os botões do cabeçalho da ficha; sem 1 PV, avisa e não abre. */
export function BotoesDeDescanso() {
  const { dados: d, podeEditar } = useDnd()
  const [aberto, setAberto] = useState<'curto' | 'longo' | null>(null)
  if (!podeEditar) return null
  const abrir = (tipo: 'curto' | 'longo') => {
    if (d.hp.current < 1) {
      avisar(SEM_PV, 'erro')
      return
    }
    setAberto(tipo)
  }
  return (
    <>
      <button type="button" className="bj-link nv-bt" onClick={() => abrir('curto')}>
        <Hourglass aria-hidden="true" size={16} strokeWidth={1.8} /> Descanso curto
      </button>
      <button type="button" className="bj-link nv-bt" onClick={() => abrir('longo')}>
        <BedDouble aria-hidden="true" size={16} strokeWidth={1.8} /> Descanso longo
      </button>
      <DescansoCurto aberto={aberto === 'curto'} onFechar={() => setAberto(null)} />
      <DescansoLongo aberto={aberto === 'longo'} onFechar={() => setAberto(null)} />
    </>
  )
}
