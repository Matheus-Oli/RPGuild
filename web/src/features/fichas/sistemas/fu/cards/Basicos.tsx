import { Escolha } from '@/components/comum/Escolha'
import { CampoDeTexto, CampoNumerico, TextoLongo } from '../../../componentes/campos'
import { useEdicao } from '../../../componentes/edicao'
import { EdicaoDoMestre } from '../../../componentes/EdicaoDoMestre'
import { useMudarComoMestre } from '../../../componentes/edicao'
import { ATRIBUTOS, DADOS, STATUS, type Dado, type DadosFu } from '../dados'
import {
  ATRIBUTOS_DO_STATUS,
  dadoAtual,
  defense,
  initiative,
  magicDefense,
  NIVEL_MAXIMO,
  podeSubirDeNivel,
  statusQueBaixam,
  XP_POR_NIVEL,
} from '../regras'
import {
  defesaFixaDaArmadura,
  imuneAoStatus,
  origensDaImunidade,
  parcelasDaFicha,
  textoDasParcelas,
} from '../motor'
import { BotaoSubirDeNivel } from './SubirDeNivel'
import { useModoDeTecnosferas } from '../atlas/useRegras'
import { usaClassesInatas } from '../techno/tecnosferas'
import { NOME_DO_ATRIBUTO, NOME_DO_STATUS, PRONOMES, TRAITS } from '../textos'
import { useFu } from '../useFu'

const OPCOES_DE_DADO = DADOS.map((n) => ({ valor: String(n), rotulo: `d${n}` }))

export function Traits() {
  const { dados, mudarDados } = useFu()
  return (
    <div className="fu-traits">
      <div className="fx-def">
        <span className="lb">{PRONOMES.rotulo}</span>
        <CampoDeTexto
          rotulo={PRONOMES.rotulo}
          placeholder={PRONOMES.exemplo}
          valor={dados.traits.pronouns}
          maxLength={PRONOMES.maximo}
          aoMudar={(pronouns) => mudarDados({ traits: { pronouns } })}
        />
      </div>
      {TRAITS.map(([chave, rotulo, exemplo]) => (
        <div key={chave} className="fx-def">
          <span className="lb">{rotulo}</span>
          <CampoDeTexto
            rotulo={rotulo}
            placeholder={exemplo}
            valor={dados.traits[chave]}
            maxLength={80}
            aoMudar={(v) => mudarDados({ traits: { [chave]: v } })}
          />
        </div>
      ))}
    </div>
  )
}

export function NivelEXp() {
  const { dados } = useFu()
  const editavel = useEdicao()
  const mudar = useMudarComoMestre<DadosFu>()
  const inatas = usaClassesInatas(useModoDeTecnosferas())
  const pode = podeSubirDeNivel(dados, inatas)
  return (
    <div className="fu-nivel">
      <EdicaoDoMestre>
        <div className="fx-tiles fu-tiles2">
          <div className="ft">
            <span className="lb">Nível</span>
            <CampoNumerico
              className="fx-val num"
              rotulo="Nível"
              valor={dados.level}
              min={5}
              max={NIVEL_MAXIMO}
              aoMudar={(level) => mudar({ level })}
            />
          </div>
          <div className="ft">
            <span className="lb">EXP</span>
            <CampoNumerico
              className="fx-val num"
              rotulo="EXP"
              valor={dados.exp}
              min={0}
              max={99999}
              aoMudar={(exp) => mudar({ exp })}
            />
          </div>
        </div>
      </EdicaoDoMestre>
      {pode ? (
        <div className="cn-aviso" role="status">
          <span>
            {dados.level >= NIVEL_MAXIMO
              ? `Com ${dados.exp} EXP dá para investir um nível numa classe inata ou mnemosfera.`
              : `Com ${dados.exp} EXP dá para subir para o nível ${dados.level + 1} (no fim da sessão, um nível por vez).`}
          </span>
          {editavel && (
            <span className="cn-aviso-bt">
              <BotaoSubirDeNivel />
            </span>
          )}
        </div>
      ) : (
        <span className="fx-pq">
          {dados.level >= NIVEL_MAXIMO
            ? 'Nível máximo.'
            : `Faltam ${XP_POR_NIVEL - dados.exp} EXP para o próximo nível.`}
        </span>
      )}
      <ul className="fu-regras fx-pq">
        <li>Fim de cada sessão: +5 EXP.</li>
        <li>+ Pontos de Fabula gastos pelo grupo ÷ número de PJs.</li>
        <li>+ Pontos de Ultima gastos pelos vilões.</li>
        <li>Com 10 EXP ou mais: perde 10 e sobe 1 nível.</li>
      </ul>
    </div>
  )
}

export function Atributos() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  return (
    <div className="fu-attrs">
      {ATRIBUTOS.map((a) => {
        const { sigla, nome } = NOME_DO_ATRIBUTO[a]
        const atual = dadoAtual(dados, a)
        const base = dados.attributes[a]
        const baixaram = statusQueBaixam(dados, a)
        return (
          <div key={a} className="ft fu-attr">
            <span className="lb" title={nome}>
              {sigla}
            </span>
            <b
              className="fu-dado num"
              data-baixo={atual < base || undefined}
              title={
                baixaram.length
                  ? `Dado atual: base d${base} menos ${baixaram.map((s) => NOME_DO_STATUS[s].nome).join(' e ')}`
                  : 'Dado atual'
              }
            >
              d{atual}
            </b>
            {editavel ? (
              <Escolha
                rotulo={`Dado base de ${nome}`}
                opcoes={OPCOES_DE_DADO}
                valor={String(base)}
                formato="botoes"
                compacta
                className="fu-base"
                aoMudar={(v) => v && mudarDados({ attributes: { [a]: Number(v) as Dado } })}
              />
            ) : (
              <span className="fx-pq">base d{base}</span>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** Os seis status. O dono e o mestre ligam e desligam (o mestre, também na ficha de um jogador). */
export function Status() {
  const { dados, mudarDados, mestre, mudarComoMestre } = useFu()
  const editavel = useEdicao()
  const pode = editavel || mestre
  const mudar = editavel ? mudarDados : mudarComoMestre
  return (
    <div className="fu-status">
      {STATUS.map((s) => {
        const { nome, dica } = NOME_DO_STATUS[s]
        const siglas = ATRIBUTOS_DO_STATUS[s].map((a) => NOME_DO_ATRIBUTO[a].sigla).join(' e ')
        // Imune: o status não pega (e o que já estava marcado não conta, p. 94).
        const imune = imuneAoStatus(dados, s)
        return (
          <button
            key={s}
            type="button"
            className="fu-status-bt"
            aria-pressed={dados.statuses[s] && !imune}
            title={imune ? `Imune: ${origensDaImunidade(dados)[s].join('; ')}` : dica}
            disabled={!pode || (imune && !dados.statuses[s])}
            onClick={() => mudar({ statuses: { [s]: !dados.statuses[s] } })}
          >
            {nome}
            <span className="fu-status-attr">{imune ? 'imune' : `−${siglas}`}</span>
          </button>
        )
      })}
    </div>
  )
}

/** "DEX d8 · +1 · Dodge": a base e as parcelas (a dica e a linha de baixo do número). */
const comParcelas = (base: string, parcelas: string) => (parcelas ? `${base} · ${parcelas}` : base)

export function Defesas() {
  const { dados } = useFu()
  const ini = initiative(dados)
  const p = parcelasDaFicha(dados)
  const fixa = defesaFixaDaArmadura(dados)
  const def = comParcelas(
    fixa ? `${fixa.origem} ${fixa.valor}` : `DES d${dadoAtual(dados, 'dex')}`,
    textoDasParcelas(p.defense),
  )
  const mdef = comParcelas(`AST d${dadoAtual(dados, 'ins')}`, textoDasParcelas(p.magicDefense))
  const textoIni = textoDasParcelas(p.initiative)
  return (
    <div className="fx-tiles fx-tiles3">
      <div className="ft">
        <span className="lb">Defesa</span>
        <b className="fx-val num" title={`Defesa: ${def}`}>
          {defense(dados)}
        </b>
        <span className="fx-pq">{def}</span>
      </div>
      <div className="ft">
        <span className="lb">Def. Mágica</span>
        <b className="fx-val num" title={`Defesa Mágica: ${mdef}`}>
          {magicDefense(dados)}
        </b>
        <span className="fx-pq">{mdef}</span>
      </div>
      <div className="ft">
        <span className="lb">Iniciativa</span>
        <b className="fx-val num" title={textoIni ? `Iniciativa: ${textoIni}` : 'Iniciativa'}>
          {ini >= 0 ? `+${ini}` : ini}
        </b>
        <span className="fx-pq">{textoIni || 'sem armadura'}</span>
      </div>
    </div>
  )
}

export function Anotacoes() {
  const { ficha, mudarNotas } = useFu()
  const texto = typeof ficha.notes.text === 'string' ? ficha.notes.text : ''
  return (
    <div className="fx-anot">
      <TextoLongo
        className="fx-anot-txt"
        rotulo="Anotações"
        placeholder="Nomes, lugares, pistas, o que fazer na próxima sessão..."
        valor={texto}
        aoMudar={(text) => mudarNotas({ text })}
      />
      <span className="fx-pq">Só você e o mestre veem as anotações.</span>
    </div>
  )
}
