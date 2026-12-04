import { CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { SeletorDeProficiencia } from '../../../componentes/SeletorDeProficiencia'
import { useEdicao } from '../../../componentes/edicao'
import { Rolavel } from '../../../componentes/Rolavel'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import {
  bonusDeProficiencia,
  comSinal,
  iniciativa,
  modDoAtributo,
  passiva,
  pericia,
  salvaguarda,
} from '../calculos'
import { ATRIBUTOS, NIVEIS_DE_PERICIA, NIVEIS_DE_SALVAGUARDA, PERICIAS } from '../dados'
import { DICAS } from '../dicas'
import {
  ATRIBUTO_DA_PERICIA,
  CONDICAO,
  NIVEL_DE_PERICIA,
  NIVEL_DE_SALVAGUARDA,
  NOME_DA_PERICIA,
  NOME_DO_ATRIBUTO,
  TAMANHOS,
} from '../textos'
import { testeDeAtributo, testeDeIniciativa, testeDePericia, testeDeSalvaguarda } from '../testes'
import { useDnd } from '../useDnd'

export function Atributos() {
  const { dados, mudarDados } = useDnd()
  const { podeRolar } = useRolarNaFicha()
  return (
    <div className="fx-attrs" data-tour={podeRolar ? 'ficha-rolar' : undefined}>
      {ATRIBUTOS.map((a) => {
        const { sigla, nome } = NOME_DO_ATRIBUTO[a]
        return (
          <div key={a} className="ft fx-attr">
            <span className="lb" title={nome}>
              {sigla}
            </span>
            <Rolavel teste={testeDeAtributo(dados, a)} className="fx-mod num">
              <span className="sr-only">Modificador de {nome}: </span>
              {comSinal(modDoAtributo(dados, a))}
            </Rolavel>
            <CampoNumerico
              className="fx-pill num"
              rotulo={`Valor de ${nome}`}
              valor={dados.abilities[a]}
              min={1}
              max={30}
              aoMudar={(v) => mudarDados({ abilities: { [a]: v } })}
            />
          </div>
        )
      })}
    </div>
  )
}

/** As condições ativas e a exaustão, em pílulas (no card Combate). */
export function ResumoDasCondicoes() {
  const { dados } = useDnd()
  const nomes = [
    ...dados.conditions.map((c) => CONDICAO[c].nome),
    ...(dados.exhaustion ? [`Exaustão ${dados.exhaustion}`] : []),
  ]
  return (
    <div className="fx-cond">
      <span className="lb">Condições</span>
      {nomes.map((n) => (
        <span key={n} className="fx-chip cd-chip">
          {n}
        </span>
      ))}
      {!nomes.length && <span className="fx-pq">Nenhuma</span>}
    </div>
  )
}

export function Combate() {
  const { dados, mudarDados } = useDnd()
  const editavel = useEdicao()
  const insp = dados.combat.inspiration
  return (
    <>
      <div className="fx-tiles num">
        <Rolavel teste={testeDeIniciativa(dados)} className="ft" como="div">
          <span className="lb">Iniciativa</span>
          <span className="fx-val">{comSinal(iniciativa(dados))}</span>
        </Rolavel>
        <div className="ft fx-ca">
          <svg
            className="fx-escudo"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M50 3 L95 16 L92 58 Q85 84 50 97 Q15 84 8 58 L5 16 Z" />
          </svg>
          <span className="lb">
            CA
            <DicaInfo texto={DICAS.ca} />
          </span>
          <CampoNumerico
            className="fx-val"
            rotulo="Classe de armadura"
            valor={dados.combat.ac}
            min={0}
            max={99}
            aoMudar={(v) => mudarDados({ combat: { ac: v } })}
          />
        </div>
        <div className="ft">
          <span className="lb">
            Proficiência
            <DicaInfo texto={DICAS.proficiencia} />
          </span>
          <span className="fx-val">{comSinal(bonusDeProficiencia(dados))}</span>
        </div>
        <div className="ft">
          <span className="lb">
            Desloc.
            <DicaInfo texto={DICAS.deslocamento} />
          </span>
          <CampoDeTexto
            className="fx-val"
            rotulo="Deslocamento"
            valor={dados.combat.speed}
            aoMudar={(v) => mudarDados({ combat: { speed: v } })}
          />
        </div>
        <button
          type="button"
          className="ft"
          aria-pressed={insp}
          disabled={!editavel}
          onClick={() => mudarDados({ combat: { inspiration: !insp } })}
        >
          <span className="lb">
            Inspiração
            <DicaInfo texto={DICAS.inspiracao} />
          </span>
          <span className="fx-insp" />
        </button>
      </div>
      <label className="fx-extra">
        <span className="fx-pq">Bônus extra na iniciativa</span>
        <CampoNumerico
          className="fx-extra-in num"
          rotulo="Bônus extra na iniciativa"
          valor={dados.combat.initiativeBonus}
          min={-99}
          max={99}
          aoMudar={(v) => mudarDados({ combat: { initiativeBonus: v } })}
        />
      </label>
      <ResumoDasCondicoes />
    </>
  )
}

export function Sentidos() {
  const { dados, mudarDados } = useDnd()
  const linha = (rotulo: string, valor: number) => (
    <div className="ft fx-linha">
      <span>{rotulo}</span>
      <b>{valor}</b>
    </div>
  )
  const mov = (chave: 'swim' | 'climb' | 'fly', rotulo: string, aria: string) => (
    <div className="ft fx-linha">
      <span>{rotulo}</span>
      <CampoDeTexto
        rotulo={aria}
        placeholder="—"
        valor={dados.movement[chave]}
        aoMudar={(v) => mudarDados({ movement: { [chave]: v } })}
      />
    </div>
  )
  return (
    <>
      <div className="fx-sent num">
        {linha('Percepção passiva', passiva(dados, 'perception'))}
        {linha('Investigação passiva', passiva(dados, 'investigation'))}
        {linha('Intuição passiva', passiva(dados, 'insight'))}
        <div className="ft fx-linha">
          <span>Visão no escuro</span>
          <CampoDeTexto
            rotulo="Visão no escuro"
            placeholder="—"
            valor={dados.senses.darkvision}
            aoMudar={(v) => mudarDados({ senses: { darkvision: v } })}
          />
        </div>
      </div>
      <div className="ft fx-linha fx-outros">
        <span>Outros sentidos</span>
        <CampoDeTexto
          rotulo="Outros sentidos"
          placeholder="Ex.: Percepção às cegas 3 m"
          valor={dados.senses.other}
          aoMudar={(v) => mudarDados({ senses: { other: v } })}
        />
      </div>
      <div className="lb fx-sub">Movimento e tamanho</div>
      <div className="fx-sent num">
        {mov('swim', 'Natação', 'Deslocamento de natação')}
        {mov('climb', 'Escalada', 'Deslocamento de escalada')}
        {mov('fly', 'Voo', 'Deslocamento de voo')}
        <div className="ft fx-linha fx-linha-l">
          <span>Tamanho</span>
          <CampoDeTexto
            className="fx-tam"
            list="dnd-tamanhos"
            rotulo="Tamanho"
            valor={dados.movement.size}
            aoMudar={(v) => mudarDados({ movement: { size: v } })}
          />
        </div>
      </div>
      <datalist id="dnd-tamanhos">
        {TAMANHOS.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <p className="cr-nota">
        Sem deslocamento próprio, nadar e escalar custam 1 m extra por metro.
      </p>
    </>
  )
}

export function Salvaguardas() {
  const { dados, mudarDados } = useDnd()
  return (
    <>
      {ATRIBUTOS.map((a) => (
        <div key={a} className="fx-row num">
          <SeletorDeProficiencia
            valor={dados.saves[a]}
            niveis={NIVEIS_DE_SALVAGUARDA}
            rotulos={NIVEL_DE_SALVAGUARDA}
            nome={NOME_DO_ATRIBUTO[a].nome}
            aoMudar={(v) => mudarDados({ saves: { [a]: v } })}
          />
          <span className="fx-nome">{NOME_DO_ATRIBUTO[a].nome}</span>
          <Rolavel teste={testeDeSalvaguarda(dados, a)} className="fx-bonus">
            {comSinal(salvaguarda(dados, a))}
          </Rolavel>
        </div>
      ))}
      <p className="cr-nota pr-exp">
        <i className="pr-d1" /> Proficiente: soma +{bonusDeProficiencia(dados)} na salvaguarda.
        Clique no losango para marcar.
        <DicaInfo texto={DICAS.salvaguarda} />
      </p>
    </>
  )
}

export function Pericias() {
  const { dados, mudarDados } = useDnd()
  const prof = bonusDeProficiencia(dados)
  return (
    <>
      <div className="pr-leg">
        <span>
          <i className="d0" />
          Sem treino
        </span>
        <span>
          <i className="d1" />
          Proficiente <b>+{prof}</b>
        </span>
        <span>
          <i className="d2" />
          Especialista <b>+{2 * prof}</b>
        </span>
        <DicaInfo texto={DICAS.pericia} />
      </div>
      <p className="cr-nota pr-exp">
        Sem treino: só o modificador do atributo. Proficiente: o personagem é treinado e soma o
        bônus de proficiência. Especialista: domina a perícia e soma o dobro. Clique no losango para
        mudar.
      </p>
      {PERICIAS.map((p) => (
        <div key={p} className="fx-row num">
          <SeletorDeProficiencia
            valor={dados.skills[p]}
            niveis={NIVEIS_DE_PERICIA}
            rotulos={NIVEL_DE_PERICIA}
            nome={NOME_DA_PERICIA[p]}
            aoMudar={(v) => mudarDados({ skills: { [p]: v } })}
          />
          <span className="fx-atr">{NOME_DO_ATRIBUTO[ATRIBUTO_DA_PERICIA[p]].sigla}</span>
          <span className="fx-nome">{NOME_DA_PERICIA[p]}</span>
          <Rolavel teste={testeDePericia(dados, p)} className="fx-bonus">
            {comSinal(pericia(dados, p))}
          </Rolavel>
        </div>
      ))}
    </>
  )
}
