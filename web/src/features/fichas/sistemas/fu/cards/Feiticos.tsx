import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { cn } from '@/lib/utils'
import type { TipoDeDano } from '@/lib/api/rolagens'
import { useCampanha } from '@/lib/api/campanhas'
import { CampoDeTexto, CampoNumerico, TextoLongo } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { useEdicao } from '../../../componentes/edicao'
import { BotaoRemover } from '../../../componentes/ListaEditavel'
import { tituloDoTeste } from '../../../rolagens/modo'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import {
  ARCANOS,
  arcanoLivre,
  arcanoParaAFicha,
  CUSTO_DE_INVOCAR,
  textosDoArcano,
  type ArcanoDaFicha,
} from '../arcanos'
import { TIPOS_DE_DANO } from '../equipamento'
import {
  CLASSE_DA_FERA,
  custoDoFeitico,
  DESCONTO_DO_SOL,
  ehFeiticoDaFera,
  ehFeiticoDeNpc,
  FEITICOS,
  FEITICOS_DO_ARBOREO,
  feiticoDeNpcParaAFicha,
  feiticoLivre,
  feiticoParaAFicha,
  motivoParaNaoAprender,
  numerosDoFeitico,
  SKILL_DOS_FEITICOS,
  vagasDeFeiticos,
  type FeiticoDaFicha,
} from '../feiticos'
import { useDaCampanha } from '../homebrew'
import { armasNasMaos, beneficiosDaFera, slTotal, textoDasParcelas } from '../motor'
import { atualDa, emCrisis, perder, recuperar } from '../regras'
import {
  AREAS,
  contaDoRitual,
  disciplinasDaFicha,
  POTENCIAS,
  type Area,
  type Disciplina,
  type Potencia,
} from '../rituais'
import {
  armaArcaneNasMaos,
  checkDoRitual,
  magicCheck,
  nomeDoPar,
  numerosDoFeiticoOfensivo,
  type Par,
} from '../testes'
import { useFu } from '../useFu'
import { useExtrasDoDano } from './ExtrasDoDano'
import { BotoesDeMandarDano, type DanoParaMandar } from './MandarEfeito'
import { efeito as novoEfeito, precisaMirar } from '../efeitosRecebidos'
import { nomeDoCodigo } from '../textos'

const sinal = (n: number) => `${n > 0 ? '+' : '−'} ${Math.abs(n)}`

// ---------------------------------------------------------------- card Feitiços

/**
 * Os feitiços aprendidos (livro básico, p. 114–117): aprender pela Skill da classe (um por SL), lançar
 * (desconta o MP) e, no ofensivo, o Magic Check contra a Magic Defense digitada ou a dos alvos do
 * conflito (um Check só para todos).
 */
export function Feiticos() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const daCampanha = useDaCampanha('spell')
  const [aberto, setAberto] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')
  const [danos, setDanos] = useState<DanoParaMandar[]>([])
  const vagas = vagasDeFeiticos(dados).filter((l) => l.sl > 0 || l.aprendidos > 0)
  const mp = atualDa(dados, 'mp')
  const arboreo = dados.quirk?.catalog === 'arboreal'
  const fera = beneficiosDaFera(dados).includes('spell')
  const semFeiticoDeNpc = !dados.spells.some(ehFeiticoDeNpc)
  // Arboreal (INS + WLP, −5 MP sob o sol) ou Talking Beast (MIG + WLP): um Feitiço de NPC.
  const quemAprende = arboreo ? 'Arbóreo' : fera ? CLASSE_DA_FERA : null

  const aprender = (id: string) => {
    const x = FEITICOS.find((f) => f.id === id)
    if (x && !motivoParaNaoAprender(dados, x))
      mudarDados((d) => ({ spells: [...d.spells, feiticoParaAFicha(x)] }))
  }
  const mudar = (id: string, m: Partial<FeiticoDaFicha>) =>
    mudarDados((d) => ({ spells: d.spells.map((s) => (s.id === id ? { ...s, ...m } : s)) }))

  return (
    <div className="fu-feiticos">
      <p className="fx-pq m-0">
        <b className="num">{mp}</b> PM
        {vagas.map((l) => (
          <span key={l.classe}>
            {' · '}
            {SKILL_DOS_FEITICOS[l.classe].nome}:{' '}
            <b className="num">
              {l.aprendidos}/{l.limite}
            </b>
            {l.extra ? ' (com Feitiços Extras)' : ''}
          </span>
        ))}
      </p>
      {editavel && (
        <div className="fx-row fu-feitico-novo">
          <Escolha
            rotulo="Aprender feitiço do livro"
            acao
            compacta
            placeholder="Aprender feitiço…"
            valor=""
            opcoes={[
              ...daCampanha.opcoes,
              ...FEITICOS.map((x) => {
                const motivo = motivoParaNaoAprender(dados, x)
                return {
                  valor: x.id,
                  rotulo: x.nome,
                  grupo: SKILL_DOS_FEITICOS[x.classe].classe,
                  detalhe:
                    motivo ??
                    `${x.mp}${x.porAlvo ? ' × alvo' : ''} PM${x.ofensivo ? ' · ofensivo' : ''}`,
                  desligada: !!motivo,
                }
              }),
            ]}
            aoMudar={(id) => daCampanha.adicionar(id) || aprender(id)}
          />
          <button
            type="button"
            className="fu-botao"
            title="Feitiço do Quimerista, dado pelo mestre ou criado pelo grupo"
            onClick={() => mudarDados((d) => ({ spells: [...d.spells, feiticoLivre()] }))}
          >
            Feitiço livre
          </button>
          {quemAprende && semFeiticoDeNpc && (
            <Escolha
              rotulo={`Feitiço de NPC da Peculiaridade ${quemAprende}`}
              acao
              compacta
              placeholder={`Feitiço de NPC (${quemAprende})…`}
              valor=""
              opcoes={FEITICOS_DO_ARBOREO.map((x) => ({
                valor: x.id,
                rotulo: x.nome,
                detalhe: `${x.pm}${x.porAlvo ? ' × alvo' : ''} PM`,
              }))}
              aoMudar={(id) => {
                const f = feiticoDeNpcParaAFicha(id, quemAprende)
                if (f) mudarDados((d) => ({ spells: [...d.spells, f] }))
              }}
            />
          )}
        </div>
      )}
      {fera && !arboreo && semFeiticoDeNpc && (
        <p className="fx-pq m-0">
          Fera Falante: aprenda um Feitiço de NPC (livro básico, pp. 310–311, menos Devastação).
          Personalize nome, tipo de dano e condição; o teste de Magia é VIG + VON.
        </p>
      )}
      {arboreo && semFeiticoDeNpc && (
        <p className="fx-pq m-0">
          Arbóreo: aprenda um Feitiço de NPC (livro básico, pp. 310–311, menos Devastação).
          Personalize nome, tipo de dano e condição; o teste de Magia é AST + VON e sob a luz do sol
          custa 5 PM a menos.
        </p>
      )}
      {dados.spells.length === 0 && (
        <p className="fx-pq m-0">
          Nenhum feitiço. Magia Elemental, Magia Entrópica e Magia Espiritual ensinam um feitiço por
          NP.
        </p>
      )}
      <ul className="fu-lista-feiticos">
        {dados.spells.map((s) => (
          <LinhaDoFeitico
            key={s.id}
            s={s}
            aberto={aberto === s.id}
            aoAbrir={() => setAberto(aberto === s.id ? null : s.id)}
            aoMudar={(m) => mudar(s.id, m)}
            aoLancar={(texto, d) => {
              setAberto(null)
              setAviso(texto)
              setDanos(d ?? [])
            }}
          />
        ))}
      </ul>
      {aviso && (
        <p className="fu-uso m-0" role="status">
          {aviso}
        </p>
      )}
      <BotoesDeMandarDano lista={danos} />
    </div>
  )
}

function LinhaDoFeitico({
  s,
  aberto,
  aoAbrir,
  aoMudar,
  aoLancar,
}: {
  s: FeiticoDaFicha
  aberto: boolean
  aoAbrir: () => void
  aoMudar: (m: Partial<FeiticoDaFicha>) => void
  aoLancar: (texto: string, danos?: DanoParaMandar[]) => void
}) {
  const { dados, mudarDados, naCriacao } = useFu()
  const editavel = useEdicao()
  const { podeRolar } = useRolarNaFicha()
  const f = numerosDoFeitico(s)
  const ofensivo = f.ofensivo ? numerosDoFeiticoOfensivo(dados, s) : null
  const livre = !s.catalog || ehFeiticoDeNpc(s)
  const custo = f.porAlvo ? `${f.mp} × alvo` : f.mpAte != null ? `${f.mp} a ${f.mpAte}` : `${f.mp}`

  return (
    <li className="fu-feitico">
      <span className="fu-arma-nome">
        <b>
          {f.nome}
          {f.ofensivo && <span className="fu-ofensivo"> ofensivo</span>}
        </b>
        <span className="fx-pq">{[f.classe, f.alvo, f.duracao].filter(Boolean).join(' · ')}</span>
      </span>
      <span className="num">{custo} PM</span>
      {ofensivo ? (
        <span
          className="num"
          title={[
            textoDasParcelas(ofensivo.precisao) &&
              `Teste de Magia: ${textoDasParcelas(ofensivo.precisao)}`,
            textoDasParcelas(ofensivo.dano) && `Dano: RA · ${textoDasParcelas(ofensivo.dano)}`,
          ]
            .filter(Boolean)
            .join('\n')}
        >
          AST + VON{ofensivo.bonus ? ` ${sinal(ofensivo.bonus)}` : ''}
          {ofensivo.n != null &&
            ` · RA ${ofensivo.n ? sinal(ofensivo.n) : ''} ${ofensivo.tipoDeDano ? nomeDoCodigo(ofensivo.tipoDeDano) : ''}`}
        </span>
      ) : (
        <span />
      )}
      <span className="fx-row fu-feitico-acoes">
        {f.resumo && <DicaInfo texto={f.resumo} />}
        {editavel && !naCriacao && (f.ofensivo ? podeRolar : true) && (
          <button type="button" className="fu-botao fu-rolar" onClick={aoAbrir}>
            {aberto ? 'Fechar' : 'Lançar'}
          </button>
        )}
        <BotaoRemover
          nome={f.nome}
          onClick={() => mudarDados((d) => ({ spells: d.spells.filter((x) => x.id !== s.id) }))}
        />
      </span>
      {livre && editavel && <FeiticoLivre s={s} aoMudar={aoMudar} />}
      {aberto && <Lancar s={s} aoLancar={aoLancar} />}
    </li>
  )
}

/** Os campos do feitiço livre. */
function FeiticoLivre({
  s,
  aoMudar,
}: {
  s: FeiticoDaFicha
  aoMudar: (m: Partial<FeiticoDaFicha>) => void
}) {
  return (
    <div className="fu-feitico-livre">
      <CampoDeTexto
        rotulo="Nome do feitiço"
        placeholder="Nome"
        valor={s.name}
        aoMudar={(name) => aoMudar({ name })}
      />
      <label className="fx-row">
        <span className="lb">PM</span>
        <CampoNumerico
          rotulo="PM do feitiço"
          min={0}
          max={999}
          valor={s.mp}
          aoMudar={(mp) => aoMudar({ mp })}
        />
      </label>
      <CampoDeTexto
        rotulo="Alvo"
        placeholder="Alvo"
        valor={s.target}
        aoMudar={(target) => aoMudar({ target })}
      />
      <Escolha
        rotulo="Duração"
        compacta
        valor={s.duration === 'Cena' ? 'Cena' : 'Instantânea'}
        opcoes={[
          { valor: 'Instantânea', rotulo: 'Instantânea' },
          { valor: 'Cena', rotulo: 'Cena' },
        ]}
        aoMudar={(duration) => duration && aoMudar({ duration })}
      />
      <Escolha
        rotulo="Ofensivo"
        compacta
        valor={s.offensive ? 'sim' : 'nao'}
        opcoes={[
          { valor: 'nao', rotulo: 'Não ofensivo' },
          { valor: 'sim', rotulo: 'Ofensivo' },
        ]}
        aoMudar={(v) => v && aoMudar({ offensive: v === 'sim' })}
      />
      {s.offensive && (
        <>
          <Escolha
            rotulo="Tipo de dano"
            formato="lista"
            compacta
            vazia="Sem dano"
            valor={s.damageType ?? ''}
            opcoes={TIPOS_DE_DANO.map((t) => ({ valor: t, rotulo: nomeDoCodigo(t) }))}
            aoMudar={(t) =>
              aoMudar(
                t
                  ? { damageType: t as TipoDeDano, damage: s.damage ?? 15 }
                  : { damageType: null, damage: null },
              )
            }
          />
          {s.damageType && (
            <label className="fx-row">
              <span className="lb">RA +</span>
              <CampoNumerico
                rotulo="Dano do feitiço (RA + n)"
                min={-99}
                max={999}
                valor={s.damage ?? 0}
                aoMudar={(damage) => aoMudar({ damage })}
              />
            </label>
          )}
        </>
      )}
      <TextoLongo
        rotulo="O que o feitiço faz"
        placeholder="O que ele faz"
        className="fu-feitico-notas"
        valor={s.notes}
        aoMudar={(notes) => aoMudar({ notes })}
      />
    </div>
  )
}

/** Lançar: os alvos, o MP e, no ofensivo, o Magic Check. */
/** Lançar um feitiço. `ip`: IP a mais que o lançamento gasta (Magisferas do Tinkerer, 2 IP). */
export function Lancar({
  s,
  aoLancar,
  ip = 0,
}: {
  s: FeiticoDaFicha
  aoLancar: (texto: string, danos?: DanoParaMandar[]) => void
  ip?: number
}) {
  const { dados, ficha, mudarDados } = useFu()
  const { rolar, modo, extras } = useRolarNaFicha()
  const conflito = useCampanha(ficha.campaignId).data?.tray?.targets ?? []
  const f = numerosDoFeitico(s)
  const [quantos, setQuantos] = useState(1)
  const [mpEscolhido, setMpEscolhido] = useState(f.mp)
  const [escolhidos, setEscolhidos] = useState<string[]>([])
  const [defesa, setDefesa] = useState('')
  const [rolando, setRolando] = useState(false)
  const maxAlvos = Math.max(1, f.maxAlvos)
  const validos = escolhidos.filter((id) => conflito.some((a) => a.id === id))
  const alvos = f.ofensivo && validos.length ? validos.length : quantos
  const doArboreo = ehFeiticoDeNpc(s) && !ehFeiticoDaFera(s)
  const [sol, setSol] = useState(false)
  // Cataclysm (p. 186): feitiço instantâneo com dano e arma Arcane equipada; até SL × 10 MP a mais.
  const slCataclismo = slTotal(dados, 'cataclysm')
  const podeCataclismo =
    slCataclismo > 0 && f.duracao === 'Instantânea' && !!f.dano && armaArcaneNasMaos(dados)
  const [cataclismoEscolhido, setCataclismo] = useState(0)
  const cataclismo = podeCataclismo ? cataclismoEscolhido : 0
  const custo = Math.max(
    0,
    custoDoFeitico(s, { alvos, mp: mpEscolhido }) -
      (doArboreo && sol ? DESCONTO_DO_SOL : 0) +
      cataclismo,
  )
  // Spellblade (p. 186): feitiço ofensivo de um alvo, custo até SL × 20, pela arma que não é Arcane.
  const slLamina = slTotal(dados, 'spellblade')
  const armasDaLamina = armasNasMaos(dados).filter(
    (a) => a.item && a.numeros.categoria !== 'arcane',
  )
  const podeLamina =
    slLamina > 0 &&
    f.ofensivo &&
    f.maxAlvos === 1 &&
    !f.porAlvo &&
    custo <= slLamina * 20 &&
    armasDaLamina.length > 0
  const [idDaLamina, setLamina] = useState('')
  const lamina = podeLamina ? armasDaLamina.find((a) => a.mao === idDaLamina) : undefined
  const mp = atualDa(dados, 'mp')
  const falta = custo > mp || ip > atualDa(dados, 'ip')
  const digitada = (() => {
    const n = Number.parseInt(defesa, 10)
    return n >= 1 && n <= 99 ? n : undefined
  })()
  const extrasDoDano = useExtrasDoDano()
  const teste = f.ofensivo
    ? magicCheck(dados, s, {
        ...(validos.length ? { alvos: validos } : { dl: digitada }),
        cataclismo,
        lamina,
        ...(f.dano ? { extra: extrasDoDano.extra, tipo: extrasDoDano.tipo } : {}),
      })
    : null

  const alternar = (id: string) =>
    setEscolhidos((x) =>
      x.includes(id) ? x.filter((y) => y !== id) : x.length >= maxAlvos ? x : [...x, id],
    )

  const lancar = async () => {
    if (falta) return
    let avisoDoDom = ''
    let danos: DanoParaMandar[] = []
    if (teste) {
      setRolando(true)
      const r = await rolar(teste)
      setRolando(false)
      if (!r) return
      avisoDoDom = extrasDoDano.depois(r.check?.passed !== false)
      // Efeitos automáticos (passo D): o dano vai para cada alvo atingido que é uma ficha.
      const total = r.check?.spell?.total
      const tipoDoDano = r.check?.spell?.damageType
      danos =
        total && total > 0
          ? (r.check?.spellTargets ?? []).flatMap((t) => {
              const ligado = conflito.find((a) => a.id === t.id)?.characterId
              return t.hit && ligado
                ? [
                    {
                      fichaId: ligado,
                      nome: t.name,
                      efeito: novoEfeito(ficha.name, f.nome, {
                        hp: -total,
                        damageType: tipoDoDano ?? 'physical',
                      }),
                    },
                  ]
                : []
            })
          : []
    }
    mudarDados((d) => ({ ...perder(d, 'mp', custo), ...(ip ? perder(d, 'ip', ip) : {}) }))
    aoLancar(
      `${f.nome}: −${custo} PM${ip ? ` e −${ip} PI` : ''}.${
        f.ofensivo
          ? ' O resultado está no alerta e no histórico; o dano vale para cada alvo atingido.'
          : ''
      }${f.resumo ? ` ${f.resumo}` : ''}${avisoDoDom ? ` ${avisoDoDom}` : ''}`,
      danos,
    )
  }

  return (
    <div className="fu-lancar">
      {f.porAlvo && !(f.ofensivo && validos.length) && (
        <Escolha
          rotulo="Quantos alvos"
          compacta
          valor={String(quantos)}
          opcoes={Array.from({ length: maxAlvos }, (_, i) => ({
            valor: String(i + 1),
            rotulo: i === 0 ? '1 alvo' : `${i + 1} alvos`,
          }))}
          aoMudar={(v) => v && setQuantos(Number(v))}
        />
      )}
      {f.mpAte != null && (
        <Escolha
          rotulo="PM gasto"
          compacta
          valor={String(mpEscolhido)}
          opcoes={Array.from({ length: Math.floor((f.mpAte - f.mp) / 10) + 1 }, (_, i) => {
            const v = f.mp + i * 10
            return { valor: String(v), rotulo: `${v} PM` }
          })}
          aoMudar={(v) => v && setMpEscolhido(Number(v))}
        />
      )}
      {f.ofensivo && (
        <div className="fu-alvo">
          <span className="lb">Alvos</span>
          {conflito.map((a) => {
            const marcado = validos.includes(a.id)
            return (
              <button
                key={a.id}
                type="button"
                className="fu-botao fu-pilula"
                aria-pressed={marcado}
                disabled={!marcado && validos.length >= maxAlvos}
                title={
                  a.magicDefense != null
                    ? `Defesa Mágica ${a.magicDefense}`
                    : a.defense == null
                      ? 'Defesa Mágica escondida'
                      : 'Sem Defesa Mágica cadastrada'
                }
                onClick={() => alternar(a.id)}
              >
                {a.name}
              </button>
            )
          })}
          {!validos.length && (
            <input
              className="fu-dl-num num"
              inputMode="numeric"
              aria-label="Defesa Mágica do alvo (opcional)"
              placeholder="Defesa Mágica (opcional)"
              maxLength={2}
              value={defesa}
              onChange={(e) => setDefesa(e.target.value.replace(/\D/g, '').replace(/^0+/, ''))}
            />
          )}
        </div>
      )}
      {podeCataclismo && (
        <Escolha
          rotulo="Cataclismo"
          compacta
          valor={String(cataclismoEscolhido)}
          opcoes={Array.from({ length: slCataclismo + 1 }, (_, i) => ({
            valor: String(i * 10),
            rotulo: i ? `Cataclismo +${i * 10} PM (+${i * 5} de dano)` : 'Sem Cataclismo',
          }))}
          aoMudar={(v) => setCataclismo(Number(v) || 0)}
        />
      )}
      {podeLamina && (
        <Escolha
          rotulo="Lâmina Mágica"
          compacta
          vazia="Teste de Magia normal"
          valor={idDaLamina}
          opcoes={armasDaLamina.map((a) => ({
            valor: a.mao,
            rotulo: `Lâmina Mágica: por ${a.nome}`,
          }))}
          aoMudar={setLamina}
        />
      )}
      {doArboreo && (
        <label className="fu-marcar">
          <input type="checkbox" checked={sol} onChange={(e) => setSol(e.target.checked)} />
          Sob a luz do sol (−{DESCONTO_DO_SOL} PM)
        </label>
      )}
      {precisaMirar(dados).length > 0 && (
        <p className="fx-pq m-0" role="note">
          Provocado: precisa mirar {precisaMirar(dados).join(' e ')} nos ataques e feitiços.
        </p>
      )}
      {f.ofensivo && f.dano && extrasDoDano.controles}
      <div className="fx-row fu-lancar-fim">
        <span className="fx-pq">
          Custo <b className="num">{custo} PM</b> (tem {mp})
          {f.ofensivo && validos.length > 1 ? ' · um teste de Magia para todos' : ''}
        </span>
        <button
          type="button"
          className="fu-botao fu-rolar"
          disabled={falta || rolando}
          title={
            falta
              ? custo > mp
                ? `Faltam ${custo - mp} PM`
                : `Faltam ${ip - atualDa(dados, 'ip')} PI`
              : teste
                ? tituloDoTeste(teste, modo, extras)
                : undefined
          }
          onClick={() => void lancar()}
        >
          {`${f.ofensivo ? 'Lançar e rolar' : 'Lançar'} (−${custo} PM${ip ? `, −${ip} PI` : ''})`}
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- card Rituals

/**
 * Rituals (livro básico, p. 118–121): a disciplina (entre as que o personagem faz), a potência e a
 * área dão o MP e a Difficulty; o ingrediente raro corta o MP pela metade. Fazer o Ritual rola o Magic
 * Check e desconta o MP.
 */
export function Rituais() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const { podeRolar, rolar, modo, extras } = useRolarNaFicha()
  const disciplinas = disciplinasDaFicha(dados)
  const [disciplina, setDisciplina] = useState<Disciplina | ''>('')
  const [indiceDoPar, setIndiceDoPar] = useState(0)
  const [potencia, setPotencia] = useState<Potencia>('minor')
  const [area, setArea] = useState<Area>('individual')
  const [ingrediente, setIngrediente] = useState(false)
  const [rolando, setRolando] = useState(false)

  if (disciplinas.length === 0)
    return (
      <p className="fx-pq m-0">
        Nenhuma classe do personagem faz rituais. Elementalista, Entropista, Espiritualista e
        Quimerista fazem rituais de ritualismo; Arcanismo Ritualista, Elementalismo Ritualista e os
        outros poderes de ritual somam a disciplina da classe.
      </p>
    )

  const atual = disciplinas.find((x) => x.id === disciplina) ?? disciplinas[0]
  const par: Par = atual.pares[Math.min(indiceDoPar, atual.pares.length - 1)]
  const conta = contaDoRitual(potencia, area, ingrediente)
  const mp = atualDa(dados, 'mp')
  const falta = conta.mp > mp
  const teste = checkDoRitual(
    dados,
    par,
    conta.dl,
    `Ritual · ${atual.nome} · ${conta.potencia.nome}, ${conta.area.nome}`,
  )

  const fazer = async () => {
    if (falta) return
    setRolando(true)
    const r = await rolar(teste)
    setRolando(false)
    if (r) mudarDados((d) => perder(d, 'mp', conta.mp))
  }

  return (
    <div className="fu-rituais">
      <Escolha
        rotulo="Disciplina do ritual"
        compacta
        valor={atual.id}
        opcoes={disciplinas.map((x) => ({ valor: x.id, rotulo: x.nome }))}
        aoMudar={(v) => {
          if (!v) return
          setDisciplina(v as Disciplina)
          setIndiceDoPar(0)
        }}
      />
      <p className="fx-pq m-0">
        {atual.usos} Teste de Magia: {atual.pares.map((p) => nomeDoPar(p)).join(' ou ')}.
      </p>
      {atual.pares.length > 1 && (
        <Escolha
          rotulo="Atributos do teste de Magia"
          compacta
          valor={String(indiceDoPar)}
          opcoes={atual.pares.map((p, i) => ({ valor: String(i), rotulo: nomeDoPar(p) }))}
          aoMudar={(v) => v && setIndiceDoPar(Number(v))}
        />
      )}
      <span className="lb">Potência</span>
      <Escolha
        rotulo="Potência do ritual"
        compacta
        valor={potencia}
        opcoes={POTENCIAS.map((p) => ({
          valor: p.id,
          rotulo: `${p.nome} (${p.mp} PM, ND ${p.dl})`,
        }))}
        aoMudar={(v) => v && setPotencia(v as Potencia)}
      />
      <span className="fx-pq">Ex.: {conta.potencia.exemplo}.</span>
      <span className="lb">Área</span>
      <Escolha
        rotulo="Área do ritual"
        compacta
        valor={area}
        opcoes={AREAS.map((a) => ({ valor: a.id, rotulo: `${a.nome} (×${a.vezes})` }))}
        aoMudar={(v) => v && setArea(v as Area)}
      />
      <span className="fx-pq">Ex.: {conta.area.exemplo}.</span>
      <label className="fx-row fu-ingrediente">
        <input
          type="checkbox"
          checked={ingrediente}
          disabled={!editavel}
          onChange={(e) => setIngrediente(e.target.checked)}
        />
        <span>Ingrediente raro (o mestre diz qual): PM pela metade</span>
      </label>
      <p className="fu-uso m-0">
        <b className="num">{conta.mp} PM</b>
        {ingrediente ? ` (${conta.cheio} pela metade)` : ''} · dificuldade{' '}
        <b className="num">{conta.dl}</b> · em conflito, antes um relógio de{' '}
        <b className="num">{conta.clock}</b> seções (ação Objetivo)
      </p>
      {podeRolar && editavel && (
        <button
          type="button"
          className="fu-botao fu-rolar"
          disabled={falta || rolando}
          title={
            falta ? `Faltam ${conta.mp - mp} PM (tem ${mp})` : tituloDoTeste(teste, modo, extras)
          }
          onClick={() => void fazer()}
        >
          Fazer o ritual (−{conta.mp} PM)
        </button>
      )}
      <span className="fx-pq">
        O mestre decide se o efeito cabe num ritual e a disciplina. Ritual não causa dano direto,
        não dá nem tira condições, PV, PM, PI ou pontos, e não cria criaturas nem equipamento. Na
        falha, o efeito sai distorcido.
      </span>
    </div>
  )
}

// ---------------------------------------------------------------- card Arcanos

/**
 * Os Arcanos do Arcanist (livro básico, p. 178–183): vincular, invocar (40 MP; menos SL × 5 em Crisis
 * com Emergency Arcanum; cura SL × 5 HP com Arcane Regeneration) e dispensar. Fundido, o motor soma o
 * que é número (Roda, Portão, Grimório, Espada); o resto é texto.
 */
export function Arcanos() {
  const { dados, mudarDados, naCriacao } = useFu()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState('')
  const vinculados = dados.arcana.bound
  const invocado = vinculados.find((a) => a.id === dados.arcana.summoned) ?? null
  const crisis = emCrisis(dados)
  const emergencia = slTotal(dados, 'emergency-arcanum')
  const regeneracao = slTotal(dados, 'arcane-regeneration')
  const custo = Math.max(0, CUSTO_DE_INVOCAR - (crisis ? emergencia * 5 : 0))
  const mp = atualDa(dados, 'mp')
  const temSkill = slTotal(dados, 'bind-and-summon') > 0

  const mudar = (id: string, m: Partial<ArcanoDaFicha>) =>
    mudarDados((d) => ({
      arcana: { bound: d.arcana.bound.map((a) => (a.id === id ? { ...a, ...m } : a)) },
    }))

  const invocar = (a: ArcanoDaFicha) => {
    if (custo > mp || invocado) return
    const cura = regeneracao * 5
    mudarDados((d) => ({
      ...perder(d, 'mp', custo),
      ...(cura ? recuperar(d, 'hp', cura) : {}),
      arcana: { summoned: a.id },
    }))
    const nome = textosDoArcano(a, dados.level).nome
    setAviso(`${nome} invocado: −${custo} PM${cura ? `, +${cura} PV (Regeneração Arcana)` : ''}.`)
  }

  const dispensar = (voluntario: boolean) => {
    if (!invocado) return
    const t = textosDoArcano(invocado, dados.level)
    mudarDados({ arcana: { summoned: null } })
    setAviso(
      voluntario ? `${t.nome} dispensado. ${t.dispensar}` : `${t.nome} dispensado, sem o efeito.`,
    )
  }

  return (
    <div className="fu-arcanos">
      <p className="fx-pq m-0">
        Invocar: uma ação e <b className="num">{custo} PM</b>
        {crisis && emergencia ? ` (Arcano Emergencial, em crise: −${emergencia * 5})` : ''}
        {regeneracao ? ` · cura ${regeneracao * 5} PV (Regeneração Arcana)` : ''}. Um Arcano por
        vez.
        {!temSkill && ' Requer o poder Vincular e Invocar.'}
      </p>
      {editavel && (
        <div className="fx-row fu-feitico-novo">
          <Escolha
            rotulo="Vincular Arcano do livro"
            acao
            compacta
            placeholder="Vincular Arcano…"
            valor=""
            opcoes={ARCANOS.map((c) => {
              const ja = vinculados.some((a) => a.catalog === c.id)
              return {
                valor: c.id,
                rotulo: c.nome,
                detalhe: ja ? 'já vinculado' : c.dominios,
                desligada: ja,
              }
            })}
            aoMudar={(id) => {
              const c = ARCANOS.find((x) => x.id === id)
              if (c && !vinculados.some((a) => a.catalog === c.id))
                mudarDados((d) => ({ arcana: { bound: [...d.arcana.bound, arcanoParaAFicha(c)] } }))
            }}
          />
          <button
            type="button"
            className="fu-botao"
            title="Um Arcano que o grupo criou para o mundo"
            onClick={() =>
              mudarDados((d) => ({ arcana: { bound: [...d.arcana.bound, arcanoLivre()] } }))
            }
          >
            Arcano do grupo
          </button>
        </div>
      )}
      {vinculados.length === 0 && (
        <p className="fx-pq m-0">
          Nenhum Arcano vinculado. Quem pega Vincular e Invocar na criação começa com um à escolha;
          os outros vêm da história.
        </p>
      )}
      <ul className="fu-lista-feiticos">
        {vinculados.map((a) => {
          const t = textosDoArcano(a, dados.level)
          const este = invocado?.id === a.id
          return (
            <li key={a.id} className={cn('fu-arcano', este && 'fu-arcano-invocado')}>
              <div className="fx-row fu-arcano-topo">
                <b>{t.nome}</b>
                {este && <span className="fu-ofensivo">fundido</span>}
                <span className="fx-row fu-feitico-acoes">
                  {editavel && !naCriacao && !este && (
                    <button
                      type="button"
                      className="fu-botao fu-rolar"
                      disabled={!!invocado || custo > mp}
                      title={
                        invocado
                          ? 'Dispense o Arcano atual antes'
                          : custo > mp
                            ? `Faltam ${custo - mp} PM`
                            : undefined
                      }
                      onClick={() => invocar(a)}
                    >
                      Invocar (−{custo} PM)
                    </button>
                  )}
                  {editavel && !naCriacao && este && (
                    <>
                      <button
                        type="button"
                        className="fu-botao fu-rolar"
                        onClick={() => dispensar(true)}
                      >
                        Dispensar
                      </button>
                      <button
                        type="button"
                        className="fu-botao"
                        title="Fim da cena, inconsciente, saiu de cena ou multi do Arcano da Espada"
                        onClick={() => dispensar(false)}
                      >
                        Sem efeito
                      </button>
                    </>
                  )}
                  {!este && (
                    <BotaoRemover
                      nome={t.nome}
                      onClick={() =>
                        mudarDados((d) => ({
                          arcana: { bound: d.arcana.bound.filter((x) => x.id !== a.id) },
                        }))
                      }
                    />
                  )}
                </span>
              </div>
              {a.catalog ? (
                <>
                  <span className="fx-pq">Domínios: {t.dominios}</span>
                  <span className="fx-pq">
                    <b>Fundir:</b> {t.fundir}
                  </span>
                  <span className="fx-pq">
                    <b>Dispensar:</b> {t.dispensar}
                  </span>
                </>
              ) : (
                <div className="fu-feitico-livre">
                  <CampoDeTexto
                    rotulo="Nome do Arcano"
                    placeholder="Nome"
                    valor={a.name}
                    aoMudar={(name) => mudar(a.id, { name })}
                  />
                  <CampoDeTexto
                    rotulo="Domínios"
                    placeholder="Domínios"
                    valor={a.domains}
                    aoMudar={(domains) => mudar(a.id, { domains })}
                  />
                  <CampoDeTexto
                    rotulo="Ao fundir"
                    placeholder="Ao fundir"
                    className="fu-feitico-notas"
                    valor={a.merge}
                    aoMudar={(merge) => mudar(a.id, { merge })}
                  />
                  <CampoDeTexto
                    rotulo="Ao dispensar"
                    placeholder="Ao dispensar"
                    className="fu-feitico-notas"
                    valor={a.dismiss}
                    aoMudar={(dismiss) => mudar(a.id, { dismiss })}
                  />
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {aviso && (
        <p className="fu-uso m-0" role="status">
          {aviso}
        </p>
      )}
    </div>
  )
}
