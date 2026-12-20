import { useState } from 'react'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { useEdicao } from '../../../componentes/edicao'
import { SECOES_DO_RELOGIO_MENTAL } from '../dados'
import { slTotal, temHeroica } from '../motor'
import { atualDa, perder } from '../regras'
import { useFu } from '../useFu'
import { custoDoDom, DONS, textoDoDom } from '../techno/dons'
import {
  CUSTO_DE_ESTENDER,
  custoDeTeriomorfose,
  maximoDeTerioformas,
  terioformaDoCatalogo,
} from '../techno/terioformas'
import { Aprendidos } from './Atlas'

const Botao = ({
  children,
  onClick,
  desligado,
  titulo,
}: {
  children: string
  onClick: () => void
  desligado?: boolean
  titulo?: string
}) => (
  <button type="button" className="fu-botao" disabled={desligado} title={titulo} onClick={onClick}>
    {children}
  </button>
)

const Titulo = ({ children, dica }: { children: string; dica?: string }) => (
  <h4 className="fu-heroicas-titulo">
    {children}
    {dica && <DicaInfo texto={dica} />}
  </h4>
)

// ---------------------------------------------------------------- Esper

function Psiquico() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState('')
  const gl = slTotal(dados, 'psychic-gifts')
  const dons = dados.learned.filter((l) => l.kind === 'gift')
  if (gl === 0 && dons.length === 0 && dados.mentalClock === 0) return null
  const secoes = dados.mentalClock
  const custo = custoDoDom(secoes)
  const usar = (id: string) => {
    if (atualDa(dados, 'mp') < custo) return setAviso(`Falta MP (${custo}).`)
    mudarDados((d) => ({
      ...perder(d, 'mp', custo),
      mentalClock: Math.min(SECOES_DO_RELOGIO_MENTAL, d.mentalClock + 1),
    }))
    setAviso(`${DONS.find((x) => x.id === id)?.nome}: −${custo} MP, o Relógio Mental avançou.`)
  }
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="O Relógio Mental do Esper tem 4 seções e zera no fim da cena. Cada dom psíquico custa 5 MP × as seções preenchidas (mínimo 5) e preenche mais uma seção.">
        Dons Psíquicos (Esper)
      </Titulo>
      <div className="flex flex-wrap items-center gap-2">
        <span className="fx-pq num">
          Relógio Mental {secoes} / {SECOES_DO_RELOGIO_MENTAL}
        </span>
        {editavel && (
          <>
            <Botao
              desligado={secoes <= 0}
              onClick={() => mudarDados((d) => ({ mentalClock: Math.max(0, d.mentalClock - 1) }))}
            >
              −
            </Botao>
            <Botao
              desligado={secoes >= SECOES_DO_RELOGIO_MENTAL}
              onClick={() =>
                mudarDados((d) => ({
                  mentalClock: Math.min(SECOES_DO_RELOGIO_MENTAL, d.mentalClock + 1),
                }))
              }
            >
              +
            </Botao>
          </>
        )}
        <span className="fx-pq">Próximo dom: {custo} MP</span>
      </div>
      {dons.map((l) => {
        const dom = DONS.find((x) => x.id === l.catalog)
        if (!dom) return null
        return (
          <div key={l.id} className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <strong>{dom.nome}</strong>
              <span className="fx-pq">{dom.evento}</span>
              {editavel && <Botao onClick={() => usar(dom.id)}>Usar</Botao>}
            </div>
            <span className="fx-pq">{textoDoDom(dom.id, Math.max(1, secoes), dados.level)}</span>
          </div>
        )
      })}
      {aviso && <span className="fx-pq">{aviso}</span>}
      <Aprendidos tipos={['gift']} nome="Dons aprendidos" />
    </div>
  )
}

// ---------------------------------------------------------------- Mutant

function Teriomorfose() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState('')
  const sl = slTotal(dados, 'theriomorphosis')
  const formas = dados.learned.filter((l) => l.kind === 'therioform')
  if (sl === 0 && formas.length === 0 && dados.mutant.active.length === 0) return null
  const maximo = maximoDeTerioformas(temHeroica(dados, 'greater-theriomorphosis') > 0)
  const ativas = dados.mutant.active
  const hp = atualDa(dados, 'hp')
  const custo = custoDeTeriomorfose(hp)
  const manifestar = (id: string) => {
    if (ativas.length >= maximo) return setAviso(`Só ${maximo} terioformas por vez.`)
    if (custo < 1 || hp <= custo) return setAviso('PV insuficiente.')
    mudarDados((d) => ({
      ...perder(d, 'hp', custo),
      mutant: { active: [...d.mutant.active, id] },
    }))
    setAviso(`Manifestou ${terioformaDoCatalogo(id)?.nome}: −${custo} PV.`)
  }
  const estender = () => {
    if (atualDa(dados, 'mp') < CUSTO_DE_ESTENDER)
      return setAviso(`Falta MP (${CUSTO_DE_ESTENDER}).`)
    mudarDados((d) => ({ ...perder(d, 'mp', CUSTO_DE_ESTENDER), mutant: { extended: true } }))
    setAviso(`As terioformas seguem depois da cena: −${CUSTO_DE_ESTENDER} MP.`)
  }
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo dica="Manifestar uma terioforma custa um terço dos seus PV atuais. Até 2 ao mesmo tempo (3 com Greater Theriomorphosis). Acabam no fim da cena, a menos que você pague 10 MP para estendê-las.">
        Terioformas (Mutant)
      </Titulo>
      <span className="fx-pq num">
        Ativas {ativas.length} / {maximo}
        {dados.mutant.extended ? ' · estendidas' : ''} · custo para manifestar: {custo} PV
      </span>
      {formas.map((l) => {
        const t = terioformaDoCatalogo(l.catalog)
        if (!t) return null
        const ligada = ativas.includes(t.id)
        return (
          <div key={l.id} className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <strong>{t.nome}</strong>
              {editavel &&
                (ligada ? (
                  <Botao
                    onClick={() =>
                      mudarDados((d) => ({
                        mutant: { active: d.mutant.active.filter((x) => x !== t.id) },
                      }))
                    }
                  >
                    Encerrar
                  </Botao>
                ) : (
                  <Botao onClick={() => manifestar(t.id)}>Manifestar</Botao>
                ))}
              {ligada && <span className="fx-pq">ativa</span>}
            </div>
            <span className="fx-pq">{t.resumo}</span>
          </div>
        )
      })}
      {editavel && ativas.length > 0 && !dados.mutant.extended && (
        <Botao onClick={estender}>{`Estender (${CUSTO_DE_ESTENDER} MP)`}</Botao>
      )}
      {aviso && <span className="fx-pq">{aviso}</span>}
      <Aprendidos tipos={['therioform']} nome="Terioformas aprendidas" />
    </div>
  )
}

// ---------------------------------------------------------------- Pilot

function Piloto() {
  const { dados } = useFu()
  if (slTotal(dados, 'personal-vehicle') === 0) return null
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo>Veículo Pessoal (Pilot)</Titulo>
      <p className="fx-pq m-0">
        Os módulos e a estrutura do Veículo Pessoal chegam num passo à parte. Até lá, anote o
        veículo nas Anotações.
      </p>
    </div>
  )
}

/** O card do Atlas Techno Fantasy: Esper, Mutant e Pilot. */
export function Techno() {
  const { dados } = useFu()
  const algo =
    slTotal(dados, 'psychic-gifts') > 0 ||
    slTotal(dados, 'theriomorphosis') > 0 ||
    slTotal(dados, 'personal-vehicle') > 0 ||
    dados.learned.some((l) => l.kind === 'gift' || l.kind === 'therioform')
  return (
    <div className="flex flex-col gap-3">
      {!algo && (
        <p className="fx-pq m-0">
          Do Atlas Techno Fantasy. Os Dons Psíquicos do Esper, as terioformas do Mutant e o Veículo
          do Pilot aparecem aqui quando a ficha tem a classe.
        </p>
      )}
      <Psiquico />
      <Teriomorfose />
      <Piloto />
    </div>
  )
}
