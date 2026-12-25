import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import {
  AbasDoCard,
  BotaoAdicionar,
  CampoDeTexto,
  CampoNumerico,
  TextoLongo,
} from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { CLASSES, classeDoCatalogo, NOME_DO_ATLAS, type ClasseFu } from '../classes'
import { efeitoDaHeroica, efeitoDaSkill, type EfeitoDaSkill } from '../efeitos'
import { DA_CAMPANHA } from '../../../homebrew'
import { comAClassePropria } from '../classes/proprias'
import { heroicaDoCatalogo } from '../heroicas'
import { useClassesDaCampanha, useDaCampanha, type ClasseDaCampanha } from '../homebrew'
import { fazProjects, fazRituals, marciaisLiberados } from '../motor'
import {
  type ClasseDoPersonagem,
  dominada,
  type HeroicaDoPersonagem,
  heroicasDevidas,
  heroicasParaEscolher,
  MAXIMO_DE_CLASSES_ABERTAS,
  NIVEL_DE_MASTERY,
  niveisNasClasses,
  novaClasse,
  podeAbrirClasse,
  podePorNivel,
  porNivel,
  skillsNaClasse,
  textoDosBeneficios,
  tirarNivel,
} from '../niveis'
import { useFu } from '../useFu'

const LIVRE = 'livre'

/** Nas Skills do Atlas, "NP" é o nível do personagem: a dica diz quanto vale na ficha. */
const comNp = (texto: string, nivel: number) =>
  /\bNP\b/.test(texto) ? `${texto} (NP = nível do personagem; na sua ficha, NP = ${nivel}.)` : texto

const NOME_DO_MARCIAL = {
  melee: 'armas corpo a corpo',
  ranged: 'armas à distância',
  armor: 'armaduras',
  shields: 'escudos',
} as const

/** A marca das Skills que o motor soma sozinho; a dica diz o quê. */
function NoMotor({ efeito }: { efeito: EfeitoDaSkill }) {
  if (efeito.tipo !== 'automatica') return null
  return (
    <span className="fu-motor" title={`Na conta da ficha: ${efeito.nota}`}>
      no motor
    </span>
  )
}

/** O que as classes liberam: itens marciais, Rituals e Projects. */
function Liberados() {
  const { dados } = useFu()
  const marciais = [...marciaisLiberados(dados)].map((m) => NOME_DO_MARCIAL[m])
  const partes = [
    marciais.length
      ? `equipa ${marciais.slice(0, -1).join(', ')}${marciais.length > 1 ? ' e ' : ''}${marciais.at(-1)} marciais`
      : '',
    fazRituals(dados) ? 'faz rituais' : '',
    fazProjects(dados) ? 'faz projetos' : '',
  ].filter(Boolean)
  if (!partes.length) return null
  return <p className="fx-pq m-0">Pelas classes: {partes.join(' · ')}.</p>
}

const origemDaClasse = (c: ClasseFu) =>
  c.propria
    ? 'Criada pelo mestre'
    : `${c.livro ? NOME_DO_ATLAS[c.livro] : 'Livro básico'}, p. ${c.pagina}`

/** As classes do personagem (até três não dominadas), com as Skills e as Heroic Skills. */
export function Classes({ criadaPeloMestre = false }: { criadaPeloMestre?: boolean }) {
  const { dados, mudarDados, ficha, naCriacao } = useFu()
  const daCampanha = useClassesDaCampanha(dados, ficha.campaignId)
  const editavel = useEdicao()
  const [nova, setNova] = useState<ClasseFu | null>(null)
  const mudarLista = (mudar: (l: ClasseDoPersonagem[]) => ClasseDoPersonagem[]) =>
    mudarDados((d) => ({ classes: mudar(d.classes) }))
  const soma = niveisNasClasses(dados)
  const jaTem = new Set(dados.classes.map((c) => c.catalog))
  const pode = podeAbrirClasse(dados)

  const escolherClasse = (valor: string) => {
    if (valor === LIVRE) {
      mudarLista((l) => [
        ...l,
        { id: novoId(), catalog: null, name: '', level: 1, choice: null, skills: [] },
      ])
      return
    }
    const classe = classeDoCatalogo(valor)
    if (classe) setNova(classe)
  }

  return (
    <div className="fu-classes">
      <p className="fx-pq fu-classes-soma" data-aviso={soma !== dados.level || undefined}>
        Níveis nas classes: <b className="num">{soma}</b> de {dados.level} (nível do personagem)
        {soma < dados.level && ` · faltam ${dados.level - soma}`}
        {soma > dados.level && ' · passou do nível do personagem'}
      </p>
      <Liberados />
      <ListaEditavel
        itens={dados.classes}
        aoMudar={mudarLista}
        nome={(c) => c.name}
        vazio={<p className="fx-pq">Nenhuma classe ainda.</p>}
      >
        {(c, { mudar, remover }) => {
          const classe = classeDoCatalogo(c.catalog)
          return classe ? (
            <ClasseDoCatalogo c={c} classe={classe} mudar={mudar} remover={remover} />
          ) : (
            <ClasseLivre c={c} mudar={mudar} remover={remover} />
          )
        }}
      </ListaEditavel>
      {nova && editavel && (
        <div className="fu-classe fu-classe-nova">
          <div className="fx-row fu-classe-topo">
            <b className="fu-classe-nome">{nova.nome}</b>
            <button type="button" className="bj-link" onClick={() => setNova(null)}>
              Cancelar
            </button>
          </div>
          <span className="fx-pq">{nova.frase}</span>
          <span className="fx-pq">Benefícios iniciais: {textoDosBeneficios(nova.beneficios)}</span>
          <Escolha
            rotulo={`Poder do primeiro nível de ${nova.nome}`}
            acao
            compacta
            placeholder="Escolha o poder do primeiro nível…"
            valor=""
            opcoes={nova.skills.map((s) => ({
              valor: s.id,
              rotulo: s.nome,
              detalhe: s.maximo > 1 ? `até NP ${s.maximo}` : undefined,
            }))}
            aoMudar={(skill) => {
              if (!skill) return
              mudarDados((d) => ({
                classes: [...d.classes, novaClasse(novoId(), nova, skill)],
                homebrewClasses: comAClassePropria(d.homebrewClasses, nova.id),
              }))
              setNova(null)
            }}
          />
        </div>
      )}
      {editavel &&
        !nova &&
        (pode ? (
          <NovaClasse
            daCampanha={daCampanha}
            comAbas={!!naCriacao}
            mestre={criadaPeloMestre}
            jaTem={jaTem}
            aoEscolher={escolherClasse}
          />
        ) : (
          <span className="fx-pq">
            Já são {MAXIMO_DE_CLASSES_ABERTAS} classes não dominadas: domine uma (nível{' '}
            {NIVEL_DE_MASTERY}) para pegar outra.
          </span>
        ))}
      <Heroicas />
    </div>
  )
}

const DE_ONDE = [
  { id: 'padrao', rotulo: 'Padrão' },
  { id: 'mestre', rotulo: 'Criadas pelo mestre' },
] as const

/** A lista de classes: na criação do personagem, em duas abas; na ficha, numa lista só. */
function NovaClasse({
  daCampanha,
  comAbas,
  mestre,
  jaTem,
  aoEscolher,
}: {
  /** null: a campanha não usa homebrew. */
  daCampanha: ClasseDaCampanha[] | null
  comAbas: boolean
  mestre: boolean
  jaTem: Set<string | null>
  aoEscolher: (valor: string) => void
}) {
  const [aba, setAba] = useState<(typeof DE_ONDE)[number]['id']>('padrao')
  const doMestre = (daCampanha ?? []).map((x) => ({
    valor: x.classe.id,
    rotulo: x.classe.nome,
    grupo: comAbas ? undefined : DA_CAMPANHA,
    desligada: x.jaTem,
    detalhe: x.jaTem ? 'já tem' : x.escondida ? '(escondida)' : undefined,
  }))
  const doLivro = [
    ...CLASSES.map((k) => ({
      valor: k.id,
      rotulo: k.nome,
      grupo: !comAbas && doMestre.length ? 'Do livro' : undefined,
      desligada: jaTem.has(k.id),
      detalhe: jaTem.has(k.id) ? 'já tem' : undefined,
    })),
    {
      valor: LIVRE,
      rotulo: 'Classe livre (escrever à mão)',
      grupo: !comAbas && doMestre.length ? 'Do livro' : undefined,
    },
  ]
  const soDoMestre = comAbas && daCampanha !== null && aba === 'mestre'
  return (
    <>
      {comAbas && daCampanha && (
        <AbasDoCard rotulo="De onde vem a classe" opcoes={DE_ONDE} valor={aba} aoMudar={setAba} />
      )}
      {soDoMestre && !doMestre.length ? (
        <p className="fx-pq">
          {mestre
            ? 'Você ainda não criou nenhuma. Crie na página da campanha, em Homebrew.'
            : 'O mestre ainda não liberou nenhuma.'}
        </p>
      ) : (
        <Escolha
          rotulo="Adicionar classe"
          acao
          compacta
          placeholder="Adicionar classe…"
          className="fu-adicionar"
          valor=""
          opcoes={soDoMestre ? doMestre : comAbas ? doLivro : [...doMestre, ...doLivro]}
          aoMudar={(v) => v && aoEscolher(v)}
        />
      )}
    </>
  )
}

function Cabecalho({
  c,
  nome,
  remover,
}: {
  c: ClasseDoPersonagem
  nome: React.ReactNode
  remover: () => void
}) {
  return (
    <div className="fx-row fu-classe-topo">
      {nome}
      <span className="fu-classe-nivel num">{dominada(c) ? 'Dominada' : `Nível ${c.level}`}</span>
      <BotaoRemover nome={c.name || 'classe'} onClick={remover} />
    </div>
  )
}

function ClasseDoCatalogo({
  c,
  classe,
  mudar,
  remover,
}: {
  c: ClasseDoPersonagem
  classe: ClasseFu
  mudar: (r: Partial<ClasseDoPersonagem>) => void
  remover: () => void
}) {
  const editavel = useEdicao()
  const { dados: ficha } = useFu()
  const nivel = ficha.level
  const skills = skillsNaClasse(classe, c)
  const trocar = (nova: ClasseDoPersonagem | null) =>
    nova && mudar({ level: nova.level, skills: nova.skills })
  return (
    <div className="fu-classe">
      <Cabecalho
        c={c}
        remover={remover}
        nome={
          <span className="fu-classe-nome">
            <b>{classe.nome}</b>
            <DicaInfo
              texto={`${classe.frase} benefícios iniciais: ${textoDosBeneficios(classe.beneficios)}. ${origemDaClasse(classe)}.`}
            />
          </span>
        }
      />
      {classe.beneficios.hpOuMp && (
        <div className="fx-row">
          <span className="fx-pq">Benefício inicial +{classe.beneficios.hpOuMp}:</span>
          <Escolha
            rotulo={`Benefício inicial de ${classe.nome}`}
            formato="botoes"
            compacta
            valor={c.choice === 'mp' ? 'mp' : 'hp'}
            desligada={!editavel}
            opcoes={[
              { valor: 'hp', rotulo: 'PV' },
              { valor: 'mp', rotulo: 'PM' },
            ]}
            aoMudar={(v) => v && mudar({ choice: v })}
          />
        </div>
      )}
      <ul className="fu-skills">
        {skills
          .filter((s) => s.sl > 0)
          .map((s) => (
            <li key={s.id} className="fu-skill">
              <span className="fu-skill-nome">
                {s.nome}
                <DicaInfo texto={comNp(s.resumo, nivel)} />
                <NoMotor efeito={efeitoDaSkill(s.id)} />
              </span>
              <span className="fu-sl num" title="Nível de poder">
                {s.maximo > 1 ? `NP ${s.sl}/${s.maximo}` : 'NP 1'}
              </span>
              {editavel && c.level > 1 && (
                <button
                  type="button"
                  className="fu-sl-bt"
                  aria-label={`Tirar um nível de ${s.nome}`}
                  title="Tirar este nível"
                  onClick={() => trocar(tirarNivel(c, s.id))}
                >
                  −
                </button>
              )}
            </li>
          ))}
      </ul>
      {editavel && podePorNivel(c) && (
        <Escolha
          rotulo={`Pôr um nível em ${classe.nome}`}
          acao
          compacta
          placeholder={`Pôr um nível (${c.level + 1})…`}
          valor=""
          opcoes={skills.map((s) => ({
            valor: s.id,
            rotulo: s.nome,
            desligada: s.cheia,
            detalhe: s.cheia
              ? 'no limite'
              : s.maximo > 1
                ? `NP ${s.sl} → ${s.sl + 1} (até ${s.maximo})`
                : 'nova',
          }))}
          aoMudar={(skill) => skill && trocar(porNivel(c, skill))}
        />
      )}
      {c.level === NIVEL_DE_MASTERY - 1 && editavel && (
        <span className="fx-pq">No próximo nível a classe é dominada e dá um poder heroico.</span>
      )}
    </div>
  )
}

function ClasseLivre({
  c,
  mudar,
  remover,
}: {
  c: ClasseDoPersonagem
  mudar: (r: Partial<ClasseDoPersonagem>) => void
  remover: () => void
}) {
  const editavel = useEdicao()
  // Na classe livre, o `catalog` de cada Skill guarda o nome escrito à mão.
  const mudarSkill = (i: number, r: Partial<ClasseDoPersonagem['skills'][number]>) =>
    mudar({ skills: c.skills.map((s, j) => (j === i ? { ...s, ...r } : s)) })
  return (
    <div className="fu-classe">
      <div className="fx-row fu-classe-topo">
        <CampoDeTexto
          className="fu-classe-livre"
          rotulo="Nome da classe"
          placeholder="Nome da classe"
          valor={c.name}
          maxLength={60}
          aoMudar={(name) => mudar({ name })}
        />
        <span className="fu-classe-nivel num">
          Nível{' '}
          <CampoNumerico
            className="fu-classe-num"
            rotulo="Nível da classe"
            valor={c.level}
            min={1}
            max={NIVEL_DE_MASTERY}
            aoMudar={(level) => mudar({ level })}
          />
        </span>
        <BotaoRemover nome={c.name || 'classe'} onClick={remover} />
      </div>
      <ul className="fu-skills">
        {c.skills.map((s, i) => (
          <li key={i} className="fu-skill">
            <CampoDeTexto
              className="fu-skill-livre"
              rotulo="Nome do poder"
              placeholder="Nome do poder"
              valor={s.catalog}
              maxLength={60}
              aoMudar={(catalog) => mudarSkill(i, { catalog })}
            />
            <span className="fu-sl num">
              NP{' '}
              <CampoNumerico
                className="fu-classe-num"
                rotulo="Nível de poder"
                valor={s.level}
                min={1}
                max={10}
                aoMudar={(level) => mudarSkill(i, { level })}
              />
            </span>
            <BotaoRemover
              nome={s.catalog || 'Poder'}
              onClick={() => mudar({ skills: c.skills.filter((_, j) => j !== i) })}
            />
          </li>
        ))}
      </ul>
      {editavel && (
        <BotaoAdicionar onClick={() => mudar({ skills: [...c.skills, { catalog: '', level: 1 }] })}>
          Adicionar poder
        </BotaoAdicionar>
      )}
      {dominada(c) && <span className="fx-pq">Classe dominada.</span>}
    </div>
  )
}

function Heroicas() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const daCampanha = useDaCampanha('heroic')
  const devidas = heroicasDevidas(dados)
  const faltam = devidas - dados.heroicSkills.length
  if (!devidas && !dados.heroicSkills.length) return null
  const mudarLista = (mudar: (l: HeroicaDoPersonagem[]) => HeroicaDoPersonagem[]) =>
    mudarDados((d) => ({ heroicSkills: mudar(d.heroicSkills) }))
  const escolher = (valor: string) => {
    const h = heroicaDoCatalogo(valor)
    mudarLista((l) => [
      ...l,
      { id: novoId(), catalog: h?.id ?? null, name: h?.nome ?? '', notes: '' },
    ])
  }
  return (
    <div className="fu-heroicas">
      <h4 className="fu-heroicas-titulo">Poderes heroicos</h4>
      <ListaEditavel itens={dados.heroicSkills} aoMudar={mudarLista} nome={(h) => h.name}>
        {(h, { mudar, remover }) => {
          const doLivro = heroicaDoCatalogo(h.catalog)
          return (
            <div className="fx-row fu-heroica">
              {doLivro ? (
                <span className="fu-skill-nome">
                  <b>{doLivro.nome}</b>
                  <DicaInfo texto={doLivro.resumo} />
                  <NoMotor efeito={efeitoDaHeroica(doLivro.id)} />
                </span>
              ) : (
                <>
                  <CampoDeTexto
                    className="fu-skill-livre"
                    rotulo="Nome do poder heroico"
                    placeholder="Nome do poder heroico"
                    valor={h.name}
                    maxLength={60}
                    aoMudar={(name) => mudar({ name })}
                  />
                  <TextoLongo
                    className="fu-heroica-nota"
                    rotulo="O que ela faz"
                    placeholder="O que ela faz"
                    valor={h.notes}
                    maxLength={300}
                    aoMudar={(notes) => mudar({ notes })}
                  />
                </>
              )}
              <BotaoRemover nome={h.name || 'Poder heroico'} onClick={remover} />
            </div>
          )
        }}
      </ListaEditavel>
      {faltam > 0 && (
        <div className="cn-aviso" role="status">
          <span>
            {faltam === 1
              ? 'Classe dominada: escolha um poder heroico.'
              : `Classes dominadas: escolha ${faltam} poderes heroicos.`}
          </span>
        </div>
      )}
      {faltam > 0 && editavel && (
        <Escolha
          rotulo="Escolher poder heroico"
          acao
          compacta
          placeholder="Escolher poder heroico…"
          valor=""
          opcoes={[
            ...daCampanha.opcoes,
            ...heroicasParaEscolher(dados).map(({ heroica, bloqueio }) => ({
              valor: heroica.id,
              rotulo: heroica.nome,
              grupo: heroica.livro
                ? NOME_DO_ATLAS[heroica.livro]
                : heroica.classes.length
                  ? 'Com classe dominada'
                  : 'Para qualquer personagem',
              desligada: !!bloqueio,
              detalhe: bloqueio ?? undefined,
            })),
            { valor: LIVRE, rotulo: 'Poder heroico livre (escrever à mão)', grupo: 'Outras' },
          ]}
          aoMudar={(v) => v && (daCampanha.adicionar(v) || escolher(v))}
        />
      )}
    </div>
  )
}
