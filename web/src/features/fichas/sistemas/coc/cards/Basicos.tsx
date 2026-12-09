import { Brain } from 'lucide-react'
import { useState } from 'react'
import { CampoNumerico } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { useEdicao } from '../../../componentes/edicao'
import { BotaoDeRolar, Rolavel } from '../../../componentes/Rolavel'
import { CARACTERISTICAS, type Estado } from '../dados'
import {
  corDaBarra,
  danoExtraECorpo,
  limiteDoFerimentoGrave,
  movimento,
  pmAtual,
  pmMaximo,
  pvAtual,
  pvMaximo,
  sanidadeAtual,
  sanidadeInicial,
  sanidadeMaxima,
  trio,
  valorDaPericia,
} from '../regras'
import { testeDeCaracteristica, testeDePericia, testeDeSanidade, testeDeSorte } from '../testes'
import { NOME_DA_CARACTERISTICA, NOME_DO_ESTADO } from '../textos'
import { useCoc } from '../useCoc'
import { MetadeEQuinto } from './Trio'

export function Caracteristicas() {
  const { dados, mudarDados } = useCoc()
  return (
    <div className="coc-carac">
      {CARACTERISTICAS.map((c) => {
        const { sigla, nome } = NOME_DA_CARACTERISTICA[c]
        const t = trio(dados.characteristics[c])
        return (
          <div key={c} className="ft coc-carac-item">
            <Rolavel teste={testeDeCaracteristica(dados, c)} className="lb coc-carac-sigla">
              <span title={nome}>{sigla}</span>
            </Rolavel>
            <CampoNumerico
              className="coc-carac-valor num"
              rotulo={nome}
              valor={t.valor}
              min={0}
              max={999}
              aoMudar={(v) => mudarDados({ characteristics: { [c]: v } })}
            />
            <MetadeEQuinto t={t} />
          </div>
        )
      })}
    </div>
  )
}

/** Uma barra de atual / máximo (PV, Sanidade). */
function Barra({
  atual,
  maximo,
  rotulo,
  rachada = false,
}: {
  atual: number
  maximo: number
  rotulo: string
  /** A barra "racha" quando cai (a da Sanidade, no tema do sistema). */
  rachada?: boolean
}) {
  const fracao = maximo > 0 ? Math.max(0, Math.min(1, atual / maximo)) : 0
  return (
    <div
      className="hp-barra"
      role="meter"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={maximo}
      aria-valuenow={atual}
      data-rachada={rachada && fracao <= 0.5 ? (fracao <= 0.25 ? 'muito' : 'pouco') : undefined}
    >
      <span
        className="hp-barra-pv"
        style={{ width: `${fracao * 100}%`, background: corDaBarra(atual, maximo) }}
      />
    </div>
  )
}

/** Os estados (marcar ou desmarcar), em pílulas. */
function Estados({ estados }: { estados: Estado[] }) {
  const { dados, mudarDados } = useCoc()
  const editavel = useEdicao()
  return (
    <div className="coc-estados">
      {estados.map((e) => (
        <button
          key={e}
          type="button"
          className="coc-estado"
          aria-pressed={dados.status[e]}
          title={NOME_DO_ESTADO[e].dica}
          disabled={!editavel}
          onClick={() => mudarDados({ status: { [e]: !dados.status[e] } })}
        >
          {NOME_DO_ESTADO[e].nome}
        </button>
      ))}
    </div>
  )
}

/** Quantidade e os botões de dano e cura (o dano grande marca o ferimento grave). */
function DanoECura() {
  const { dados, mudarDados } = useCoc()
  const [qtd, setQtd] = useState(1)
  if (!useEdicao()) return null
  const max = pvMaximo(dados)
  const atual = pvAtual(dados)
  const dano = () => {
    const novo = Math.max(0, atual - qtd)
    const grave = qtd >= limiteDoFerimentoGrave(dados)
    const majorWound = dados.status.majorWound || grave
    mudarDados({
      hp: { current: novo },
      status: {
        majorWound,
        // PV 0: com ferimento grave, morrendo; sem, só desmaia.
        ...(novo === 0 ? (majorWound ? { dying: true } : { unconscious: true }) : {}),
      },
    })
  }
  const cura = () => {
    const novo = Math.min(max, atual + qtd)
    mudarDados({ hp: { current: novo }, ...(novo > 0 ? { status: { dying: false } } : {}) })
  }
  return (
    <div className="coc-dano">
      <CampoNumerico
        className="coc-dano-qtd num"
        rotulo="Quantidade"
        valor={qtd}
        min={1}
        max={999}
        aoMudar={setQtd}
      />
      <button type="button" className="coc-botao" onClick={cura}>
        CURAR
      </button>
      <button type="button" className="coc-botao coc-botao-perigo" onClick={dano}>
        DANO
      </button>
    </div>
  )
}

export function PontosDeVida() {
  const { dados, mudarDados } = useCoc()
  const max = pvMaximo(dados)
  const atual = pvAtual(dados)
  return (
    <div className="coc-medidor">
      <div className="coc-medidor-num num">
        <CampoNumerico
          className="coc-atual"
          style={{ color: corDaBarra(atual, max) }}
          rotulo="PV atuais"
          valor={atual}
          min={-99}
          max={999}
          aoMudar={(v) => mudarDados({ hp: { current: v } })}
        />
        <span className="coc-de">/ {max}</span>
      </div>
      <Barra atual={atual} maximo={max} rotulo="Pontos de vida" />
      <span className="fx-pq">
        Ferimento grave: {limiteDoFerimentoGrave(dados)} ou mais de dano de uma vez.
      </span>
      <DanoECura />
      <Estados estados={['majorWound', 'unconscious', 'dying']} />
    </div>
  )
}

export function Sanidade() {
  const { dados, mudarDados } = useCoc()
  const max = sanidadeMaxima(dados)
  const atual = sanidadeAtual(dados)
  const inicial = sanidadeInicial(dados)
  return (
    <div className="coc-medidor">
      <div className="coc-medidor-num num">
        <Rolavel teste={testeDeSanidade(dados)} className="coc-rolar-san">
          <Brain aria-hidden="true" size={18} strokeWidth={1.8} />
        </Rolavel>
        <CampoNumerico
          className="coc-atual"
          style={{ color: corDaBarra(atual, max) }}
          rotulo="Sanidade atual"
          valor={atual}
          min={0}
          max={99}
          aoMudar={(v) => mudarDados({ sanity: { current: v } })}
        />
        <span className="coc-de">/ {max}</span>
      </div>
      <Barra atual={atual} maximo={max} rotulo="Sanidade" rachada />
      <div className="coc-linhas num">
        <span>
          <span className="lb">Inicial</span>
          <CampoNumerico
            rotulo="Sanidade inicial"
            valor={inicial}
            min={0}
            max={99}
            aoMudar={(v) => mudarDados({ sanity: { starting: v } })}
          />
        </span>
        <span>
          <span className="lb">Um quinto</span>
          <b title="Perder isto ou mais num mesmo dia causa insanidade indefinida">
            {Math.max(1, Math.floor(atual / 5))}
          </b>
        </span>
      </div>
      <Estados estados={['temporaryInsanity', 'indefiniteInsanity', 'permanentInsanity']} />
    </div>
  )
}

export function SorteEMagia() {
  const { dados, mudarDados } = useCoc()
  const sorte = trio(dados.luck.current)
  const pm = pmAtual(dados)
  return (
    <div className="fx-tiles coc-tiles2">
      <div className="ft">
        <span className="lb">
          Sorte <BotaoDeRolar teste={testeDeSorte(dados)} />
        </span>
        <CampoNumerico
          className="fx-val"
          rotulo="Sorte"
          valor={sorte.valor}
          min={0}
          max={99}
          aoMudar={(v) => mudarDados({ luck: { current: v } })}
        />
        <MetadeEQuinto t={sorte} />
      </div>
      <div className="ft">
        <span className="lb">Pontos de Magia</span>
        <span className="coc-medidor-num num">
          <CampoNumerico
            className="fx-val coc-pm"
            rotulo="Pontos de Magia atuais"
            valor={pm}
            min={0}
            max={999}
            aoMudar={(v) => mudarDados({ magic: { current: v } })}
          />
          <span className="coc-de">/ {pmMaximo(dados)}</span>
        </span>
      </div>
    </div>
  )
}

export function Combate() {
  const { dados } = useCoc()
  const { danoExtra, corpo } = danoExtraECorpo(dados)
  const mov = movimento(dados)
  const esquivar = trio(valorDaPericia(dados, 'dodge'))
  const briga = trio(valorDaPericia(dados, 'fightingBrawl'))
  return (
    <div className="fx-tiles coc-tiles">
      <div className="ft">
        <span className="lb">Dano Extra</span>
        <b className="fx-val2 num">{danoExtra}</b>
      </div>
      <div className="ft">
        <span className="lb">Corpo</span>
        <b className="fx-val2 num">{corpo}</b>
      </div>
      <div className="ft">
        <span className="lb">
          MOV
          <DicaInfo
            texto={`Base ${mov.base} (FOR, DES e TAM)${mov.pelaIdade ? `, menos ${mov.pelaIdade} pela idade` : ''}. Em metros por rodada: ${mov.valor * 5}.`}
          />
        </span>
        <b className="fx-val2 num">{mov.valor}</b>
      </div>
      <Rolavel teste={testeDePericia(dados, 'dodge')} className="ft" como="div">
        <span className="lb">Esquivar</span>
        <b className="fx-val2 num">{esquivar.valor}</b>
        <MetadeEQuinto t={esquivar} />
      </Rolavel>
      <Rolavel teste={testeDePericia(dados, 'fightingBrawl')} className="ft" como="div">
        <span className="lb">Lutar (Briga)</span>
        <b className="fx-val2 num">{briga.valor}</b>
        <MetadeEQuinto t={briga} />
      </Rolavel>
    </div>
  )
}

/** O topo fixo do celular: PV, Sanidade, Sorte e PM. */
export function TopoDoCelular() {
  const { dados } = useCoc()
  const pv = pvAtual(dados)
  const pvMax = pvMaximo(dados)
  const san = sanidadeAtual(dados)
  const sanMax = sanidadeMaxima(dados)
  return (
    <div className="fm-topo-d">
      <div className="fm-pv num">
        <span className="lb">PV</span>
        <b style={{ color: corDaBarra(pv, pvMax) }}>{pv}</b>
        <span>/ {pvMax}</span>
      </div>
      <div className="fm-pv num">
        <span className="lb">SAN</span>
        <b style={{ color: corDaBarra(san, sanMax) }}>{san}</b>
        <span>/ {sanMax}</span>
      </div>
      <Rolavel teste={testeDeSorte(dados)} className="fm-mini num" como="div">
        <span className="lb">Sorte</span>
        <b>{dados.luck.current}</b>
      </Rolavel>
      <div className="fm-mini num">
        <span className="lb">PM</span>
        <b>{pmAtual(dados)}</b>
      </div>
    </div>
  )
}
