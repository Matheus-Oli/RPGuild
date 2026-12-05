import { useState } from 'react'
import { CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { SeletorDeProficiencia } from '../../../componentes/SeletorDeProficiencia'
import { useEdicao } from '../../../componentes/edicao'
import { Rolavel } from '../../../componentes/Rolavel'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import {
  bonusDeProficiencia,
  classeDeArmadura,
  comSinal,
  deslocamento,
  iniciativa,
  modDoAtributo,
  nivelNaPericia,
  passiva,
  pericia,
  proficienteNaSalvaguarda,
  salvaguarda,
  valorDoAtributo,
} from '../calculos'
import {
  ATRIBUTOS,
  NIVEIS_DE_PERICIA,
  NIVEIS_DE_SALVAGUARDA,
  PERICIAS,
  TAMANHOS,
  type Atributo,
  type DadosDnd2024,
  type Pericia,
  type Proficiencia,
  type Tamanho,
} from '../dados'
import { DICAS } from '../dicas'
import {
  ATRIBUTO_DA_PERICIA,
  CONDICAO,
  NIVEL_DE_PERICIA,
  NIVEL_DE_SALVAGUARDA,
  NOME_DA_PERICIA,
  NOME_DO_ATRIBUTO,
  NOME_DO_TAMANHO,
} from '../textos'
import { testeDeAtributo, testeDeIniciativa, testeDePericia, testeDeSalvaguarda } from '../testes'
import { useDnd } from '../useDnd'

/** Metros com vírgula ("9 m", "4,5 m"). */
const metros = (m: number) => `${String(m).replace('.', ',')} m`

/**
 * Deslocamento opcional, em metros: como o `CampoNumerico` (rascunho enquanto digita, salva ao sair
 * ou com Enter), mas vazio vale "sem esse deslocamento" (null tira a chave do `data`).
 */
function CampoDeMetros({
  valor,
  aoMudar,
  rotulo,
}: {
  valor: number | undefined
  aoMudar: (v: number | null) => void
  rotulo: string
}) {
  const editavel = useEdicao()
  const [rascunho, setRascunho] = useState<string | null>(null)
  const mostrado = valor === undefined ? '' : metros(valor)
  if (!editavel)
    return (
      <span className="ed ed-ro" aria-label={rotulo}>
        {mostrado || '—'}
      </span>
    )

  const confirmar = () => {
    if (rascunho === null) return
    setRascunho(null)
    const texto = rascunho.replace(/m/i, '').trim().replace(',', '.')
    if (!texto) {
      if (valor !== undefined) aoMudar(null)
      return
    }
    const lido = Number(texto)
    if (!Number.isFinite(lido) || lido < 0) return
    const novo = Math.min(999, lido)
    if (novo !== valor) aoMudar(novo)
  }

  return (
    <input
      className="ed"
      inputMode="decimal"
      aria-label={rotulo}
      placeholder="—"
      value={rascunho ?? mostrado}
      onChange={(e) => setRascunho(e.target.value)}
      onFocus={(e) => e.target.select()}
      onBlur={confirmar}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') {
          setRascunho(null)
          e.currentTarget.blur()
        }
      }}
    />
  )
}

/** Troca as entradas de `extraProficiencies` daqueles tipos e chave pelas novas (vazio = tira). */
function trocarProficiencias(
  d: DadosDnd2024,
  tipos: Proficiencia['type'][],
  chave: string,
  novas: Proficiencia[],
) {
  return {
    extraProficiencies: [
      ...d.extraProficiencies.filter((p) => !(tipos.includes(p.type) && p.key === chave)),
      ...novas,
    ],
  }
}

const proficienciasDaSalvaguarda = (
  a: Atributo,
  nivel: (typeof NIVEIS_DE_SALVAGUARDA)[number],
): Proficiencia[] =>
  nivel === 'proficient'
    ? [{ type: 'save', key: a, name: `Salvaguarda de ${NOME_DO_ATRIBUTO[a].nome}` }]
    : []

const proficienciasDaPericia = (
  p: Pericia,
  nivel: (typeof NIVEIS_DE_PERICIA)[number],
): Proficiencia[] => [
  ...(nivel === 'none' ? [] : [{ type: 'skill' as const, key: p, name: NOME_DA_PERICIA[p] }]),
  ...(nivel === 'expert' ? [{ type: 'expertise' as const, key: p, name: NOME_DA_PERICIA[p] }] : []),
]

export function Atributos() {
  const { dados, mudarDados } = useDnd()
  const { podeRolar } = useRolarNaFicha()
  return (
    <div className="fx-attrs" data-tour={podeRolar ? 'ficha-rolar' : undefined}>
      {ATRIBUTOS.map((a) => {
        const { sigla, nome } = NOME_DO_ATRIBUTO[a]
        const base = dados.abilities.base[a]
        const total = valorDoAtributo(dados, a)
        return (
          <div key={a} className="ft fx-attr">
            <span className="lb" title={nome}>
              {sigla}
            </span>
            <Rolavel teste={testeDeAtributo(dados, a)} className="fx-mod num">
              <span className="sr-only">Modificador de {nome}: </span>
              {comSinal(modDoAtributo(dados, a))}
            </Rolavel>
            {/* O número é a base; com aumentos ou ajustes, o total aparece embaixo. */}
            <CampoNumerico
              className="fx-pill num"
              rotulo={`Valor base de ${nome}`}
              valor={base}
              min={1}
              max={30}
              aoMudar={(v) => mudarDados({ abilities: { method: 'manual', base: { [a]: v } } })}
            />
            {total !== base && (
              <span className="fx-pq num" title="Base mais aumentos e ajustes">
                Total {total}
              </span>
            )}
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
  const insp = dados.inspiration
  const walk = dados.manual.speedMeters.walk
  const total = deslocamento(dados)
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
          <span className="fx-val" aria-label="Classe de armadura">
            {classeDeArmadura(dados)}
          </span>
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
          <CampoNumerico
            className="fx-val"
            decimal
            rotulo="Deslocamento, em metros"
            title={total === walk ? undefined : `Com os ajustes: ${metros(total)}`}
            valor={walk}
            min={0}
            max={999}
            aoMudar={(v) => mudarDados({ manual: { speedMeters: { walk: v } } })}
          />
        </div>
        <button
          type="button"
          className="ft"
          aria-pressed={insp}
          disabled={!editavel}
          onClick={() => mudarDados({ inspiration: !insp })}
        >
          <span className="lb">
            Inspiração
            <DicaInfo texto={DICAS.inspiracao} />
          </span>
          <span className="fx-insp" />
        </button>
      </div>
      <ResumoDasCondicoes />
    </>
  )
}

export function Sentidos() {
  const { dados, mudarDados } = useDnd()
  const editavel = useEdicao()
  const linha = (rotulo: string, valor: number) => (
    <div className="ft fx-linha">
      <span>{rotulo}</span>
      <b>{valor}</b>
    </div>
  )
  // Vazio = sem esse deslocamento (a chave sai do `data`).
  const mov = (chave: 'swim' | 'climb' | 'fly', rotulo: string, aria: string) => {
    const valor = dados.manual.speedMeters[chave]
    return (
      <div className="ft fx-linha">
        <span>{rotulo}</span>
        <CampoDeMetros
          rotulo={`${aria}, em metros`}
          valor={valor}
          aoMudar={(v) => mudarDados({ manual: { speedMeters: { [chave]: v } } })}
        />
      </div>
    )
  }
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
            valor={dados.manual.senses.darkvision}
            aoMudar={(v) => mudarDados({ manual: { senses: { darkvision: v } } })}
          />
        </div>
      </div>
      <div className="ft fx-linha fx-outros">
        <span>Outros sentidos</span>
        <CampoDeTexto
          rotulo="Outros sentidos"
          placeholder="Ex.: Percepção às cegas 3 m"
          valor={dados.manual.senses.other}
          aoMudar={(v) => mudarDados({ manual: { senses: { other: v } } })}
        />
      </div>
      <div className="lb fx-sub">Movimento e tamanho</div>
      <div className="fx-sent num">
        {mov('swim', 'Natação', 'Deslocamento de natação')}
        {mov('climb', 'Escalada', 'Deslocamento de escalada')}
        {mov('fly', 'Voo', 'Deslocamento de voo')}
        <div className="ft fx-linha fx-linha-l">
          <span>Tamanho</span>
          {editavel ? (
            <select
              className="ed fx-tam"
              aria-label="Tamanho"
              value={dados.manual.size}
              onChange={(e) => mudarDados({ manual: { size: e.target.value as Tamanho } })}
            >
              {TAMANHOS.map((t) => (
                <option key={t} value={t}>
                  {NOME_DO_TAMANHO[t]}
                </option>
              ))}
            </select>
          ) : (
            <b className="fx-tam">{NOME_DO_TAMANHO[dados.manual.size]}</b>
          )}
        </div>
      </div>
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
            valor={proficienteNaSalvaguarda(dados, a) ? 'proficient' : 'none'}
            niveis={NIVEIS_DE_SALVAGUARDA}
            rotulos={NIVEL_DE_SALVAGUARDA}
            nome={NOME_DO_ATRIBUTO[a].nome}
            aoMudar={(v) =>
              mudarDados((d) =>
                trocarProficiencias(d, ['save'], a, proficienciasDaSalvaguarda(a, v)),
              )
            }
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
            valor={nivelNaPericia(dados, p)}
            niveis={NIVEIS_DE_PERICIA}
            rotulos={NIVEL_DE_PERICIA}
            nome={NOME_DA_PERICIA[p]}
            aoMudar={(v) =>
              mudarDados((d) =>
                trocarProficiencias(d, ['skill', 'expertise'], p, proficienciasDaPericia(p, v)),
              )
            }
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
