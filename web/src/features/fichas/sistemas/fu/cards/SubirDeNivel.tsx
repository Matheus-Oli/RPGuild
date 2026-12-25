import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Entrada } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { novoId } from '../../../componentes/edicao'
import { aplicarRemendo } from '../../../remendo'
import { CLASSES, classeDoCatalogo } from '../classes'
import { ATRIBUTOS, type DadosFu } from '../dados'
import {
  bloqueioDaHeroica,
  classesAbertas,
  classesDepoisDaSubida,
  dominada,
  dominadaNaSubida,
  faltaNaSubida,
  fichaDaMnemosfera,
  HEROICA_LIVRE,
  MAXIMO_DE_CLASSES_ABERTAS,
  mnemosferaComoClasse,
  mnemosferaDepoisDaSubida,
  NIVEL_DE_MASTERY,
  pedeAtributo,
  podeInvestirNaMnemosfera,
  podePorNivel,
  skillsNaClasse,
  subirDeNivel,
  textoDosBeneficios,
  type ClasseDaSubida,
  type Subida,
} from '../niveis'
import { useModoDeTecnosferas } from '../atlas/useRegras'
import { DA_CAMPANHA } from '../../../homebrew'
import { HEROICAS } from '../heroicas'
import { heroicaDaCriacao, useClassesDaCampanha, useDaCampanha } from '../homebrew'
import { defense, hpMaximo, ipMaximo, mpMaximo, NIVEL_MAXIMO, XP_POR_NIVEL } from '../regras'
import {
  NIVEL_DA_MNEMOSFERA_DOMINADA,
  nivelDaMnemosfera,
  nomeDaClasseDaMnemosfera,
  skillDaMnemosfera,
  usaClassesInatas,
} from '../techno/tecnosferas'
import { NOME_DO_ATRIBUTO } from '../textos'
import { useFu } from '../useFu'

const NOVA = 'nova:'
const EXISTENTE = 'tem:'
const MNEMO = 'mnemo:'

const valorDaClasse = (c: ClasseDaSubida | null) =>
  !c
    ? ''
    : 'existente' in c
      ? EXISTENTE + c.existente
      : 'mnemosfera' in c
        ? MNEMO + c.mnemosfera
        : NOVA + c.nova

const classeDoValor = (v: string): ClasseDaSubida | null =>
  v.startsWith(EXISTENTE)
    ? { existente: v.slice(EXISTENTE.length) }
    : v.startsWith(MNEMO)
      ? { mnemosfera: v.slice(MNEMO.length) }
      : v.startsWith(NOVA)
        ? { nova: v.slice(NOVA.length) }
        : null

/** "+3 HP · +1 MP · +1 Defense": o que muda nos números. */
function textoDaMudanca(antes: DadosFu, depois: DadosFu) {
  return (
    [
      ['PV', hpMaximo(depois) - hpMaximo(antes)],
      ['PM', mpMaximo(depois) - mpMaximo(antes)],
      ['PI', ipMaximo(depois) - ipMaximo(antes)],
      ['Defesa', defense(depois) - defense(antes)],
    ] as const
  )
    .filter(([, n]) => n)
    .map(([s, n]) => `${n > 0 ? '+' : '−'}${Math.abs(n)} ${s}`)
    .join(' · ')
}

/**
 * Subir de nível (livro básico, p. 227–229): gasta 10 XP, põe o nível numa classe (nova ou que já
 * tem, no máximo três não dominadas, nenhuma acima de 10) escolhendo a Skill, nos níveis 20 e 40 sobe
 * um atributo, pode trocar Identity e Theme e, se a classe chegar à Mastery, escolhe a Heroic Skill.
 *
 * Com classes inatas (Tecnosferas, Atlas Techno Fantasy p. 134 e 136) o nível vai numa classe inata ou
 * numa mnemosfera da ficha (até o nível 5, quando ganha a Heroic Skill), nunca numa classe nova; no
 * nível 50 ainda dá para gastar XP e investir o nível sem subir o personagem.
 */
function JanelaDeSubir({ onFechar }: { onFechar: () => void }) {
  const { dados, mudarDados, ficha } = useFu()
  const daCampanha = useClassesDaCampanha(dados, ficha.campaignId) ?? []
  const heroicasDaCampanha = useDaCampanha('heroic')
  const inatas = usaClassesInatas(useModoDeTecnosferas())
  const [ids] = useState(() => ({ classe: novoId(), heroica: novoId() }))
  const [s, setS] = useState<Subida>(() => ({
    classe: null,
    skill: null,
    atributo: null,
    identity: dados.traits.identity,
    theme: dados.traits.theme,
    heroica: null,
  }))
  const mudar = (r: Partial<Subida>) => setS((x) => ({ ...x, ...r }))
  const noMaximo = dados.level >= NIVEL_MAXIMO
  const novoNivel = Math.min(NIVEL_MAXIMO, dados.level + 1)
  const abertas = classesAbertas(dados)
  const cheio = abertas >= MAXIMO_DE_CLASSES_ABERTAS
  const jaTem = new Set(dados.classes.map((c) => c.catalog))

  const opcoesDeClasse = [
    ...dados.classes
      .filter((c) => !dominada(c))
      .map((c) => ({
        valor: EXISTENTE + c.id,
        rotulo: c.name || 'Classe livre',
        grupo: 'Classes que já tem',
        desligada: !podePorNivel(c),
        detalhe: podePorNivel(c)
          ? `nível ${c.level} → ${c.level + 1}`
          : 'todos os poderes no limite',
      })),
    ...(inatas ? dados.technospheres.mnemospheres : []).map((m) => ({
      valor: MNEMO + m.id,
      rotulo: m.name || nomeDaClasseDaMnemosfera(m),
      grupo: 'Mnemosferas',
      desligada: !podeInvestirNaMnemosfera(m),
      detalhe: podeInvestirNaMnemosfera(m)
        ? `${nomeDaClasseDaMnemosfera(m)} · nível ${nivelDaMnemosfera(m)} → ${nivelDaMnemosfera(m) + 1}`
        : nivelDaMnemosfera(m) >= NIVEL_DA_MNEMOSFERA_DOMINADA
          ? 'dominada (nível 5)'
          : 'sem classe do catálogo',
    })),
    ...(inatas
      ? []
      : [
          ...daCampanha.filter((x) => !x.jaTem).map((x) => ({ k: x.classe, grupo: DA_CAMPANHA })),
          ...CLASSES.filter((k) => !jaTem.has(k.id)).map((k) => ({ k, grupo: 'Classe nova' })),
        ]
    ).map(({ k, grupo }) => ({
      valor: NOVA + k.id,
      rotulo: k.nome,
      grupo,
      desligada: cheio,
      detalhe: cheio
        ? `já são ${MAXIMO_DE_CLASSES_ABERTAS} não dominadas`
        : textoDosBeneficios(k.beneficios),
    })),
  ]

  // A classe escolhida: do catálogo (para a lista de Skills) e como está hoje no personagem.
  const atual = s.classe && 'existente' in s.classe ? s.classe.existente : null
  const idDaMnemosfera = s.classe && 'mnemosfera' in s.classe ? s.classe.mnemosfera : null
  const mnemosfera = idDaMnemosfera
    ? (dados.technospheres.mnemospheres.find((m) => m.id === idDaMnemosfera) ?? null)
    : null
  const doPersonagem = mnemosfera
    ? mnemosferaComoClasse(mnemosfera)
    : atual
      ? (dados.classes.find((c) => c.id === atual) ?? null)
      : null
  const classe =
    s.classe && 'nova' in s.classe
      ? classeDoCatalogo(s.classe.nova)
      : classeDoCatalogo(doPersonagem?.catalog ?? null)
  const skills = classe
    ? skillsNaClasse(classe, doPersonagem).filter((k) => !mnemosfera || skillDaMnemosfera(k.id))
    : []
  const mnemosferaDepois = mnemosferaDepoisDaSubida(dados, s)
  const mnemosferaDominada =
    mnemosferaDepois && nivelDaMnemosfera(mnemosferaDepois) >= NIVEL_DA_MNEMOSFERA_DOMINADA
      ? mnemosferaDepois
      : null

  const depois = classesDepoisDaSubida(dados, s, ids.classe)
  const mastery = depois ? dominadaNaSubida(dados, depois) : undefined
  const comAsClasses: DadosFu | null = depois ? { ...dados, classes: depois } : null
  const atributo = pedeAtributo(dados, novoNivel)
  const falta = faltaNaSubida(dados, s, ids.classe, inatas)
  const remendo = falta ? null : subirDeNivel(dados, s, ids, inatas)
  const previa = remendo ? textoDaMudanca(dados, aplicarRemendo(dados, remendo)) : ''

  const confirmar = () => {
    if (!remendo) return
    mudarDados(remendo)
    onFechar()
  }

  return (
    <AreaDeRolagem>
      <div className="flex flex-col gap-3.5 p-7 max-lg:p-5">
        <h2 id="fu-subir-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          {noMaximo ? 'Investir um nível' : `Subir para o nível ${novoNivel}`}
        </h2>
        <p className="m-0 text-muted-foreground">
          Gasta {XP_POR_NIVEL} EXP (fica com {dados.exp - XP_POR_NIVEL}).{' '}
          {noMaximo
            ? 'O personagem fica no nível 50; o nível vai numa classe inata ou numa mnemosfera.'
            : 'PV e PM máximos sobem 1 pelo nível; os atuais ficam como estão.'}
        </p>
        {inatas && (
          <p className="fx-pq m-0">
            Classes inatas: o nível vai numa das suas classes ou numa mnemosfera (até o nível 5),
            nunca numa classe nova.
          </p>
        )}

        <div className="flex flex-col gap-1.5">
          <span className="text-muted-foreground">Classe do nível</span>
          <Escolha
            rotulo="Classe do nível"
            placeholder="Escolha a classe…"
            formato="lista"
            valor={valorDaClasse(s.classe)}
            opcoes={opcoesDeClasse}
            aoMudar={(v) =>
              mudar({ classe: classeDoValor(v), skill: null, heroica: null, heroicaDoMestre: null })
            }
          />
          {cheio && !inatas && (
            <span className="fx-pq">
              Já são {MAXIMO_DE_CLASSES_ABERTAS} classes não dominadas: classe nova só depois de
              dominar uma (nível {NIVEL_DE_MASTERY}).
            </span>
          )}
          {classe && s.classe && 'nova' in s.classe && (
            <span className="fx-pq">
              Benefícios iniciais de {classe.nome}: {textoDosBeneficios(classe.beneficios)}.
            </span>
          )}
        </div>

        {classe && (
          <div className="flex flex-col gap-1.5">
            <span className="text-muted-foreground">Poder do nível</span>
            <Escolha
              rotulo={`Poder do nível em ${classe.nome}`}
              placeholder="Escolha o poder…"
              formato="lista"
              valor={s.skill ?? ''}
              opcoes={skills.map((k) => ({
                valor: k.id,
                rotulo: k.nome,
                desligada: k.cheia,
                detalhe: k.cheia
                  ? 'no limite'
                  : k.sl
                    ? `NP ${k.sl} → ${k.sl + 1} (até ${k.maximo})`
                    : k.maximo > 1
                      ? `nova (até NP ${k.maximo})`
                      : 'nova',
              }))}
              aoMudar={(v) => mudar({ skill: v || null, heroica: null, heroicaDoMestre: null })}
            />
            {s.skill && (
              <span className="fx-pq">{skills.find((k) => k.id === s.skill)?.resumo}</span>
            )}
          </div>
        )}
        {doPersonagem && !classe && (
          <span className="fx-pq">
            Classe livre: a classe sobe para o nível {doPersonagem.level + 1}; escreva o poder no
            card Classes.
          </span>
        )}

        {mnemosferaDominada && (
          <div className="flex flex-col gap-1.5">
            <span className="text-muted-foreground">
              A mnemosfera chega ao nível {NIVEL_DA_MNEMOSFERA_DOMINADA} e é dominada: escolha o
              poder heroico dela (os requisitos valem só para a mnemosfera)
            </span>
            <Escolha
              rotulo="Poder heroico da mnemosfera"
              placeholder="Escolha o poder heroico…"
              formato="lista"
              valor={s.heroica ?? ''}
              opcoes={[
                ...HEROICAS.map((h) => {
                  const bloqueio = bloqueioDaHeroica(
                    fichaDaMnemosfera(dados, mnemosferaDominada),
                    h,
                  )
                  return {
                    valor: h.id,
                    rotulo: h.nome,
                    grupo: h.classes.length ? 'Da classe' : 'Genéricas',
                    desligada: !!bloqueio,
                    detalhe: bloqueio ?? undefined,
                  }
                }),
                {
                  valor: HEROICA_LIVRE,
                  rotulo: 'Poder heroico livre (escrever nas notas da mnemosfera)',
                  grupo: 'Outras',
                },
              ]}
              aoMudar={(v) => mudar({ heroica: v || null })}
            />
          </div>
        )}

        {mastery && comAsClasses && (
          <div className="flex flex-col gap-1.5">
            <span className="text-muted-foreground">
              {mastery.name} chega ao nível {NIVEL_DE_MASTERY} e é dominada: escolha um poder
              heroico
            </span>
            <Escolha
              rotulo="Poder heroico da maestria"
              placeholder="Escolha o poder heroico…"
              formato="lista"
              valor={s.heroicaDoMestre?.id ?? s.heroica ?? ''}
              opcoes={[
                ...heroicasDaCampanha.opcoes,
                ...HEROICAS.map((h) => {
                  const bloqueio = bloqueioDaHeroica(comAsClasses, h)
                  return {
                    valor: h.id,
                    rotulo: h.nome,
                    grupo: h.classes.length ? 'Com classe dominada' : 'Para qualquer personagem',
                    desligada: !!bloqueio,
                    detalhe: bloqueio ?? undefined,
                  }
                }),
                {
                  valor: HEROICA_LIVRE,
                  rotulo: 'Poder heroico livre (escrever no card)',
                  grupo: 'Outras',
                },
              ]}
              aoMudar={(v) => {
                const c = heroicasDaCampanha.achar(v)
                mudar({
                  heroica: c ? HEROICA_LIVRE : v || null,
                  heroicaDoMestre: c ? { ...heroicaDaCriacao(c), id: c.id } : null,
                })
              }}
            />
            {s.heroica && (
              <span className="fx-pq">
                {s.heroicaDoMestre?.notes ?? HEROICAS.find((h) => h.id === s.heroica)?.resumo}
              </span>
            )}
          </div>
        )}

        {atributo && !noMaximo && (
          <div className="flex flex-col gap-1.5">
            <span className="text-muted-foreground">
              Nível {novoNivel}: um atributo base sobe um tamanho (até d12)
            </span>
            <Escolha
              rotulo="Atributo que sobe"
              formato="botoes"
              valor={s.atributo ?? ''}
              opcoes={ATRIBUTOS.map((a) => ({
                valor: a,
                rotulo: `${NOME_DO_ATRIBUTO[a].sigla} d${dados.attributes[a]}${dados.attributes[a] < 12 ? ` → d${dados.attributes[a] + 2}` : ''}`,
                desligada: dados.attributes[a] >= 12,
              }))}
              aoMudar={(v) => mudar({ atributo: ATRIBUTOS.find((a) => a === v) ?? null })}
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <label className="flex flex-col gap-1.5">
            <span className="text-muted-foreground">Identidade (pode mudar)</span>
            <Entrada
              value={s.identity}
              maxLength={80}
              onChange={(e) => mudar({ identity: e.target.value })}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-muted-foreground">Tema (pode mudar)</span>
            <Entrada
              value={s.theme}
              maxLength={80}
              onChange={(e) => mudar({ theme: e.target.value })}
            />
          </label>
        </div>

        <p className="m-0" role="status">
          {falta ? (
            <span className="text-muted-foreground">{falta}</span>
          ) : (
            <>
              {noMaximo ? 'Pronto para investir o nível' : 'Pronto para o nível'}{' '}
              <b className="num">{novoNivel}</b>
              {previa && <span className="num"> · {previa}</span>}.
            </>
          )}
        </p>
        <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
          <Button type="button" onClick={onFechar}>
            CANCELAR
          </Button>
          <Button type="button" disabled={!remendo} onClick={confirmar}>
            SUBIR DE NÍVEL
          </Button>
        </div>
      </div>
    </AreaDeRolagem>
  )
}

/** O botão do card Nível e XP que abre a janela de subir de nível. */
export function BotaoSubirDeNivel() {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button type="button" className="bj-link" onClick={() => setAberto(true)}>
        Subir de nível (−{XP_POR_NIVEL} EXP)
      </button>
      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        rotuloId="fu-subir-t"
        className="max-w-[560px]"
      >
        {aberto && <JanelaDeSubir onFechar={() => setAberto(false)} />}
      </Modal>
    </>
  )
}
