import { useState } from 'react'
import { CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { SeletorDeProficiencia } from '../../../componentes/SeletorDeProficiencia'
import { useEdicao } from '../../../componentes/edicao'
import { Rolavel } from '../../../componentes/Rolavel'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import { comSinal } from '../calculos'
import {
  ATRIBUTOS,
  NIVEIS_DE_PERICIA,
  NIVEIS_DE_SALVAGUARDA,
  PERICIAS,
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
  NOME_DO_SENTIDO,
  NOME_DO_TAMANHO,
} from '../textos'
import { testeDeAtributo, testeDeIniciativa, testeDePericia, testeDeSalvaguarda } from '../testes'
import { useDnd, useNumeros } from '../useDnd'
import { DicaDoNumero } from './DicaDoNumero'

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
  const n = useNumeros()
  const { podeRolar } = useRolarNaFicha()
  return (
    <div className="fx-attrs" data-tour={podeRolar ? 'ficha-rolar' : undefined}>
      {ATRIBUTOS.map((a) => {
        const { sigla, nome } = NOME_DO_ATRIBUTO[a]
        const base = dados.abilities.base[a]
        const total = n.atributos[a].valor.valor
        return (
          <div key={a} className="ft fx-attr">
            <span className="lb" title={nome}>
              {sigla}
              <DicaDoNumero numeros={n} nome={sigla} numero={n.atributos[a].valor} />
            </span>
            <Rolavel teste={testeDeAtributo(n, a)} className="fx-mod num">
              <span className="sr-only">Modificador de {nome}: </span>
              {comSinal(n.atributos[a].mod)}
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
  const n = useNumeros()
  const insp = dados.inspiration
  const walk = dados.manual.speedMeters.walk
  const total = n.deslocamento.walk.valor
  return (
    <>
      <div className="fx-tiles num">
        <Rolavel teste={testeDeIniciativa(n)} className="ft" como="div">
          <span className="lb">
            Iniciativa
            <DicaDoNumero numeros={n} nome="Iniciativa" numero={n.iniciativa} sinal />
          </span>
          <span className="fx-val">{comSinal(n.iniciativa.valor)}</span>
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
            <DicaDoNumero numeros={n} nome="CA" numero={n.ca} texto={DICAS.ca} />
          </span>
          <span className="fx-val" aria-label="Classe de armadura">
            {n.ca.valor}
          </span>
        </div>
        <div className="ft">
          <span className="lb">
            Proficiência
            <DicaDoNumero
              numeros={n}
              nome="Proficiência"
              numero={n.proficiencia}
              sinal
              texto={DICAS.proficiencia}
            />
          </span>
          <span className="fx-val">{comSinal(n.proficiencia.valor)}</span>
        </div>
        <div className="ft">
          <span className="lb">
            Desloc.
            <DicaDoNumero
              numeros={n}
              nome="Deslocamento"
              numero={n.deslocamento.walk}
              unidade=" m"
              texto={DICAS.deslocamento}
            />
          </span>
          {/* Com a espécie do catálogo, o deslocamento vem dela: o campo manual fica oculto. */}
          {n.deslocamentoDoCatalogo ? (
            <span className="fx-val" aria-label="Deslocamento, em metros">
              {String(total).replace('.', ',')}
            </span>
          ) : (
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
          )}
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
      {n.avisos.map((a) => (
        <p key={a} className="cr-nota text-vinho" role="note">
          {a}
        </p>
      ))}
      <ResumoDasCondicoes />
    </>
  )
}

export function Sentidos() {
  const { dados, mudarDados } = useDnd()
  const n = useNumeros()
  const editavel = useEdicao()
  const linha = (rotulo: string, p: keyof typeof n.passivas) => (
    <div className="ft fx-linha">
      <span>
        {rotulo}
        <DicaDoNumero numeros={n} nome={rotulo} numero={n.passivas[p]} />
      </span>
      <b>{n.passivas[p].valor}</b>
    </div>
  )
  // Vazio = sem esse deslocamento (a chave sai do `data`). Com a espécie do catálogo, os
  // deslocamentos vêm do conteúdo e os campos manuais ficam ocultos.
  const mov = (chave: 'swim' | 'climb' | 'fly', rotulo: string, aria: string) => {
    const doCatalogo = n.deslocamento[chave]
    return (
      <div className="ft fx-linha">
        <span>
          {rotulo}
          {doCatalogo && (
            <DicaDoNumero numeros={n} nome={rotulo} numero={doCatalogo} unidade=" m" />
          )}
        </span>
        {n.deslocamentoDoCatalogo ? (
          <b aria-label={`${aria}, em metros`}>{doCatalogo ? metros(doCatalogo.valor) : '—'}</b>
        ) : (
          <CampoDeMetros
            rotulo={`${aria}, em metros`}
            valor={dados.manual.speedMeters[chave]}
            aoMudar={(v) => mudarDados({ manual: { speedMeters: { [chave]: v } } })}
          />
        )}
      </div>
    )
  }
  const { tamanho } = n
  return (
    <>
      <div className="fx-sent num">
        {linha('Percepção passiva', 'perception')}
        {linha('Investigação passiva', 'investigation')}
        {linha('Intuição passiva', 'insight')}
        {/* Os sentidos do catálogo; os manuais (abaixo) somam a eles. */}
        {n.sentidos.map((s) => (
          <div key={s.kind} className="ft fx-linha" title={`De: ${s.origem}`}>
            <span>{NOME_DO_SENTIDO[s.kind]}</span>
            <b>{metros(s.metros)}</b>
          </div>
        ))}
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
          {/* Da espécie do catálogo: só escolhe entre as opções dela (Humano: Médio ou Pequeno). */}
          {editavel && tamanho.opcoes.length > 1 ? (
            <select
              className="ed fx-tam"
              aria-label="Tamanho"
              value={tamanho.valor}
              onChange={(e) => mudarDados({ manual: { size: e.target.value as Tamanho } })}
            >
              {tamanho.opcoes.map((t) => (
                <option key={t} value={t}>
                  {NOME_DO_TAMANHO[t]}
                </option>
              ))}
            </select>
          ) : (
            <b className="fx-tam">{NOME_DO_TAMANHO[tamanho.valor]}</b>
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
  const { mudarDados } = useDnd()
  const n = useNumeros()
  return (
    <>
      {ATRIBUTOS.map((a) => (
        <div key={a} className="fx-row num">
          <SeletorDeProficiencia
            valor={n.salvaguardas[a].treino}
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
          <DicaDoNumero
            numeros={n}
            nome={`Salvaguarda de ${NOME_DO_ATRIBUTO[a].sigla}`}
            numero={n.salvaguardas[a].bonus}
            sinal
          />
          <Rolavel teste={testeDeSalvaguarda(n, a)} className="fx-bonus">
            {comSinal(n.salvaguardas[a].bonus.valor)}
          </Rolavel>
        </div>
      ))}
      <p className="cr-nota pr-exp">
        <i className="pr-d1" /> Proficiente: soma +{n.proficiencia.valor} na salvaguarda. Clique no
        losango para marcar.
        <DicaInfo texto={DICAS.salvaguarda} />
      </p>
    </>
  )
}

export function Pericias() {
  const { mudarDados } = useDnd()
  const n = useNumeros()
  const prof = n.proficiencia.valor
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
            valor={n.pericias[p].treino}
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
          <DicaDoNumero numeros={n} nome={NOME_DA_PERICIA[p]} numero={n.pericias[p].bonus} sinal />
          <Rolavel teste={testeDePericia(n, p)} className="fx-bonus">
            {comSinal(n.pericias[p].bonus.valor)}
          </Rolavel>
        </div>
      ))}
    </>
  )
}
