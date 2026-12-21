import { Entrada, AreaDeTexto } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { ATRIBUTOS, type Atributo } from '../dados'
import { TIPOS_DE_DANO } from '../equipamento'
import { sigla } from '../resumoDoItem'
import { FEITICOS_DE_NPC, PODERES_DE_NPC } from './catalogo'
import {
  AFINIDADES_DE_NPC,
  calcularNpc,
  DADOS,
  ESPECIES_DE_NPC,
  faixasDeNivel,
  NIVEL_DO_NPC,
  NOME_DA_ESPECIE,
  NOME_DO_POSTO,
  POSTOS_DE_NPC,
  type AfinidadeDeNpc,
  type DadosDoNpc,
  type Dado,
  type EspecieDeNpc,
  type PerfilDeNpc,
  PERFIL_COMUM,
  type PostoDeNpc,
} from './modelo'
import { nomeDoCodigo } from '../textos'

const NOME_DA_AFINIDADE: Record<AfinidadeDeNpc, string> = {
  vulnerable: 'Vulnerável',
  resistant: 'Resistente',
  immune: 'Imune',
  absorb: 'Absorve',
}

const novoId = () => Math.random().toString(36).slice(2, 10)

const Numero = ({
  valor,
  min,
  max,
  aoMudar,
  rotulo,
  desligado,
}: {
  valor: number
  min: number
  max: number
  aoMudar: (n: number) => void
  rotulo: string
  desligado?: boolean
}) => (
  <Entrada
    type="number"
    aria-label={rotulo}
    className="w-16"
    value={valor}
    min={min}
    max={max}
    disabled={desligado}
    onChange={(e) => aoMudar(Math.min(max, Math.max(min, Math.round(Number(e.target.value) || 0))))}
  />
)

/** O resumo calculado do NPC: PV, PM, defesas, ataques com os números do nível. */
export function ResumoDeNpc({
  dados,
  perfil = PERFIL_COMUM,
}: {
  dados: DadosDoNpc
  perfil?: PerfilDeNpc
}) {
  const c = calcularNpc(dados, perfil)
  return (
    <div className="flex flex-col gap-1">
      <span className="fx-pq num">
        {NOME_DA_ESPECIE[dados.species]} · {NOME_DO_POSTO[dados.rank]} · nível {dados.level} · PV{' '}
        {c.hpMax} (crise {c.crise}) · PM {c.mpMax} · Def {c.defesa} · Def. M. {c.defesaMagica}
        {c.iniciativa !== null ? ` · Iniciativa ${c.iniciativa}` : ' · sem Iniciativa'}
      </span>
      <span className="fx-pq num">
        {ATRIBUTOS.map((a) => `${sigla(a)} d${c.atributos[a]}`).join(' · ')} · poderes: {c.poderes}
      </span>
      {c.ataques.map((a) => (
        <span key={a.id} className="fx-pq">
          <strong>{a.nome}</strong> {a.precisao} · RA + {a.dano} {nomeDoCodigo(a.tipo)} ·{' '}
          {a.distancia ? 'distância' : 'corpo a corpo'}
          {a.notas ? ` · ${a.notas}` : ''}
        </span>
      ))}
      {dados.spells.map((s) => (
        <span key={s.id} className="fx-pq">
          <strong>{s.name}</strong> {s.cost} PM · {s.target}
          {s.damage !== null ? ` · RA + ${s.damage + c.bonusDeDano} ${nomeDoCodigo(s.type)}` : ''}
          {s.effect ? ` · ${s.effect}` : ''}
        </span>
      ))}
      {dados.specials.map((s) => (
        <span key={s.id} className="fx-pq">
          <strong>{s.name}:</strong> {s.text}
        </span>
      ))}
      {TIPOS_DE_DANO.some((t) => dados.affinities[t]) && (
        <span className="fx-pq">
          {TIPOS_DE_DANO.filter((t) => dados.affinities[t])
            .map(
              (t) =>
                `${nomeDoCodigo(t)}: ${NOME_DA_AFINIDADE[dados.affinities[t] as AfinidadeDeNpc]}`,
            )
            .join(' · ')}
        </span>
      )}
    </div>
  )
}

/** O editor do NPC simplificado: atributos, nível, ataques, feitiços, regras e afinidades. */
export function FichaDeNpc({
  dados,
  aoMudar,
  editavel,
  perfil = PERFIL_COMUM,
  semNivel,
  semNome,
}: {
  dados: DadosDoNpc
  aoMudar: (d: DadosDoNpc) => void
  editavel: boolean
  perfil?: PerfilDeNpc
  /** O nível vem de fora (o Veículo de Grupo sobe no porto). */
  semNivel?: boolean
  /** O nome é o da ficha (o NPC da campanha). */
  semNome?: boolean
}) {
  const mudar = (x: Partial<DadosDoNpc>) => aoMudar({ ...dados, ...x })
  if (!editavel) return <ResumoDeNpc dados={dados} perfil={perfil} />
  const excesso = perfil.maxAttacks !== null && dados.attacks.length > perfil.maxAttacks
  return (
    <div className="flex flex-col gap-2">
      <ResumoDeNpc dados={dados} perfil={perfil} />
      <div className="flex flex-wrap items-center gap-2">
        {!semNome && (
          <Entrada
            aria-label="Nome"
            className="w-48"
            value={dados.name}
            maxLength={80}
            placeholder="Nome"
            onChange={(e) => mudar({ name: e.target.value })}
          />
        )}
        {!semNivel && (
          <Numero
            rotulo="Nível"
            valor={dados.level}
            min={NIVEL_DO_NPC.min}
            max={NIVEL_DO_NPC.max}
            aoMudar={(level) => mudar({ level })}
          />
        )}
        <Escolha
          rotulo="Espécie"
          compacta
          valor={dados.species}
          opcoes={ESPECIES_DE_NPC.map((e) => ({ valor: e, rotulo: NOME_DA_ESPECIE[e] }))}
          aoMudar={(v) => v && mudar({ species: v as EspecieDeNpc })}
        />
        <Escolha
          rotulo="Posto"
          compacta
          valor={dados.rank}
          opcoes={POSTOS_DE_NPC.map((e) => ({ valor: e, rotulo: NOME_DO_POSTO[e] }))}
          aoMudar={(v) => v && mudar({ rank: v as PostoDeNpc })}
        />
        {dados.rank === 'champion' && (
          <Numero
            rotulo="Soldados substituídos"
            valor={dados.replaces}
            min={1}
            max={10}
            aoMudar={(replaces) => mudar({ replaces })}
          />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {ATRIBUTOS.map((a: Atributo) => (
          <Escolha
            key={a}
            rotulo={`Atributo ${sigla(a)}`}
            compacta
            valor={String(dados.attributes[a])}
            opcoes={DADOS.map((n) => ({ valor: String(n), rotulo: `${sigla(a)} d${n}` }))}
            aoMudar={(v) =>
              v && mudar({ attributes: { ...dados.attributes, [a]: Number(v) as Dado } })
            }
          />
        ))}
      </div>
      {faixasDeNivel(dados.level) > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="fx-pq">Aumentos de atributo (um passo de dado, no máximo d12):</span>
          {Array.from({ length: faixasDeNivel(dados.level) }, (_, i) => (
            <Escolha
              key={i}
              rotulo={`Aumento do nível ${(i + 1) * 20}`}
              compacta
              desligada={i > dados.raises.length}
              vazia={`Nível ${(i + 1) * 20}: escolher`}
              valor={dados.raises[i] ?? ''}
              opcoes={ATRIBUTOS.map((a) => ({
                valor: a,
                rotulo: `Nível ${(i + 1) * 20}: ${sigla(a)}`,
              }))}
              aoMudar={(v) => {
                const r = dados.raises.slice(0, i)
                if (v) r.push(v as Atributo, ...dados.raises.slice(i + 1))
                mudar({ raises: r })
              }}
            />
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <span className="fx-pq">
          Ajustes de poderes e equipamento (somam à conta do livro). PV e PM de poderes, como Mais
          Pontos de Vida, entram antes de a patente multiplicar; os finais, depois:
        </span>
        {(
          [
            ['powerHp', 'PV de poderes', -999, 9999],
            ['powerMp', 'PM de poderes', -999, 9999],
            ['hp', 'PV final', -999, 9999],
            ['mp', 'PM final', -999, 9999],
            ['defense', 'Defesa', -99, 99],
            ['magicDefense', 'Defesa Mágica', -99, 99],
            ['initiative', 'Iniciativa', -99, 99],
          ] as const
        ).map(([chave, rotulo, min, max]) => (
          <Numero
            key={chave}
            rotulo={`Ajuste de ${rotulo}`}
            valor={dados.adjust[chave]}
            min={min}
            max={max}
            aoMudar={(n) => mudar({ adjust: { ...dados.adjust, [chave]: n } })}
          />
        ))}
      </div>
      <div className="flex flex-col gap-1">
        <strong>Afinidades</strong>
        <div className="flex flex-wrap gap-2">
          {TIPOS_DE_DANO.map((t) => (
            <Escolha
              key={t}
              rotulo={`Afinidade a ${nomeDoCodigo(t)}`}
              compacta
              valor={dados.affinities[t] ?? ''}
              vazia={`${nomeDoCodigo(t)}: normal`}
              opcoes={AFINIDADES_DE_NPC.map((a) => ({
                valor: a,
                rotulo: `${nomeDoCodigo(t)}: ${NOME_DA_AFINIDADE[a]}`,
              }))}
              aoMudar={(v) => {
                const prox = { ...dados.affinities }
                if (v) prox[t] = v as AfinidadeDeNpc
                else delete prox[t]
                mudar({ affinities: prox })
              }}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <strong>Ataques{perfil.maxAttacks !== null ? ` (até ${perfil.maxAttacks})` : ''}</strong>
        {excesso && (
          <span className="fx-pq fu-aviso-pq">
            Ataques demais: só os primeiros {perfil.maxAttacks} valem.
          </span>
        )}
        {dados.attacks.map((a, i) => {
          const set = (x: Partial<typeof a>) =>
            mudar({ attacks: dados.attacks.map((y, j) => (j === i ? { ...y, ...x } : y)) })
          return (
            <div key={a.id || i} className="flex flex-wrap items-center gap-1.5">
              <Entrada
                className="w-44"
                aria-label="Nome do ataque"
                value={a.name}
                onChange={(e) => set({ name: e.target.value })}
              />
              {[0, 1].map((k) => (
                <Escolha
                  key={k}
                  rotulo={`Atributo ${k + 1} do ataque`}
                  compacta
                  valor={a.attributes[k]}
                  opcoes={ATRIBUTOS.map((x) => ({ valor: x, rotulo: sigla(x) }))}
                  aoMudar={(v) => {
                    if (!v) return
                    const par: [Atributo, Atributo] = [...a.attributes]
                    par[k] = v as Atributo
                    set({ attributes: par })
                  }}
                />
              ))}
              <Numero
                rotulo="Bônus na Precisão"
                valor={a.accuracy}
                min={-9}
                max={20}
                aoMudar={(accuracy) => set({ accuracy })}
              />
              <Numero
                rotulo="Dano (RA + n)"
                valor={a.damage}
                min={0}
                max={99}
                aoMudar={(damage) => set({ damage })}
              />
              <Escolha
                rotulo="Tipo de dano"
                compacta
                valor={a.type}
                opcoes={TIPOS_DE_DANO.map((t) => ({ valor: t, rotulo: nomeDoCodigo(t) }))}
                aoMudar={(v) => v && set({ type: v })}
              />
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={a.ranged}
                  onChange={(e) => set({ ranged: e.target.checked })}
                />
                distância
              </label>
              <Entrada
                className="w-40"
                aria-label="Observações"
                placeholder="multi (2)…"
                value={a.notes}
                onChange={(e) => set({ notes: e.target.value })}
              />
              <button
                type="button"
                className="fu-botao"
                onClick={() => mudar({ attacks: dados.attacks.filter((_, j) => j !== i) })}
              >
                Remover
              </button>
            </div>
          )
        })}
        <button
          type="button"
          className="fu-botao self-start"
          onClick={() =>
            mudar({
              attacks: [
                ...dados.attacks,
                {
                  id: novoId(),
                  name: '',
                  attributes: ['dex', 'mig'],
                  accuracy: 0,
                  damage: 5,
                  type: 'physical',
                  ranged: false,
                  notes: '',
                },
              ],
            })
          }
        >
          Adicionar ataque
        </button>
      </div>
      <div className="flex flex-col gap-1">
        <strong>Feitiços</strong>
        {dados.spells.map((s, i) => {
          const set = (x: Partial<typeof s>) =>
            mudar({ spells: dados.spells.map((y, j) => (j === i ? { ...y, ...x } : y)) })
          return (
            <div key={s.id || i} className="flex flex-wrap items-center gap-1.5">
              <Entrada
                className="w-44"
                aria-label="Nome do feitiço"
                value={s.name}
                onChange={(e) => set({ name: e.target.value })}
              />
              <Numero
                rotulo="Custo em PM"
                valor={s.cost}
                min={0}
                max={999}
                aoMudar={(cost) => set({ cost })}
              />
              <Entrada
                className="w-36"
                aria-label="Alvo"
                placeholder="Alvo"
                value={s.target}
                onChange={(e) => set({ target: e.target.value })}
              />
              {[0, 1].map((k) => (
                <Escolha
                  key={k}
                  rotulo={`Atributo ${k + 1} do teste de Magia`}
                  compacta
                  valor={s.attributes[k]}
                  opcoes={ATRIBUTOS.map((x) => ({ valor: x, rotulo: sigla(x) }))}
                  aoMudar={(v) => {
                    if (!v) return
                    const par: [Atributo, Atributo] = [...s.attributes]
                    par[k] = v as Atributo
                    set({ attributes: par })
                  }}
                />
              ))}
              <Numero
                rotulo="Bônus no teste de Magia"
                valor={s.accuracy ?? 0}
                min={-9}
                max={20}
                aoMudar={(accuracy) => set({ accuracy })}
              />
              <Numero
                rotulo="Dano (RA + n)"
                valor={s.damage ?? 0}
                min={0}
                max={99}
                aoMudar={(damage) => set({ damage })}
              />
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={s.damage === null}
                  onChange={(e) => set({ damage: e.target.checked ? null : 0 })}
                />
                sem dano
              </label>
              <Escolha
                rotulo="Tipo de dano do feitiço"
                compacta
                valor={s.type}
                opcoes={TIPOS_DE_DANO.map((t) => ({ valor: t, rotulo: nomeDoCodigo(t) }))}
                aoMudar={(v) => v && set({ type: v })}
              />
              <Entrada
                className="w-56"
                aria-label="Efeito"
                placeholder="Efeito"
                value={s.effect}
                onChange={(e) => set({ effect: e.target.value })}
              />
              <button
                type="button"
                className="fu-botao"
                onClick={() => mudar({ spells: dados.spells.filter((_, j) => j !== i) })}
              >
                Remover
              </button>
            </div>
          )
        })}
        <button
          type="button"
          className="fu-botao self-start"
          onClick={() =>
            mudar({
              spells: [
                ...dados.spells,
                {
                  id: novoId(),
                  name: '',
                  cost: 10,
                  target: '',
                  damage: null,
                  type: 'physical',
                  attributes: ['ins', 'wlp'],
                  effect: '',
                },
              ],
            })
          }
        >
          Adicionar feitiço
        </button>
        <Escolha
          rotulo="Feitiço de NPC do livro"
          compacta
          vazia="Adicionar um feitiço de NPC do livro (p. 310)"
          valor=""
          opcoes={FEITICOS_DE_NPC.map((f) => ({
            valor: f.id,
            rotulo: `${f.nome} (${f.pm}${f.porAlvo ? ' × A' : ''} PM)`,
            detalhe: f.texto,
          }))}
          aoMudar={(id) => {
            const f = FEITICOS_DE_NPC.find((x) => x.id === id)
            if (!f) return
            mudar({
              spells: [
                ...dados.spells,
                {
                  id: novoId(),
                  name: f.nome,
                  cost: f.pm,
                  target: f.alvo,
                  damage: f.dano,
                  type: 'physical',
                  attributes: ['ins', 'wlp'],
                  effect: f.texto,
                },
              ],
            })
          }}
        />
      </div>
      <div className="flex flex-col gap-1">
        <strong>Regras especiais</strong>
        {dados.specials.map((s, i) => {
          const set = (x: Partial<typeof s>) =>
            mudar({ specials: dados.specials.map((y, j) => (j === i ? { ...y, ...x } : y)) })
          return (
            <div key={s.id || i} className="flex flex-wrap items-start gap-1.5">
              <Entrada
                className="w-44"
                aria-label="Nome da regra"
                value={s.name}
                onChange={(e) => set({ name: e.target.value })}
              />
              <AreaDeTexto
                className="min-h-0 w-72"
                rows={2}
                aria-label="Texto da regra"
                value={s.text}
                onChange={(e) => set({ text: e.target.value })}
              />
              <button
                type="button"
                className="fu-botao"
                onClick={() => mudar({ specials: dados.specials.filter((_, j) => j !== i) })}
              >
                Remover
              </button>
            </div>
          )
        })}
        <button
          type="button"
          className="fu-botao self-start"
          onClick={() =>
            mudar({ specials: [...dados.specials, { id: novoId(), name: '', text: '' }] })
          }
        >
          Adicionar regra
        </button>
        <Escolha
          rotulo="Poder de NPC do livro"
          compacta
          vazia="Adicionar um poder de NPC do livro (p. 306)"
          valor=""
          opcoes={PODERES_DE_NPC.map((p) => ({
            valor: p.id,
            rotulo: `${p.nome}${p.limitado ? ' (limitado)' : ''}`,
            detalhe: p.texto,
          }))}
          aoMudar={(id) => {
            const p = PODERES_DE_NPC.find((x) => x.id === id)
            if (!p) return
            mudar({ specials: [...dados.specials, { id: novoId(), name: p.nome, text: p.texto }] })
          }}
        />
      </div>
    </div>
  )
}
