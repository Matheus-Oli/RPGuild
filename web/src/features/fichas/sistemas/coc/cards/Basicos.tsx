import { CampoNumerico } from '../../../componentes/campos'
import type { DadosCoc } from '../dados'
import { EdicaoDoMestre } from '../../../componentes/EdicaoDoMestre'
import { useMudarComoMestre } from '../../../componentes/edicao'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { BotaoDeRolar, Rolavel } from '../../../componentes/Rolavel'
import { CARACTERISTICAS } from '../dados'
import {
  corDaBarra,
  danoExtraECorpo,
  movimento,
  pmAtual,
  pmMaximo,
  pvAtual,
  pvMaximo,
  sanidadeAtual,
  sanidadeMaxima,
  trio,
  valorDaPericia,
} from '../regras'
import { testeDeCaracteristica, testeDePericia, testeDeSorte } from '../testes'
import { NOME_DA_CARACTERISTICA } from '../textos'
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

export function SorteEMagia() {
  const { dados } = useCoc()
  const mudarMestre = useMudarComoMestre<DadosCoc>()
  const sorte = trio(dados.luck.current)
  const pm = pmAtual(dados)
  return (
    <div className="fx-tiles coc-tiles2">
      <div className="ft">
        <span className="lb">
          Sorte <BotaoDeRolar teste={testeDeSorte(dados)} />
        </span>
        <EdicaoDoMestre>
          <CampoNumerico
            className="fx-val"
            rotulo="Sorte"
            valor={sorte.valor}
            min={0}
            max={99}
            aoMudar={(v) => mudarMestre({ luck: { current: v } })}
          />
        </EdicaoDoMestre>
        <MetadeEQuinto t={sorte} />
      </div>
      <div className="ft">
        <span className="lb">Pontos de Magia</span>
        <span className="coc-medidor-num num">
          <EdicaoDoMestre>
            <CampoNumerico
              className="fx-val coc-pm"
              rotulo="Pontos de Magia atuais"
              valor={pm}
              min={0}
              max={999}
              aoMudar={(v) => mudarMestre({ magic: { current: v } })}
            />
          </EdicaoDoMestre>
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
