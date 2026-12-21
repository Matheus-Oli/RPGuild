import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { CampoNumerico } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { useEdicao } from '../../../componentes/edicao'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import {
  acoesDaFicha,
  alvoDaMistura,
  danoDaMistura,
  efeitoDoD20,
  EFEITOS_QUAISQUER,
  IP_DA_MAGISFERA,
  IP_DO_MAGICANHAO,
  MISTURAS,
  MP_DA_SOBREPOSICAO,
  NOME_DO_MAGICANHAO,
  numerosDaCura,
  quantasMagisferas,
  textoDoEfeito,
  TIPOS_DO_MAGICANHAO,
  type AcaoDaSkill,
  type LinhaDaMistura,
} from '../acoes'
import { receberDano } from '../conflito'
import { ATRIBUTOS, STATUS, type Atributo, type DadosFu } from '../dados'
import { FEITICOS, feiticoParaAFicha } from '../feiticos'
import { itemLivre } from '../inventario'
import { armasNasMaos, slTotal, temHeroica, type ArmaNaMao } from '../motor'
import { atualDa, dadoAtual, perder, recuperar, temDosagemPrecisa } from '../regras'
import { ataqueDaArma, bonusNoOposto, checkDoPar, nomeDoPar } from '../testes'
import { useFu } from '../useFu'
import { Lancar } from './Feiticos'
import { MandarEfeito } from './MandarEfeito'
import { efeito as novoEfeito } from '../efeitosRecebidos'
import { NOME_DO_ATRIBUTO, nomeDoCodigo, deDano } from '../textos'

/**
 * As Skills de ação do livro básico com botão (decisão 1B): gastam o custo, rolam o Check quando a
 * Skill pede e mostram o efeito. Mais Shadow Strike e Breach (que atacam) e as ações dos Gadgets
 * (Alchemy e Magitech). Fica no topo do card Ações de conflito.
 */
export function AcoesDasSkills() {
  const { dados } = useFu()
  // Alta Velocidade tem botão próprio (ataque livre, Impedimento ou Objetivo, com +NP).
  const acoes = acoesDaFicha(dados).filter((a) => a.skill !== 'high-speed')
  const velocidade = slTotal(dados, 'high-speed') > 0
  const sombrio = slTotal(dados, 'shadow-strike') > 0
  const brecha = slTotal(dados, 'breach') > 0
  const alquimia = dados.gadgets.alchemy
  const tecnomagia = dados.gadgets.magitech
  if (!acoes.length && !velocidade && !sombrio && !brecha && !alquimia && !tecnomagia) return null
  return (
    <div className="flex flex-col gap-2">
      <span className="lb">Poderes de ação</span>
      <ul className="fu-acoes">
        {velocidade && <AltaVelocidade />}
        {sombrio && <ShadowStrike />}
        {brecha && <Breach />}
        {acoes.map((a) => (
          <ItemDaAcao key={a.skill} a={a} />
        ))}
        {alquimia > 0 && <Alquimia degrau={alquimia} />}
        {tecnomagia > 0 && <Tecnomagia degrau={tecnomagia} />}
      </ul>
    </div>
  )
}

const Aviso = ({ texto }: { texto: string }) =>
  texto ? (
    <p className="fu-uso m-0" role="status">
      {texto}
    </p>
  ) : null

/** O que falta para pagar (null = dá). */
function faltaPara(
  d: DadosFu,
  { mp = 0, ip = 0, fp = 0 }: { mp?: number; ip?: number; fp?: number },
) {
  if (mp > atualDa(d, 'mp')) return `Faltam ${mp - atualDa(d, 'mp')} PM`
  if (ip > atualDa(d, 'ip')) return `Faltam ${ip - atualDa(d, 'ip')} PI`
  if (fp > d.fabulaPoints) return 'Falta Ponto de Fabula'
  return null
}

const textoDoCusto = ({ mp = 0, ip = 0, fp = 0 }: { mp?: number; ip?: number; fp?: number }) =>
  [mp ? `${mp} PM` : '', ip ? `${ip} PI` : '', fp ? `${fp} Ponto de Fabula` : '']
    .filter(Boolean)
    .join(' e ') || 'sem custo'

function ItemDaAcao({ a }: { a: AcaoDaSkill }) {
  const { dados, ficha, mudarDados } = useFu()
  const editavel = useEdicao()
  const { podeRolar, rolar } = useRolarNaFicha()
  const sl = slTotal(dados, a.skill)
  const [passos, setPassos] = useState(1)
  const [digitado, setDigitado] = useState(0)
  const [aviso, setAviso] = useState('')
  const [usou, setUsou] = useState(false)
  const [escolha, setEscolha] = useState(a.alvo?.escolha?.opcoes[0]?.valor ?? '')
  const n = a.passos ? Math.max(1, Math.min(passos, a.passos.max(sl))) : 0
  const custo = {
    mp: (a.custo.mp ?? 0) + (a.passos ? a.passos.mp * n : 0) + (a.digitado ? digitado : 0),
    fp: a.custo.fp ?? 0,
  }
  const falta = faltaPara(dados, custo)

  const usar = async () => {
    if (falta) return
    if (a.teste) {
      const extra = (a.teste.maisSl ? sl : 0) + (a.teste.oposto ? bonusNoOposto(dados) : 0)
      const r = await rolar(
        checkDoPar(
          dados,
          a.teste.par,
          `${a.nome} · ${nomeDoPar(a.teste.par)}${a.teste.oposto ? ' · teste oposto' : ''}`,
          extra,
        ),
      )
      if (!r) return
    }
    mudarDados((d) => ({
      ...(custo.mp ? perder(d, 'mp', custo.mp) : {}),
      ...(custo.fp ? { fabulaPoints: d.fabulaPoints - custo.fp } : {}),
    }))
    const contra = a.teste?.contra ? ` Compare com ${a.teste.contra}.` : ''
    setAviso(`${a.nome} (−${textoDoCusto(custo)}).${contra} ${a.efeito(sl, n)}`)
    setUsou(true)
  }

  const teste = a.teste
    ? ` · ${nomeDoPar(a.teste.par)}${a.teste.maisSl ? ` +${sl}` : ''}${a.teste.oposto ? ', oposto' : ''}`
    : ''
  return (
    <li className="fu-acao">
      <b>
        {a.nome} <span className="fx-pq">(NP {sl})</span>
      </b>
      <span className="fx-pq">
        {a.quando} · {textoDoCusto(a.custo)}
        {a.passos ? ` + ${a.passos.mp} PM por passo` : ''}
        {teste}
      </span>
      {editavel && (
        <div className="fx-row">
          {a.passos && a.passos.max(sl) > 1 && (
            <label className="fx-row">
              <span className="lb">{a.passos.rotulo}</span>
              <CampoNumerico
                rotulo={a.passos.rotulo}
                valor={n}
                min={1}
                max={a.passos.max(sl)}
                aoMudar={setPassos}
              />
            </label>
          )}
          {a.digitado && (
            <label className="fx-row">
              <span className="lb">{a.digitado.rotulo}</span>
              <CampoNumerico
                rotulo={a.digitado.rotulo}
                valor={digitado}
                min={0}
                max={99}
                aoMudar={setDigitado}
              />
            </label>
          )}
          <button
            type="button"
            className="fu-botao fu-rolar"
            disabled={!!falta || (!!a.teste && !podeRolar)}
            title={falta ?? undefined}
            onClick={() => void usar()}
          >
            {a.teste ? 'Usar e rolar' : 'Usar'} (−{textoDoCusto(custo)})
          </button>
        </div>
      )}
      <Aviso texto={aviso} />
      {usou && a.alvo && (
        <>
          {a.alvo.escolha && (
            <Escolha
              rotulo={a.alvo.escolha.rotulo}
              formato="botoes"
              compacta
              valor={escolha}
              opcoes={a.alvo.escolha.opcoes}
              aoMudar={(v) => v && setEscolha(v)}
            />
          )}
          <MandarEfeito
            quem={a.alvo.quem}
            efeito={novoEfeito(ficha.name, a.nome, a.alvo.efeito(sl, escolha))}
          />
        </>
      )}
    </li>
  )
}

/** Escolher a arma (das mãos) para um ataque livre. */
function EscolhaDaArma({
  armas,
  valor,
  aoMudar,
  rotulo,
}: {
  armas: ArmaNaMao[]
  valor: string
  aoMudar: (v: string) => void
  rotulo: string
}) {
  return (
    <Escolha
      rotulo={rotulo}
      compacta
      valor={valor}
      opcoes={armas.map((a) => ({ valor: a.mao, rotulo: a.nome }))}
      aoMudar={aoMudar}
    />
  )
}

const MP_DA_ALTA_VELOCIDADE = 10
/** Silent Hunter (Natural Fantasy): o ataque livre da Alta Velocidade com estas armas causa 5 × NP a mais. */
const ARMAS_DO_CACADOR = ['bow', 'spear', 'thrown']

/**
 * Alta Velocidade (Rogue): no começo do conflito, 10 PM e uma opção com +NP no teste: ataque livre
 * (com a arma), Impedimento ou Objetivo (com os dois atributos escolhidos).
 */
function AltaVelocidade() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const { podeRolar, rolar } = useRolarNaFicha()
  const sl = slTotal(dados, 'high-speed')
  const armas = armasNasMaos(dados)
  const [opcao, setOpcao] = useState<'ataque' | 'hinder' | 'objective'>(
    armas.length ? 'ataque' : 'hinder',
  )
  const [mao, setMao] = useState('')
  const [a1, setA1] = useState<Atributo>('dex')
  const [a2, setA2] = useState<Atributo>('ins')
  const [aviso, setAviso] = useState('')
  const arma = armas.find((a) => a.mao === mao) ?? armas[0]
  const falta = faltaPara(dados, { mp: MP_DA_ALTA_VELOCIDADE })
  const cacador =
    temHeroica(dados, 'silent-hunter') > 0 &&
    !!arma &&
    ARMAS_DO_CACADOR.includes(arma.numeros.categoria)
  const danoDoCacador = cacador ? 5 * sl : 0

  const usar = async () => {
    if (falta) return
    if (opcao === 'ataque') {
      if (!arma) return
      const r = await rolar(ataqueDaArma(dados, arma, { precisao: sl, extra: danoDoCacador }))
      if (!r) return
    } else {
      const nome = opcao === 'hinder' ? 'Impedimento' : 'Objetivo'
      const r = await rolar(
        checkDoPar(
          dados,
          [a1, a2],
          `Alta Velocidade · ${nome} · ${nomeDoPar([a1, a2])} +${sl}`,
          sl,
        ),
      )
      if (!r) return
    }
    mudarDados((d) => perder(d, 'mp', MP_DA_ALTA_VELOCIDADE))
    setAviso(
      opcao === 'ataque'
        ? `Alta Velocidade (−10 PM): ataque livre com ${arma?.nome}, +${sl} na Precisão${danoDoCacador ? ` e +${danoDoCacador} de dano (Caçador Silencioso; o alvo não faz ataques livres até o fim do turno)` : ''}.`
        : `Alta Velocidade (−10 PM): ${opcao === 'hinder' ? 'Impedimento contra ND 10' : 'Objetivo'}, +${sl} no teste.`,
    )
  }

  const atributos = ATRIBUTOS.map((a) => ({ valor: a, rotulo: NOME_DO_ATRIBUTO[a].sigla }))
  return (
    <li className="fu-acao">
      <b>
        Alta Velocidade <span className="fx-pq">(NP {sl})</span>
      </b>
      <span className="fx-pq">
        No começo do conflito, antes da primeira rodada · 10 PM · ataque livre, Impedimento ou
        Objetivo, com +{sl} no teste.
      </span>
      {editavel && podeRolar && (
        <div className="fx-row">
          <Escolha
            rotulo="Opção da Alta Velocidade"
            formato="botoes"
            compacta
            valor={opcao}
            opcoes={[
              ...(armas.length ? [{ valor: 'ataque', rotulo: 'Ataque livre' }] : []),
              { valor: 'hinder', rotulo: 'Impedimento' },
              { valor: 'objective', rotulo: 'Objetivo' },
            ]}
            aoMudar={(v) => v && setOpcao(v as typeof opcao)}
          />
          {opcao === 'ataque' && arma ? (
            <EscolhaDaArma
              rotulo="Arma do ataque livre"
              armas={armas}
              valor={arma.mao}
              aoMudar={setMao}
            />
          ) : (
            <>
              <Escolha
                rotulo="Primeiro atributo"
                formato="botoes"
                compacta
                valor={a1}
                opcoes={atributos}
                aoMudar={(v) => v && setA1(v as Atributo)}
              />
              <Escolha
                rotulo="Segundo atributo"
                formato="botoes"
                compacta
                valor={a2}
                opcoes={atributos}
                aoMudar={(v) => v && setA2(v as Atributo)}
              />
            </>
          )}
          <button
            type="button"
            className="fu-botao fu-rolar"
            disabled={!!falta || (opcao === 'ataque' && !arma)}
            title={falta ?? undefined}
            onClick={() => void usar()}
          >
            Usar e rolar (−10 PM)
          </button>
        </div>
      )}
      <Aviso texto={aviso} />
    </li>
  )
}

/** Shadow Strike (Darkblade): rola o dado de MIG, perde esse HP e, se não cair a 0, ataca. */
function ShadowStrike() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const { podeRolar, rolar } = useRolarNaFicha()
  const sl = slTotal(dados, 'shadow-strike')
  const armas = armasNasMaos(dados)
  const [mao, setMao] = useState('')
  const [aviso, setAviso] = useState('')
  const arma = armas.find((a) => a.mao === mao) ?? armas[0]
  const dado = dadoAtual(dados, 'mig')

  const usar = async () => {
    if (!arma) return
    const r = await rolar({
      categoria: 'other',
      key: 'shadow-strike',
      label: `Golpe das Sombras · d${dado} de VIG`,
      formula: `1d${dado}`,
      usaD20: false,
    })
    if (!r || r.total == null) return
    const v = r.total
    const sobra = atualDa(dados, 'hp') - v
    mudarDados((d) => perder(d, 'hp', v))
    if (sobra <= 0) return setAviso(`Golpe das Sombras: perdeu ${v} PV e caiu a 0; sem ataque.`)
    await rolar(ataqueDaArma(dados, arma, { extra: sl + v, tipo: 'dark' }))
    setAviso(
      `Golpe das Sombras: perdeu ${v} PV; ataque livre com ${arma.nome}, +${sl + v} de dano de trevas se acertar.`,
    )
  }

  return (
    <li className="fu-acao">
      <b>
        Golpe das Sombras <span className="fx-pq">(NP {sl})</span>
      </b>
      <span className="fx-pq">
        Ação · rola d{dado} (VIG), perde esse PV e faz um ataque livre: +NP + o rolado de dano,
        trevas.
      </span>
      {editavel && podeRolar && arma && (
        <div className="fx-row">
          <EscolhaDaArma
            rotulo="Arma do Golpe das Sombras"
            armas={armas}
            valor={arma.mao}
            aoMudar={setMao}
          />
          <button type="button" className="fu-botao fu-rolar" onClick={() => void usar()}>
            Usar e rolar
          </button>
        </div>
      )}
      <Aviso texto={aviso} />
    </li>
  )
}

/** Breach (Weaponmaster): 5 MP e um ataque livre corpo a corpo num alvo; se acertar, sem dano. */
function Breach() {
  const { dados, ficha, mudarDados } = useFu()
  const editavel = useEdicao()
  const { podeRolar, rolar } = useRolarNaFicha()
  const sl = slTotal(dados, 'breach')
  const armas = armasNasMaos(dados).filter((a) => !a.numeros.distancia)
  const [mao, setMao] = useState('')
  const [aviso, setAviso] = useState('')
  const arma = armas.find((a) => a.mao === mao) ?? armas[0]
  const falta = faltaPara(dados, { mp: 5 })
  const [usou, setUsou] = useState(false)

  const usar = async () => {
    if (!arma || falta) return
    const r = await rolar(ataqueDaArma(dados, arma))
    if (!r) return
    mudarDados((d) => perder(d, 'mp', 5))
    setAviso(
      `Trespassar (−5 PM): se acertou, não causa dano; escolha destruir o escudo dele, ou a armadura, ou toda fonte causa +${sl * 2} de dano nele até o seu próximo turno.`,
    )
    setUsou(r.check?.passed !== false)
  }

  return (
    <li className="fu-acao">
      <b>
        Trespassar <span className="fx-pq">(NP {sl})</span>
      </b>
      <span className="fx-pq">Ação · 5 PM · ataque livre corpo a corpo num alvo só.</span>
      {editavel && podeRolar && arma && (
        <div className="fx-row">
          <EscolhaDaArma
            rotulo="Arma do Trespassar"
            armas={armas}
            valor={arma.mao}
            aoMudar={setMao}
          />
          <button
            type="button"
            className="fu-botao fu-rolar"
            disabled={!!falta}
            title={falta ?? undefined}
            onClick={() => void usar()}
          >
            Usar e rolar (−5 PM)
          </button>
        </div>
      )}
      <Aviso texto={aviso} />
      {usou && (
        <MandarEfeito
          quem="inimigo"
          efeito={novoEfeito(ficha.name, 'Trespassar', {
            note: 'Se escolheu o dano: toda fonte causa mais dano até o próximo turno de quem trespassou.',
            temporary: { kind: 'damageTaken', attribute: null, value: sl * 2, until: 'turn' },
          })}
        />
      )}
    </li>
  )
}

// ---------------------------------------------------------------- Alchemy

/**
 * Alchemy (Gadgets, p. 208–209): a ação Inventory gasta os IP da mistura e rola os d20; um vai para
 * o alvo, outro para o efeito ("Qualquer" sempre vale). Em você, a ficha aplica.
 */
function Alquimia({ degrau }: { degrau: number }) {
  const { dados, ficha, mudarDados } = useFu()
  const editavel = useEdicao()
  const { podeRolar, rolar } = useRolarNaFicha()
  const [tipo, setTipo] = useState(0)
  const [rolados, setRolados] = useState<number[]>([])
  const [dadoDoAlvo, setDadoDoAlvo] = useState('')
  const [efeito, setEfeito] = useState('')
  const [aviso, setAviso] = useState('')
  const mistura = MISTURAS[Math.min(tipo, degrau - 1)]
  const falta = faltaPara(dados, { ip: mistura.ip })

  const misturar = async () => {
    if (falta) return
    const r = await rolar({
      categoria: 'other',
      key: 'alchemy',
      label: `Alquimia · mistura ${mistura.nome.toLowerCase()}`,
      formula: `${mistura.dados}d20`,
      usaD20: false,
    })
    if (!r) return
    const valores = r.results.flatMap((t) => t.dice?.map((x) => x.value) ?? [])
    mudarDados((d) => perder(d, 'ip', mistura.ip))
    setRolados(valores)
    setDadoDoAlvo('')
    setEfeito('')
    setAviso(`Mistura ${mistura.nome.toLowerCase()} (−${mistura.ip} PI): ${valores.join(', ')}.`)
  }

  const iAlvo = dadoDoAlvo === '' ? -1 : Number(dadoDoAlvo)
  const alvo = iAlvo >= 0 ? alvoDaMistura(rolados[iAlvo]) : null
  const linha: LinhaDaMistura | null = efeito.startsWith('q')
    ? EFEITOS_QUAISQUER[Number(efeito.slice(1))]
    : efeito
      ? efeitoDoD20(rolados[Number(efeito)])
      : null
  const emVoce = alvo && (alvo.alvo === 'um' || alvo.alvo === 'todos')
  const chuva = slTotal(dados, 'potion-rain')

  // Efeitos automáticos (passo D): a mistura em outra criatura vai para a ficha dela.
  const paraAFicha = (l: LinhaDaMistura) => {
    const e = l.efeito
    const sl = slTotal(dados, 'secret-formula')
    if (e.tipo === 'dano') return { hp: -(danoDaMistura(dados.level) + sl), damageType: e.dano }
    if (e.tipo === 'cura') {
      const { hp, mp } = numerosDaCura(dados, e)
      return { hp, mp }
    }
    if (e.tipo === 'status') return { statuses: [...e.status] }
    if (e.tipo === 'limpa') return { clear: [...STATUS] }
    return { note: textoDoEfeito(dados, l) }
  }
  const aplicarEmMim = () => {
    if (!linha) return
    const e = linha.efeito
    const sl = slTotal(dados, 'secret-formula')
    mudarDados((d) => {
      if (e.tipo === 'dano') return receberDano(d, danoDaMistura(dados.level) + sl, e.dano)
      if (e.tipo === 'cura') {
        const { hp, mp } = numerosDaCura(dados, e)
        const dosagem = temDosagemPrecisa(d)
        return {
          ...(hp ? recuperar(d, 'hp', hp, undefined, dosagem) : {}),
          ...(mp ? recuperar(d, 'mp', mp, undefined, dosagem) : {}),
        }
      }
      if (e.tipo === 'status')
        return { statuses: Object.fromEntries(e.status.map((s) => [s, true])) }
      if (e.tipo === 'limpa') return { statuses: Object.fromEntries(STATUS.map((s) => [s, false])) }
      return {}
    })
    setAviso(`Aplicado em você: ${textoDoEfeito(dados, linha)}.`)
  }

  return (
    <li className="fu-acao">
      <b>
        Alquimia <span className="fx-pq">(Engenhocas)</span>
        <DicaInfo texto="Ação Inventário: gaste os PI da mistura e role os d20; um vai para a tabela de alvo, outro para a de efeito, e os outros são descartados. Os efeitos Qualquer sempre valem." />
      </b>
      {editavel && (
        <div className="fx-row">
          <Escolha
            rotulo="Mistura"
            formato="botoes"
            compacta
            valor={String(Math.min(tipo, degrau - 1))}
            opcoes={MISTURAS.slice(0, degrau).map((m, i) => ({
              valor: String(i),
              rotulo: `${m.nome} (${m.ip} PI, ${m.dados}d20)`,
            }))}
            aoMudar={(v) => setTipo(Number(v) || 0)}
          />
          <button
            type="button"
            className="fu-botao fu-rolar"
            disabled={!!falta || !podeRolar}
            title={falta ?? undefined}
            onClick={() => void misturar()}
          >
            Misturar (−{mistura.ip} PI)
          </button>
        </div>
      )}
      {editavel && rolados.length > 0 && (
        <div className="flex flex-col gap-1">
          <Escolha
            rotulo="Dado do alvo"
            compacta
            vazia="Dado do alvo…"
            valor={dadoDoAlvo}
            opcoes={rolados.map((v, i) => ({
              valor: String(i),
              rotulo: `${v}: ${alvoDaMistura(v).texto}`,
            }))}
            aoMudar={(v) => {
              setDadoDoAlvo(v)
              if (v === efeito) setEfeito('')
            }}
          />
          <Escolha
            rotulo="Efeito"
            compacta
            vazia="Efeito…"
            valor={efeito}
            opcoes={[
              ...rolados.flatMap((v, i) => {
                const e = efeitoDoD20(v)
                return e && String(i) !== dadoDoAlvo
                  ? [{ valor: String(i), rotulo: `${v}: ${textoDoEfeito(dados, e)}` }]
                  : []
              }),
              ...EFEITOS_QUAISQUER.map((e, i) => ({
                valor: `q${i}`,
                rotulo: `Qualquer: ${textoDoEfeito(dados, e)}`,
              })),
            ]}
            aoMudar={setEfeito}
          />
          {alvo && linha && (
            <p className="fx-pq m-0">
              A poção afeta {alvo.texto}: cada uma {textoDoEfeito(dados, linha)}.
              {chuva > 0 && linha.efeito.tipo === 'cura' && alvo.alvo === 'um'
                ? ` Chuva de Poções: até ${chuva} criaturas a mais, com metade em cada uma.`
                : ''}
            </p>
          )}
          {emVoce && linha && linha.efeito.tipo !== 'texto' && (
            <button type="button" className="fu-botao self-start" onClick={aplicarEmMim}>
              Aplicar em mim
            </button>
          )}
          {alvo && linha && (
            <MandarEfeito
              quem={emVoce ? 'aliado' : 'inimigo'}
              efeito={novoEfeito(
                ficha.name,
                `Alquimia: mistura ${mistura.nome.toLowerCase()}`,
                paraAFicha(linha),
              )}
            />
          )}
        </div>
      )}
      <Aviso texto={aviso} />
    </li>
  )
}

// ---------------------------------------------------------------- Magitech

/** Magitech (Gadgets, p. 210–211): Sobreposição, Magicanhão e Magisferas, pelo degrau. */
function Tecnomagia({ degrau }: { degrau: number }) {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [tipo, setTipo] = useState(TIPOS_DO_MAGICANHAO[1])
  const [aviso, setAviso] = useState('')
  const [lancando, setLancando] = useState<string | null>(null)
  const faltaMp = faltaPara(dados, { mp: MP_DA_SOBREPOSICAO })
  const faltaIp = faltaPara(dados, { ip: IP_DO_MAGICANHAO })
  const max = quantasMagisferas(dados.level)
  const esferas = dados.gadgets.magispheres.slice(0, max)
  const catalogo = FEITICOS.filter((f) => !esferas.includes(f.id))

  const sobrepor = () => {
    if (faltaMp) return
    mudarDados((d) => perder(d, 'mp', MP_DA_SOBREPOSICAO))
    setAviso(
      `Sobreposição Tecnomágica (−${MP_DA_SOBREPOSICAO} PM): o construto ou elemental não senciente com condições se livra deles, o mestre revela a ficha dele e você escolhe uma ação para ele fazer como aliado.`,
    )
  }

  const criarMagicanhao = () => {
    if (faltaIp) return
    mudarDados((d) => ({
      ...perder(d, 'ip', IP_DO_MAGICANHAO),
      inventory: {
        items: [
          ...d.inventory.items.filter((i) => i.name !== NOME_DO_MAGICANHAO),
          {
            ...itemLivre('weapon'),
            name: NOME_DO_MAGICANHAO,
            notes: 'Criado pela Tecnomagia (Engenhocas). Não pode ter características especiais.',
            stats: {
              ...itemLivre('weapon').stats,
              category: 'firearm' as const,
              accuracy: ['dex', 'ins'] as ['dex', 'ins'],
              accuracyBonus: 1,
              damage: 10,
              damageType: tipo,
              twoHanded: true,
              ranged: true,
            },
          },
        ],
      },
    }))
    setAviso(
      `Magicanhão (−${IP_DO_MAGICANHAO} PI, dano ${deDano(tipo)}): está na mochila; o anterior foi destruído. Com as duas mãos vazias, equipe e faça um ataque livre com ele.`,
    )
  }

  return (
    <li className="fu-acao">
      <b>
        Tecnomagia <span className="fx-pq">(Engenhocas)</span>
      </b>
      {editavel && (
        <div className="fx-row">
          <button
            type="button"
            className="fu-botao"
            disabled={!!faltaMp}
            title={faltaMp ?? 'Ação: um construto ou elemental não senciente com condições'}
            onClick={sobrepor}
          >
            Sobreposição (−{MP_DA_SOBREPOSICAO} PM)
          </button>
          {degrau >= 2 && (
            <>
              <Escolha
                rotulo="Tipo de dano do Magicanhão"
                formato="lista"
                compacta
                valor={tipo}
                opcoes={TIPOS_DO_MAGICANHAO.map((t) => ({ valor: t, rotulo: nomeDoCodigo(t) }))}
                aoMudar={(v) => v && setTipo(v as typeof tipo)}
              />
              <button
                type="button"
                className="fu-botao"
                disabled={!!faltaIp}
                title={
                  faltaIp ?? 'Ação Inventário: DES + AST +1, dano RA + 10, duas mãos, à distância'
                }
                onClick={criarMagicanhao}
              >
                Criar Magicanhão (−{IP_DO_MAGICANHAO} PI)
              </button>
            </>
          )}
        </div>
      )}
      {degrau >= 3 && (
        <div className="flex flex-col gap-1">
          <span className="fx-pq">
            Magisferas ({esferas.length}/{max}): ação Inventário e {IP_DA_MAGISFERA} PI lançam o
            feitiço sem gastar ação (PM e teste de Magia normais).
          </span>
          <ul className="fu-skills">
            {esferas.map((id) => {
              const x = FEITICOS.find((f) => f.id === id)
              if (!x) return null
              return (
                <li key={id} className="fu-skill flex-wrap">
                  <span className="fu-skill-nome">{x.nome}</span>
                  {editavel && (
                    <>
                      <button
                        type="button"
                        className="fu-botao"
                        aria-expanded={lancando === id}
                        onClick={() => setLancando(lancando === id ? null : id)}
                      >
                        Lançar
                      </button>
                      <button
                        type="button"
                        className="fu-botao"
                        onClick={() =>
                          mudarDados((d) => ({
                            gadgets: {
                              magispheres: d.gadgets.magispheres.filter((m) => m !== id),
                            },
                          }))
                        }
                      >
                        Tirar
                      </button>
                    </>
                  )}
                  {lancando === id && (
                    <Lancar
                      s={feiticoParaAFicha(x)}
                      ip={IP_DA_MAGISFERA}
                      aoLancar={(t) => {
                        setLancando(null)
                        setAviso(`Magisfera: ${t}`)
                      }}
                    />
                  )}
                </li>
              )
            })}
          </ul>
          {editavel && esferas.length < max && (
            <Escolha
              rotulo="Criar magisfera"
              acao
              compacta
              placeholder="Criar magisfera…"
              valor=""
              opcoes={catalogo.map((f) => ({
                valor: f.id,
                rotulo: f.nome,
                grupo: f.classe,
              }))}
              aoMudar={(id) =>
                id &&
                mudarDados((d) => ({
                  gadgets: { magispheres: [...d.gadgets.magispheres, id].slice(0, max) },
                }))
              }
            />
          )}
        </div>
      )}
      <Aviso texto={aviso} />
    </li>
  )
}
