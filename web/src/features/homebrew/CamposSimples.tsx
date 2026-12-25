import { AreaDeTexto, Campo, Entrada } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import {
  GRUPOS_DE_PERICIA,
  type DanoExtraDaArma,
  type GrupoDePericia,
} from '@/features/fichas/sistemas/coc/dados'
import { idDaSugestao, sugestaoDaCriacao } from '@/features/fichas/sistemas/coc/homebrew'
import {
  NOME_DA_PERICIA,
  NOME_DO_GRUPO,
  nomeDaOutraPericia,
  SUGESTOES_DE_PERICIA,
} from '@/features/fichas/sistemas/coc/textos'
import type { PropsDosCampos } from './tipos'

/** Duas ou três colunas no PC, uma no celular. */
const LINHA = 'grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]'

/** O título de uma escolha (as pílulas têm o próprio nome para leitores de tela). */
function Rotulado({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="font-semibold">{titulo}</span>
      {children}
    </div>
  )
}

// ---- Arma ----

export interface FormDaArma {
  skill: string
  damage: string
  db: DanoExtraDaArma
  impale: boolean
  range: string
  attacks: string
  capacity: string
  malfunction: string
  notes: string
}

/** O Dano Extra de costume: luta soma tudo, arremesso soma metade, arma de fogo não soma. */
const danoExtraDe = (skill: string): DanoExtraDaArma =>
  skill.startsWith('firearms') ? 'none' : skill === 'throw' ? 'half' : 'full'

const DE_COMBATE = (s: { grupo: GrupoDePericia; nome: string }) =>
  (s.grupo === 'fighting' || s.grupo === 'firearms') && s.nome !== ''

export function CamposDaArma({ id, f, mudar, erros, pericias }: PropsDosCampos<FormDaArma>) {
  const daCampanha = pericias.map(sugestaoDaCriacao).filter(DE_COMBATE)
  const opcoes = [
    ...daCampanha.map((s) => ({
      valor: idDaSugestao(s) as string,
      rotulo: nomeDaOutraPericia(s.grupo, s.nome),
      grupo: 'Da campanha',
    })),
    ...(['fightingBrawl', 'firearmsHandgun', 'firearmsRifle', 'throw'] as const).map((p) => ({
      valor: p as string,
      rotulo: NOME_DA_PERICIA[p],
      grupo: 'Da ficha',
    })),
    ...SUGESTOES_DE_PERICIA.filter(DE_COMBATE).map((s) => ({
      valor: idDaSugestao(s) as string,
      rotulo: nomeDaOutraPericia(s.grupo, s.nome),
      grupo: 'Especializações',
    })),
  ]
  // A perícia pode ter sido apagada da campanha: a arma continua com ela.
  const [grupo, nome] = f.skill.split(':')
  if (nome && !opcoes.some((o) => o.valor === f.skill))
    opcoes.push({
      valor: f.skill,
      rotulo: nomeDaOutraPericia(grupo as GrupoDePericia, nome),
      grupo: 'Outra',
    })
  return (
    <>
      <Rotulado titulo="Perícia">
        <Escolha
          rotulo="Perícia"
          formato="lista"
          valor={f.skill}
          opcoes={opcoes}
          aoMudar={(skill) => mudar({ skill, db: danoExtraDe(skill) })}
        />
      </Rotulado>
      <div className={LINHA}>
        <Campo
          id={`${id}-dano`}
          rotulo="Dano"
          erro={erros.damage}
          mensagem="Espingarda: um por distância, como 4d6/2d6/1d6."
        >
          <Entrada
            id={`${id}-dano`}
            value={f.damage}
            maxLength={40}
            invalido={!!erros.damage}
            placeholder="Ex.: 1d8+1"
            onChange={(e) => mudar({ damage: e.target.value })}
          />
        </Campo>
        <Rotulado titulo="Soma o Dano Extra">
          <Escolha
            rotulo="Soma o Dano Extra"
            valor={f.db}
            opcoes={[
              { valor: 'full', rotulo: 'Todo' },
              { valor: 'half', rotulo: 'Metade' },
              { valor: 'none', rotulo: 'Não' },
            ]}
            aoMudar={(db) => mudar({ db: db as DanoExtraDaArma })}
          />
        </Rotulado>
      </div>
      <div className={LINHA}>
        <Campo id={`${id}-alcance`} rotulo="Alcance">
          <Entrada
            id={`${id}-alcance`}
            value={f.range}
            maxLength={30}
            placeholder="Ex.: 15 m ou Toque"
            onChange={(e) => mudar({ range: e.target.value })}
          />
        </Campo>
        <Campo id={`${id}-usos`} rotulo="Usos por rodada">
          <Entrada
            id={`${id}-usos`}
            value={f.attacks}
            maxLength={30}
            placeholder="Ex.: 1 (3)"
            onChange={(e) => mudar({ attacks: e.target.value })}
          />
        </Campo>
      </div>
      <div className={LINHA}>
        <Campo
          id={`${id}-municao`}
          rotulo="Munição"
          erro={erros.capacity}
          mensagem="Quantos tiros cabem. Vazio: não usa."
        >
          <Entrada
            id={`${id}-municao`}
            inputMode="numeric"
            value={f.capacity}
            maxLength={4}
            invalido={!!erros.capacity}
            placeholder="Ex.: 6"
            onChange={(e) => mudar({ capacity: e.target.value })}
          />
        </Campo>
        <Campo
          id={`${id}-defeito`}
          rotulo="Defeito"
          erro={erros.malfunction}
          mensagem="Desse número para cima, emperra. Vazio: não tem."
        >
          <Entrada
            id={`${id}-defeito`}
            inputMode="numeric"
            value={f.malfunction}
            maxLength={3}
            invalido={!!erros.malfunction}
            placeholder="Ex.: 98"
            onChange={(e) => mudar({ malfunction: e.target.value })}
          />
        </Campo>
      </div>
      <Rotulado titulo="Empala no sucesso extremo">
        <Escolha
          rotulo="Empala no sucesso extremo"
          valor={f.impale ? 'sim' : 'nao'}
          opcoes={[
            { valor: 'sim', rotulo: 'Sim' },
            { valor: 'nao', rotulo: 'Não' },
          ]}
          aoMudar={(v) => mudar({ impale: v === 'sim' })}
        />
      </Rotulado>
      <Campo id={`${id}-notas`} rotulo="Notas">
        <Entrada
          id={`${id}-notas`}
          value={f.notes}
          maxLength={200}
          placeholder="Ex.: atordoa o alvo"
          onChange={(e) => mudar({ notes: e.target.value })}
        />
      </Campo>
    </>
  )
}

// ---- Magia ----

export interface FormDaMagia {
  mp: string
  san: string
  pow: string
  castingTime: string
  summary: string
  notes: string
}

const CUSTOS_DA_MAGIA = [
  { campo: 'mp', rotulo: 'Pontos de magia', exemplo: 'Ex.: 8' },
  { campo: 'san', rotulo: 'Sanidade', exemplo: 'Ex.: 1d6' },
  { campo: 'pow', rotulo: 'POD (perda permanente)', exemplo: 'Ex.: 5' },
] as const

export function CamposDaMagia({ id, f, mudar, erros }: PropsDosCampos<FormDaMagia>) {
  return (
    <>
      <div className={LINHA}>
        {CUSTOS_DA_MAGIA.map(({ campo, rotulo, exemplo }) => (
          <Campo key={campo} id={`${id}-${campo}`} rotulo={rotulo} erro={erros[campo]}>
            <Entrada
              id={`${id}-${campo}`}
              value={f[campo]}
              maxLength={20}
              invalido={!!erros[campo]}
              placeholder={exemplo}
              onChange={(e) => mudar({ [campo]: e.target.value })}
            />
          </Campo>
        ))}
      </div>
      <Campo id={`${id}-tempo`} rotulo="Tempo de conjuração">
        <Entrada
          id={`${id}-tempo`}
          value={f.castingTime}
          maxLength={60}
          placeholder="Ex.: 1 rodada"
          onChange={(e) => mudar({ castingTime: e.target.value })}
        />
      </Campo>
      <Campo id={`${id}-efeito`} rotulo="Efeito">
        <AreaDeTexto
          id={`${id}-efeito`}
          value={f.summary}
          maxLength={2000}
          placeholder="O que a magia faz."
          onChange={(e) => mudar({ summary: e.target.value })}
        />
      </Campo>
      <Campo id={`${id}-notas`} rotulo="Notas">
        <Entrada
          id={`${id}-notas`}
          value={f.notes}
          maxLength={300}
          placeholder="Ex.: exige um símbolo desenhado no chão"
          onChange={(e) => mudar({ notes: e.target.value })}
        />
      </Campo>
    </>
  )
}

// ---- Perícia ----

export interface FormDaPericia {
  group: GrupoDePericia
  base: string
}

export function CamposDaPericia({ id, f, mudar, erros }: PropsDosCampos<FormDaPericia>) {
  return (
    <>
      <Rotulado titulo="Tipo">
        <Escolha
          rotulo="Tipo"
          formato="lista"
          valor={f.group}
          opcoes={GRUPOS_DE_PERICIA.filter((g) => g !== 'uncommon')
            .toReversed()
            .map((g) => ({
              valor: g,
              rotulo: g === 'custom' ? 'Perícia própria' : `Especialização de ${NOME_DO_GRUPO[g]}`,
            }))}
          aoMudar={(g) => mudar({ group: g as GrupoDePericia })}
        />
      </Rotulado>
      <Campo
        id={`${id}-base`}
        rotulo="Base (%)"
        erro={erros.base}
        mensagem="A chance de quem não pôs nenhum ponto nela."
      >
        <Entrada
          id={`${id}-base`}
          inputMode="numeric"
          value={f.base}
          maxLength={2}
          invalido={!!erros.base}
          placeholder="Ex.: 5"
          onChange={(e) => mudar({ base: e.target.value })}
        />
      </Campo>
    </>
  )
}

// ---- Item ----

export interface FormDoItem {
  notes: string
}

export function CamposDoItem({ id, f, mudar }: PropsDosCampos<FormDoItem>) {
  return (
    <Campo id={`${id}-notas`} rotulo="Descrição">
      <AreaDeTexto
        id={`${id}-notas`}
        value={f.notes}
        maxLength={1000}
        placeholder="O que é e para que serve."
        onChange={(e) => mudar({ notes: e.target.value })}
      />
    </Campo>
  )
}
