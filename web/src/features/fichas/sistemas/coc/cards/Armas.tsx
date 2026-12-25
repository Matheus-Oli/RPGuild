import { Crosshair, Wrench } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { BotaoAdicionar, CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { BotaoDeRolar, Rolavel } from '../../../componentes/Rolavel'
import { NOME_DA_DIFICULDADE } from '@/features/rolagens/niveis'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import { textoDosExtras } from '../../../rolagens/modo'
import {
  ARMAS,
  armaParaAFicha,
  NOME_DO_GRUPO_DE_ARMAS,
  type ArmaDoCatalogo,
  type GrupoDeArmas,
} from '../armas'
import {
  danoExtraDaArma,
  dificuldadeDoAtaque,
  ehArmaDeFogo,
  ehEspingarda,
  extrasDoAtaque,
  FAIXAS,
  municaoAtual,
  penalidadeDaManobra,
  periciaDoAtaque,
  periciasDeCombate,
  SEM_AJUSTES,
  usaMunicao,
  type AjustesDoAtaque,
} from '../combate'
import type { Arma } from '../dados'
import { opcoesDaCampanha } from '../../../homebrew'
import { armaDaCriacao, useHomebrewDaFicha } from '../homebrew'
import { danoExtraECorpo, trio, valorDaPericia } from '../regras'
import { ARMA_DESARMADO, testeDeAtaque, testeDeDano, testeDePericia } from '../testes'
import { useCoc, useEpoca } from '../useCoc'
import { Escolha } from '@/components/comum/Escolha'
import type { Criacao } from '@/lib/api/homebrew'

const GRUPOS = Object.keys(NOME_DO_GRUPO_DE_ARMAS) as GrupoDeArmas[]

/** As armas do mestre (homebrew) e a Tabela de Armas do livro em grupos, na lista com busca. */
function AdicionarArma({
  aoEscolher,
  aoEscolherDaCampanha,
}: {
  aoEscolher: (a: ArmaDoCatalogo) => void
  aoEscolherDaCampanha: (c: Criacao) => void
}) {
  const epoca = useEpoca()
  const daCampanha = useHomebrewDaFicha('weapon')
  if (!useEdicao()) return null
  // As da outra época ficam no fim do grupo, marcadas.
  const daEpoca = (a: ArmaDoCatalogo) =>
    a.epoca === 'ambas' || (epoca === 'modern' ? a.epoca === 'moderna' : a.epoca === '1920s')
  return (
    <Escolha
      rotulo="Adicionar arma"
      acao
      compacta
      placeholder={daCampanha.length ? 'Adicionar arma…' : 'Adicionar arma do livro…'}
      className="coc-adicionar"
      valor=""
      opcoes={[
        ...opcoesDaCampanha(daCampanha),
        ...GRUPOS.flatMap((g) =>
          ARMAS.filter((a) => a.grupo === g)
            .sort((a, b) => Number(daEpoca(b)) - Number(daEpoca(a)))
            .map((a) => ({
              valor: a.slug,
              rotulo: a.nome,
              grupo: NOME_DO_GRUPO_DE_ARMAS[g],
              detalhe: daEpoca(a) ? undefined : a.epoca === 'rara' ? '(rara)' : '(outra época)',
            })),
        ),
      ]}
      aoMudar={(slug) => {
        const c = daCampanha.find((x) => x.id === slug)
        const a = ARMAS.find((x) => x.slug === slug)
        if (c) aoEscolherDaCampanha(c)
        else if (a) aoEscolher(a)
      }}
    />
  )
}

function Chip({
  ligado,
  aoMudar,
  titulo,
  children,
}: {
  ligado: boolean
  aoMudar: (v: boolean) => void
  titulo?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className="bj-chip"
      aria-pressed={ligado}
      title={titulo}
      onClick={() => aoMudar(!ligado)}
    >
      {children}
    </button>
  )
}

/** Os ajustes do próximo ataque: alcance, mirar, queima-roupa, penalidades e alvo cercado. */
function Ajustes({
  ajustes,
  setAjustes,
}: {
  ajustes: AjustesDoAtaque
  setAjustes: (a: AjustesDoAtaque) => void
}) {
  const { podeRolar } = useRolarNaFicha()
  if (!podeRolar) return null
  const mudar = (r: Partial<AjustesDoAtaque>) => setAjustes({ ...ajustes, ...r })
  return (
    <div className="coc-ajustes" role="group" aria-label="Ajustes do próximo ataque">
      <span className="lb">
        Próximo ataque
        <DicaInfo texto="Valem para o próximo ataque e voltam ao normal depois dele. O alcance muda a dificuldade das armas de fogo (na espingarda, muda o dano)." />
      </span>
      <div className="bj-chips">
        {FAIXAS.map((f) => (
          <Chip
            key={f.id}
            ligado={ajustes.faixa === f.id}
            aoMudar={() => mudar({ faixa: f.id })}
            titulo={f.dica}
          >
            {f.nome}
          </Chip>
        ))}
      </div>
      <div className="bj-chips">
        <Chip
          ligado={ajustes.mirou}
          aoMudar={(mirou) => mudar({ mirou })}
          titulo="Arma de fogo: mirou por uma rodada inteira (+1 dado de bônus)."
        >
          Mirou
        </Chip>
        <Chip
          ligado={ajustes.queimaRoupa}
          aoMudar={(queimaRoupa) => mudar({ queimaRoupa })}
          titulo="Arma de fogo: alvo a até DES/5 metros (+1 dado de bônus)."
        >
          Queima-roupa
        </Chip>
        <Chip
          ligado={ajustes.cercado}
          aoMudar={(cercado) => mudar({ cercado })}
          titulo="Corpo a corpo: o alvo já se defendeu nesta rodada (+1 dado de bônus)."
        >
          Alvo cercado
        </Chip>
        <Chip
          ligado={ajustes.penalidade > 0}
          aoMudar={() => mudar({ penalidade: (ajustes.penalidade + 1) % 3 })}
          titulo="Tiros extras de pistola, cobertura, alvo rápido ou pequeno, recarregar e atirar na mesma rodada. Clique de novo para 2."
        >
          Penalidade{ajustes.penalidade ? ` −${ajustes.penalidade}` : ''}
        </Chip>
      </div>
    </div>
  )
}

/** Uma arma da lista: nome, perícia, dano, alcance, munição e os botões de rolar. */
function LinhaDaArma({
  a,
  ajustes,
  depoisDeAtacar,
  mudar,
  remover,
}: {
  a: Arma
  ajustes: AjustesDoAtaque
  depoisDeAtacar: () => void
  mudar?: (r: Partial<Arma>) => void
  remover?: () => void
}) {
  const { dados } = useCoc()
  const editavel = useEdicao() && !!mudar
  const pericia = periciaDoAtaque(dados, a)
  const criatura = dados.kind === 'creature'
  const t = trio(pericia.valor)
  const ataque = testeDeAtaque(dados, a, ajustes)
  const faixa = ehEspingarda(a) ? ajustes.faixa : 0
  const dano = testeDeDano(dados, a, 'normal', faixa)
  const extremo = testeDeDano(dados, a, 'extremo', faixa)
  const db = danoExtraDaArma(dados, a)
  const dificuldade = dificuldadeDoAtaque(a, ajustes)
  const extras = extrasDoAtaque(a, ajustes)
  const opcoes = periciasDeCombate(dados)
  const semMunicao = usaMunicao(a) && municaoAtual(a) === 0
  const nome = a.name || 'arma'
  return (
    <div className="coc-arma">
      <div className="coc-arma-topo">
        {mudar ? (
          <CampoDeTexto
            className="fx-nome"
            rotulo="Nome da arma"
            placeholder="Nome"
            valor={a.name}
            maxLength={60}
            aoMudar={(name) => mudar({ name })}
          />
        ) : (
          <span className="fx-nome">{a.name}</span>
        )}
        <Rolavel
          teste={a.jammed || semMunicao ? null : { ...ataque, aoRolar: depoisDeAtacar }}
          className="coc-arma-valor num"
        >
          <Crosshair aria-hidden="true" size={14} strokeWidth={1.8} /> {t.valor}%
        </Rolavel>
        {remover && <BotaoRemover nome={nome} onClick={remover} />}
      </div>
      <div className="coc-arma-linha">
        {criatura && editavel ? (
          <span className="coc-arma-campo num">
            <span className="lb">Chance</span>
            <CampoNumerico
              rotulo={`Chance de ${nome} (%)`}
              valor={t.valor}
              min={0}
              max={999}
              aoMudar={(chance) => mudar?.({ chance })}
            />
          </span>
        ) : editavel ? (
          <Escolha
            rotulo={`Perícia de ${nome}`}
            compacta
            valor={a.skill}
            opcoes={[
              ...(opcoes.some((o) => o.skill === a.skill)
                ? []
                : [{ valor: a.skill, rotulo: pericia.nome }]),
              ...opcoes.map((o) => ({ valor: o.skill, rotulo: o.nome })),
            ]}
            aoMudar={(skill) => mudar?.({ skill, skillBase: null })}
          />
        ) : (
          <span className="coc-arma-pericia">{pericia.nome}</span>
        )}
        {!pericia.naFicha && a.chance == null && (
          <DicaInfo
            texto={`${pericia.nome} não está na ficha: vale a base (${pericia.valor}%). Adicione a especialização em "Especializações e outras perícias".`}
          />
        )}
        {(dificuldade !== 'regular' || extras !== 0) && (
          <span className="coc-arma-ajuste">
            {[
              dificuldade !== 'regular' ? NOME_DA_DIFICULDADE[dificuldade] : '',
              textoDosExtras(extras),
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        )}
      </div>
      <div className="coc-arma-numeros num">
        <span className="coc-arma-campo">
          <span className="lb">Dano</span>
          {mudar ? (
            <CampoDeTexto
              rotulo={`Dano de ${nome}`}
              placeholder="1d6"
              valor={a.damage}
              maxLength={40}
              aoMudar={(damage) => mudar({ damage })}
            />
          ) : (
            <span>{a.damage || '—'}</span>
          )}
          {db && <span className="coc-arma-db">{db}</span>}
          <BotaoDeRolar teste={dano} />
        </span>
        <span className="coc-arma-campo">
          <span className="lb">Alcance</span>
          {mudar ? (
            <CampoDeTexto
              rotulo={`Alcance de ${nome}`}
              placeholder="Toque"
              valor={a.range}
              maxLength={30}
              aoMudar={(range) => mudar({ range })}
            />
          ) : (
            <span>{a.range}</span>
          )}
        </span>
        <span className="coc-arma-campo">
          <span className="lb">Usos</span>
          {mudar ? (
            <CampoDeTexto
              rotulo={`Usos por rodada de ${nome}`}
              valor={a.attacks}
              maxLength={30}
              aoMudar={(attacks) => mudar({ attacks })}
            />
          ) : (
            <span>{a.attacks}</span>
          )}
        </span>
        {usaMunicao(a) && (
          <span className="coc-arma-campo">
            <span className="lb">Munição</span>
            {mudar ? (
              <CampoNumerico
                rotulo={`Munição carregada de ${nome}`}
                valor={municaoAtual(a)}
                min={0}
                max={a.capacity ?? 9999}
                aoMudar={(loaded) => mudar({ loaded })}
              />
            ) : (
              <span>{municaoAtual(a)}</span>
            )}
            <span className="coc-de">/ {a.capacity}</span>
            {editavel && municaoAtual(a) < (a.capacity ?? 0) && (
              <button type="button" className="bj-link" onClick={() => mudar?.({ loaded: null })}>
                Recarregar
              </button>
            )}
          </span>
        )}
        {a.malfunction != null && (
          <span className="coc-arma-campo" title="Resultado igual ou maior emperra a arma">
            <span className="lb">Defeito</span>
            <span>{a.malfunction}</span>
          </span>
        )}
        {a.impale && (
          <span
            className="coc-arma-tag"
            title="No sucesso extremo, empala: o dano máximo mais uma rolagem"
          >
            empala
          </span>
        )}
      </div>
      {(extremo || a.notes || mudar) && (
        <div className="coc-arma-linha">
          {extremo && (
            <Rolavel teste={extremo} className="bj-link">
              {a.impale ? 'Dano extremo (empalar)' : 'Dano extremo'}
            </Rolavel>
          )}
          {mudar ? (
            <CampoDeTexto
              className="fx-pq coc-arma-notas"
              rotulo={`Notas de ${nome}`}
              placeholder="Notas (atordoar, queimar...)"
              valor={a.notes}
              maxLength={200}
              aoMudar={(notes) => mudar({ notes })}
            />
          ) : (
            a.notes && <span className="fx-pq">{a.notes}</span>
          )}
        </div>
      )}
      {a.jammed && (
        <div className="cn-aviso" role="alert">
          <span>
            <b>Emperrou.</b> Consertar leva 1D6 rodadas (ou um teste de Consertos Mecânicos).
          </span>
          {editavel && (
            <span className="cn-aviso-bt">
              <button type="button" className="bj-link" onClick={() => mudar?.({ jammed: false })}>
                <Wrench aria-hidden="true" size={13} /> Consertada
              </button>
            </span>
          )}
        </div>
      )}
      {semMunicao && !a.jammed && <p className="fx-pq">Sem munição: recarregue para atacar.</p>}
    </div>
  )
}

/** Manobra (p. 105): Lutar contra o Corpo do alvo; maior que o seu traz dados de penalidade. */
function Manobra() {
  const { dados } = useCoc()
  const [corpoDoAlvo, setCorpoDoAlvo] = useState(0)
  const penalidade = penalidadeDaManobra(dados, corpoDoAlvo)
  const teste = testeDePericia(dados, 'fightingBrawl')
  return (
    <div className="coc-manobra">
      <span className="lb">
        Manobra
        <DicaInfo texto="Derrubar, desarmar, agarrar, empurrar: um teste de Lutar contra Esquivar ou Lutar do alvo. Cada ponto de Corpo que o alvo tem a mais é um dado de penalidade; 3 ou mais a mais, impossível." />
      </span>
      <label className="coc-manobra-corpo">
        Corpo do alvo
        <input
          className="ed num"
          type="number"
          min={-2}
          max={20}
          value={corpoDoAlvo}
          onChange={(e) => setCorpoDoAlvo(Number(e.target.value) || 0)}
        />
      </label>
      <span className="fx-pq">
        Seu Corpo: {danoExtraECorpo(dados).corpo}.{' '}
        {penalidade == null
          ? 'Grande demais: impossível.'
          : penalidade
            ? `${penalidade} dado${penalidade > 1 ? 's' : ''} de penalidade.`
            : 'Sem penalidade.'}
      </span>
      {penalidade != null && (
        <Rolavel
          teste={{
            ...teste,
            label: 'Manobra · Lutar (Briga)',
            ...(penalidade ? { extrasDoTeste: -penalidade } : {}),
          }}
          className="bj-link"
        >
          Rolar manobra ({valorDaPericia(dados, 'fightingBrawl')}%)
        </Rolavel>
      )}
    </div>
  )
}

export function Armas() {
  const { dados, mudarDados } = useCoc()
  const [ajustes, setAjustes] = useState<AjustesDoAtaque>(SEM_AJUSTES)
  const mudarLista = (f: (l: Arma[]) => Arma[]) => mudarDados((d) => ({ weapons: f(d.weapons) }))
  // Os ajustes valem para um ataque só.
  const depoisDeAtacar = () => setAjustes(SEM_AJUSTES)
  const algumaDeFogo = dados.weapons.some(ehArmaDeFogo)
  return (
    <>
      <div className="coc-armadura">
        <span className="lb">
          Armadura
          <DicaInfo texto="Pontos que saem de cada dano recebido (o DANO do card de PV desconta)." />
        </span>
        <CampoNumerico
          className="coc-valor num"
          rotulo="Pontos de armadura"
          valor={dados.armor.points}
          min={0}
          max={99}
          aoMudar={(points) => mudarDados({ armor: { points } })}
        />
        <CampoDeTexto
          rotulo="Que armadura"
          placeholder="Colete de couro, colete à prova de balas..."
          valor={dados.armor.name}
          maxLength={60}
          aoMudar={(name) => mudarDados({ armor: { name } })}
        />
      </div>
      <Ajustes ajustes={ajustes} setAjustes={setAjustes} />
      <LinhaDaArma a={ARMA_DESARMADO} ajustes={ajustes} depoisDeAtacar={depoisDeAtacar} />
      <ListaEditavel itens={dados.weapons} aoMudar={mudarLista} nome={(a) => a.name}>
        {(a, { mudar, remover }) => (
          <LinhaDaArma
            a={a}
            ajustes={ajustes}
            depoisDeAtacar={depoisDeAtacar}
            mudar={mudar}
            remover={remover}
          />
        )}
      </ListaEditavel>
      <div className="coc-adicionar-linha">
        <AdicionarArma
          aoEscolher={(a) => mudarLista((l) => [...l, { id: novoId(), ...armaParaAFicha(a) }])}
          aoEscolherDaCampanha={(c) => mudarLista((l) => [...l, armaDaCriacao(c)])}
        />
        {useEdicao() && (
          <BotaoAdicionar
            onClick={() =>
              mudarLista((l) => [
                ...l,
                {
                  ...ARMA_DESARMADO,
                  id: novoId(),
                  catalog: '',
                  name: '',
                  damage: '1d6',
                  db: 'full',
                },
              ])
            }
          >
            Arma personalizada
          </BotaoAdicionar>
        )}
      </div>
      <Manobra />
      {algumaDeFogo && (
        <p className="fx-pq">
          Com a arma de fogo já pronta, o investigador age com DES + 50 na ordem de combate.
        </p>
      )}
    </>
  )
}
