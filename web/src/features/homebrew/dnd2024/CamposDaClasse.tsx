import { Plus, X } from 'lucide-react'
import { AreaDeTexto, Entrada } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { useRegistrosDoTipo } from '@/features/fichas/sistemas/dnd2024/criacao/catalogo'
import { DADOS_DE_VIDA, PERICIAS } from '@/features/fichas/sistemas/dnd2024/dados'
import {
  ARMADURAS_DA_CLASSE,
  ARMAS_DA_CLASSE,
  chaveDaClasse,
  NOME_DA_ARMADURA,
  NOME_DA_ARMA,
  NOME_DA_CONJURACAO,
  TIPOS_DE_CONJURACAO,
} from '@/features/fichas/sistemas/dnd2024/homebrew'
import { NOME_DA_PERICIA } from '@/features/fichas/sistemas/dnd2024/textos'
import { CampoDeLinha, CampoLongo, Linha, Marcar, Rotulado } from '../campos'
import type { PropsDosCampos } from '../tipos'
import type { FormDaClasse, FormDaSubclasse, FormDoPoder } from './formularios'
import { OPCOES_DE_ATRIBUTO } from './opcoes'

const MAXIMO_DE_PODERES = 30

/** Os poderes por nível: nome, nível e texto. */
function Poderes({
  poderes,
  erro,
  dica,
  aoMudar,
}: {
  poderes: FormDoPoder[]
  erro?: string
  dica: string
  aoMudar: (p: FormDoPoder[]) => void
}) {
  const mudar = (i: number, r: Partial<FormDoPoder>) =>
    aoMudar(poderes.map((p, j) => (j === i ? { ...p, ...r } : p)))
  return (
    <Rotulado titulo={`Poderes (${poderes.length})`} dica={dica} erro={erro}>
      <ol className="hb-vagas">
        {poderes.map((p, i) => (
          <li key={i} className="hb-vaga">
            <span className="hb-vaga-topo">
              <span className="hb-poder">
                <Entrada
                  aria-label={`Nome do poder ${i + 1}`}
                  value={p.name}
                  maxLength={60}
                  placeholder="Ex.: Golpe do eco"
                  onChange={(e) => mudar(i, { name: e.target.value })}
                />
                <label>
                  Nível
                  <Entrada
                    inputMode="numeric"
                    aria-label={`Nível do poder ${i + 1}`}
                    value={p.level}
                    maxLength={2}
                    onChange={(e) => mudar(i, { level: e.target.value })}
                  />
                </label>
              </span>
              <button
                type="button"
                className="fx-mais"
                aria-label={`Tirar o poder ${i + 1}`}
                onClick={() => aoMudar(poderes.filter((_, j) => j !== i))}
              >
                <X aria-hidden="true" size={16} strokeWidth={2} />
              </button>
            </span>
            <AreaDeTexto
              aria-label={`O que o poder ${i + 1} faz`}
              value={p.text}
              maxLength={1200}
              placeholder="O que ele faz."
              onChange={(e) => mudar(i, { text: e.target.value })}
            />
          </li>
        ))}
      </ol>
      {poderes.length < MAXIMO_DE_PODERES && (
        <button
          type="button"
          className="bj-link inline-flex items-center gap-1 self-start"
          onClick={() =>
            aoMudar([...poderes, { name: '', level: poderes.at(-1)?.level ?? '1', text: '' }])
          }
        >
          <Plus aria-hidden="true" size={15} strokeWidth={2} /> Adicionar poder
        </button>
      )}
    </Rotulado>
  )
}

export function CamposDaClasse(p: PropsDosCampos<FormDaClasse>) {
  const { f, mudar, erros } = p
  const { registros: classes } = useRegistrosDoTipo('class')
  return (
    <>
      <Rotulado titulo="Dado de vida">
        <Escolha
          rotulo="Dado de vida"
          valor={f.hitDie}
          opcoes={DADOS_DE_VIDA.map((d) => ({ valor: d, rotulo: d }))}
          aoMudar={(d) => mudar({ hitDie: d as FormDaClasse['hitDie'] })}
        />
      </Rotulado>
      <Rotulado
        titulo="Atributos principais (até 2)"
        dica="Também é o que a multiclasse pede: 13 num deles."
        erro={erros.primary}
      >
        <Marcar
          rotulo="Atributos principais"
          opcoes={OPCOES_DE_ATRIBUTO}
          valores={f.primary}
          maximo={2}
          aoMudar={(primary) => mudar({ primary })}
        />
      </Rotulado>
      <Rotulado titulo="Salvaguardas (2)" erro={erros.saves}>
        <Marcar
          rotulo="Salvaguardas"
          opcoes={OPCOES_DE_ATRIBUTO}
          valores={f.saves}
          maximo={2}
          aoMudar={(saves) => mudar({ saves })}
        />
      </Rotulado>
      <CampoDeLinha
        p={p}
        campo="skillCount"
        rotulo="Quantas perícias o jogador escolhe"
        exemplo="Ex.: 2"
        maximo={1}
        teclado="numeric"
      />
      <Rotulado titulo="Entre quais perícias" dica="Nenhuma marcada: qualquer uma.">
        <Marcar
          rotulo="Entre quais perícias"
          opcoes={PERICIAS.map((x) => ({ valor: x, rotulo: NOME_DA_PERICIA[x] }))}
          valores={f.skills}
          aoMudar={(skills) => mudar({ skills })}
        />
      </Rotulado>
      <Rotulado titulo="Armaduras" dica="Nenhuma marcada: não usa.">
        <Marcar
          rotulo="Armaduras"
          opcoes={ARMADURAS_DA_CLASSE.map((x) => ({ valor: x, rotulo: NOME_DA_ARMADURA[x] }))}
          valores={f.armor}
          aoMudar={(armor) => mudar({ armor })}
        />
      </Rotulado>
      <Rotulado titulo="Armas">
        <Marcar
          rotulo="Armas"
          opcoes={ARMAS_DA_CLASSE.map((x) => ({ valor: x, rotulo: NOME_DA_ARMA[x] }))}
          valores={f.weapons}
          aoMudar={(weapons) => mudar({ weapons })}
        />
      </Rotulado>
      <CampoDeLinha
        p={p}
        campo="gold"
        rotulo="Moedas para começar (PO)"
        exemplo="Ex.: 100"
        maximo={5}
        teclado="numeric"
        mensagem="O jogador compra o equipamento com elas."
      />
      <Rotulado
        titulo="Magias"
        dica={
          f.casting === 'none'
            ? undefined
            : f.casting === 'full'
              ? 'Truques, magias preparadas e espaços como os do Clérigo.'
              : 'Magias preparadas e espaços como os do Paladino, sem truques.'
        }
      >
        <Escolha
          rotulo="Magias"
          valor={f.casting}
          opcoes={TIPOS_DE_CONJURACAO.map((x) => ({ valor: x, rotulo: NOME_DA_CONJURACAO[x] }))}
          aoMudar={(x) => mudar({ casting: x as FormDaClasse['casting'] })}
        />
      </Rotulado>
      {f.casting !== 'none' && (
        <Linha>
          <Rotulado titulo="Atributo das magias">
            <Escolha
              rotulo="Atributo das magias"
              formato="lista"
              valor={f.castingAbility}
              opcoes={OPCOES_DE_ATRIBUTO}
              aoMudar={(a) => mudar({ castingAbility: a as FormDaClasse['castingAbility'] })}
            />
          </Rotulado>
          <Rotulado titulo="Usa as magias de" erro={erros.spellList}>
            <Escolha
              rotulo="Usa as magias de"
              formato="lista"
              placeholder="Escolha…"
              valor={f.spellList}
              invalida={!!erros.spellList}
              opcoes={(classes ?? [])
                .filter((c) => c.data.spellcasting)
                .map((c) => ({ valor: c.slug, rotulo: c.name }))}
              aoMudar={(spellList) => mudar({ spellList })}
            />
          </Rotulado>
        </Linha>
      )}
      <Poderes
        poderes={f.features}
        erro={erros.features}
        dica="São só texto: não entram nas contas da ficha. O talento dos níveis 4, 8, 12 e 16 e a Dádiva Épica do 19 a ficha já dá sozinha."
        aoMudar={(features) => mudar({ features })}
      />
      <CampoLongo
        p={p}
        campo="description"
        rotulo="Sobre a classe"
        exemplo="O que ela faz e como joga."
        maximo={4000}
      />
    </>
  )
}

export function CamposDaSubclasse(p: PropsDosCampos<FormDaSubclasse>) {
  const { f, mudar, erros, criacoes } = p
  const { registros: classes } = useRegistrosDoTipo('class')
  const opcoes = [
    ...criacoes.flatMap((c) => {
      const valor = chaveDaClasse(c)
      return valor ? [{ valor, rotulo: c.name, grupo: 'Criadas por você' }] : []
    }),
    ...(classes ?? []).map((c) => ({ valor: c.slug, rotulo: c.name, grupo: 'Do livro' })),
  ]
  // A classe veio de outra pessoa ou foi apagada: a subclasse continua sendo dela.
  if (f.className && !opcoes.some((o) => o.valor === f.class))
    opcoes.unshift({ valor: f.class, rotulo: f.className, grupo: 'Já escolhida' })
  return (
    <>
      <Rotulado titulo="De que classe" erro={erros.class}>
        <Escolha
          rotulo="De que classe"
          formato="lista"
          placeholder="Escolha…"
          valor={f.class}
          invalida={!!erros.class}
          opcoes={opcoes}
          aoMudar={(valor) =>
            mudar({ class: valor, className: opcoes.find((o) => o.valor === valor)?.rotulo ?? '' })
          }
        />
      </Rotulado>
      <Poderes
        poderes={f.features}
        erro={erros.features}
        dica="A subclasse é escolhida no nível 3. Os poderes são só texto: não entram nas contas da ficha."
        aoMudar={(features) => mudar({ features })}
      />
      <CampoLongo
        p={p}
        campo="description"
        rotulo="Sobre a subclasse"
        exemplo="O caminho que ela segue."
        maximo={4000}
      />
    </>
  )
}
