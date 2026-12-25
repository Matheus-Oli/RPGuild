import { Escolha } from '@/components/comum/Escolha'
import {
  NOME_DA_CATEGORIA_DE_TALENTO,
  NOME_DA_ESCOLA,
} from '@/features/fichas/sistemas/dnd2024/catalogo/filtros'
import type { Atributo } from '@/features/fichas/sistemas/dnd2024/dados'
import {
  ATRIBUTOS_DA_ARMA,
  CATEGORIAS_DE_TALENTO,
  COMPONENTES,
  ESCOLAS,
} from '@/features/fichas/sistemas/dnd2024/homebrew'
import { NOME_DO_ATRIBUTO } from '@/features/fichas/sistemas/dnd2024/textos'
import { CampoDeLinha, CampoLongo, Linha, Marcar, Rotulado, SimOuNao } from '../campos'
import type { PropsDosCampos } from '../tipos'
import { OPCOES_DE_ATRIBUTO, OPCOES_DE_DANO } from './opcoes'
import type { FormDaArma, FormDaMagia, FormDoItem, FormDoTalento } from './formularios'

export function CamposDaArma(p: PropsDosCampos<FormDaArma>) {
  const { f, mudar } = p
  return (
    <>
      <Rotulado titulo="Tipo">
        <Escolha
          rotulo="Tipo"
          valor={f.kind}
          opcoes={[
            { valor: 'melee', rotulo: 'Corpo a corpo' },
            { valor: 'ranged', rotulo: 'À distância' },
          ]}
          aoMudar={(v) => {
            const kind = v as FormDaArma['kind']
            // O atributo de costume, enquanto ainda for o do outro tipo.
            const padrao = { melee: 'str', ranged: 'dex' } as const
            mudar({ kind, ...(f.ability === padrao[f.kind] ? { ability: padrao[kind] } : {}) })
          }}
        />
      </Rotulado>
      <Rotulado titulo="Atributo" dica="Com Acuidade, vale o maior entre Força e Destreza.">
        <Escolha
          rotulo="Atributo"
          valor={f.ability}
          opcoes={ATRIBUTOS_DA_ARMA.map((a) => ({
            valor: a,
            rotulo: a === 'finesse' ? 'Acuidade' : NOME_DO_ATRIBUTO[a].nome,
          }))}
          aoMudar={(ability) => mudar({ ability: ability as FormDaArma['ability'] })}
        />
      </Rotulado>
      <Linha>
        <CampoDeLinha
          p={p}
          campo="dice"
          rotulo="Dano"
          exemplo="Ex.: 1d8"
          maximo={40}
          mensagem="Só os dados: o atributo e a proficiência entram sozinhos na ficha."
        />
        <Rotulado titulo="Tipo de dano">
          <Escolha
            rotulo="Tipo de dano"
            vazia="Nenhum"
            valor={f.damageType}
            opcoes={OPCOES_DE_DANO}
            aoMudar={(damageType) => mudar({ damageType })}
          />
        </Rotulado>
      </Linha>
      <Linha>
        <CampoDeLinha
          p={p}
          campo="bonus"
          rotulo="Bônus mágico"
          exemplo="Ex.: +1"
          maximo={3}
          mensagem="No acerto e no dano."
        />
        <CampoDeLinha p={p} campo="range" rotulo="Alcance" exemplo="Ex.: 1,5 m" maximo={30} />
        <CampoDeLinha
          p={p}
          campo="weight"
          rotulo="Peso (kg)"
          exemplo="Ex.: 1,5"
          maximo={8}
          teclado="decimal"
        />
      </Linha>
      <CampoDeLinha
        p={p}
        campo="notes"
        rotulo="Propriedades e notas"
        exemplo="Ex.: versátil (1d10), brilha perto de mortos-vivos"
        maximo={300}
      />
    </>
  )
}

export function CamposDoItem(p: PropsDosCampos<FormDoItem>) {
  return (
    <>
      {'ref' in p.f.refs && (
        <p className="m-0 text-[15px] leading-5 text-muted-foreground">
          Veio do catálogo: na ficha, o nome e o peso são os do livro.
        </p>
      )}
      <Linha>
        <CampoDeLinha
          p={p}
          campo="qty"
          rotulo="Quantidade"
          exemplo="Ex.: 1"
          maximo={5}
          teclado="numeric"
        />
        <CampoDeLinha
          p={p}
          campo="weight"
          rotulo="Peso (kg)"
          exemplo="Ex.: 0,5"
          maximo={8}
          teclado="decimal"
          mensagem="De uma unidade."
        />
      </Linha>
      <CampoLongo
        p={p}
        campo="notes"
        rotulo="Descrição"
        exemplo="O que é e para que serve."
        maximo={1000}
      />
    </>
  )
}

const NIVEIS = Array.from({ length: 10 }, (_, n) => ({
  valor: String(n),
  rotulo: n === 0 ? 'Truque' : `${n}`,
}))

export function CamposDaMagia(p: PropsDosCampos<FormDaMagia>) {
  const { f, mudar } = p
  return (
    <>
      <Rotulado titulo="Nível">
        <Escolha
          rotulo="Nível"
          formato="botoes"
          valor={f.level}
          opcoes={NIVEIS}
          aoMudar={(level) => mudar({ level })}
        />
      </Rotulado>
      <Rotulado titulo="Escola">
        <Escolha
          rotulo="Escola"
          valor={f.school}
          opcoes={ESCOLAS.map((e) => ({ valor: e, rotulo: NOME_DA_ESCOLA[e] }))}
          aoMudar={(school) => mudar({ school: school as FormDaMagia['school'] })}
        />
      </Rotulado>
      <Linha>
        <CampoDeLinha
          p={p}
          campo="castingTime"
          rotulo="Tempo de conjuração"
          exemplo="Ex.: Ação"
          maximo={60}
        />
        <CampoDeLinha p={p} campo="range" rotulo="Alcance" exemplo="Ex.: 18 m" maximo={60} />
        <CampoDeLinha p={p} campo="duration" rotulo="Duração" exemplo="Ex.: 1 minuto" maximo={60} />
      </Linha>
      <Linha>
        <Rotulado titulo="Componentes">
          <Marcar
            rotulo="Componentes"
            opcoes={COMPONENTES.map((c) => ({ valor: c, rotulo: c }))}
            valores={f.components}
            aoMudar={(components) => mudar({ components })}
          />
        </Rotulado>
        <SimOuNao
          titulo="Concentração"
          valor={f.concentration}
          aoMudar={(concentration) => mudar({ concentration })}
        />
        <SimOuNao titulo="Ritual" valor={f.ritual} aoMudar={(ritual) => mudar({ ritual })} />
      </Linha>
      <Rotulado titulo="Como acerta o alvo">
        <Escolha
          rotulo="Como acerta o alvo"
          valor={f.acerto}
          opcoes={[
            { valor: 'nada', rotulo: 'Sem teste' },
            { valor: 'ataque', rotulo: 'Jogada de ataque' },
            { valor: 'salvaguarda', rotulo: 'Salvaguarda do alvo' },
          ]}
          aoMudar={(v) => mudar({ acerto: v as FormDaMagia['acerto'] })}
        />
        {f.acerto === 'salvaguarda' && (
          <Escolha
            rotulo="Atributo da salvaguarda"
            valor={f.save}
            opcoes={OPCOES_DE_ATRIBUTO}
            aoMudar={(v) => mudar({ save: v as Atributo })}
          />
        )}
      </Rotulado>
      <Linha>
        <CampoDeLinha
          p={p}
          campo="damage"
          rotulo="Dano ou cura"
          exemplo="Ex.: 3d6"
          maximo={40}
          mensagem="Vazio: não rola nada."
        />
        <Rotulado titulo="Tipo de dano">
          <Escolha
            rotulo="Tipo de dano"
            vazia="Nenhum (cura)"
            valor={f.damageType}
            opcoes={OPCOES_DE_DANO}
            aoMudar={(damageType) => mudar({ damageType })}
          />
        </Rotulado>
      </Linha>
      <CampoLongo
        p={p}
        campo="description"
        rotulo="Descrição"
        exemplo="O que a magia faz, e o que muda com espaços maiores."
        maximo={4000}
      />
    </>
  )
}

export function CamposDoTalento(p: PropsDosCampos<FormDoTalento>) {
  const { f, mudar } = p
  return (
    <>
      <Rotulado
        titulo="Categoria"
        dica="Diz onde ele aparece: o de Origem vem do antecedente, o Geral a partir do nível 4."
      >
        <Escolha
          rotulo="Categoria"
          valor={f.category}
          opcoes={CATEGORIAS_DE_TALENTO.map((c) => ({
            valor: c,
            rotulo: NOME_DA_CATEGORIA_DE_TALENTO[c],
          }))}
          aoMudar={(v) => {
            const category = v as FormDoTalento['category']
            mudar({
              category,
              level: { origin: '', general: '4', fightingStyle: '', epicBoon: '19' }[category],
            })
          }}
        />
      </Rotulado>
      <Linha>
        <CampoDeLinha
          p={p}
          campo="level"
          rotulo="Nível mínimo"
          exemplo="Ex.: 4"
          maximo={2}
          teclado="numeric"
          mensagem="Vazio: qualquer nível."
        />
        <CampoDeLinha
          p={p}
          campo="prerequisite"
          rotulo="Outro pré-requisito"
          exemplo="Ex.: saber conjurar"
          maximo={120}
        />
      </Linha>
      <Rotulado
        titulo="Aumenta um atributo em 1"
        dica="O jogador escolhe um dos marcados. Nenhum marcado: não aumenta."
      >
        <Marcar
          rotulo="Aumenta um atributo em 1"
          opcoes={OPCOES_DE_ATRIBUTO}
          valores={f.increase}
          aoMudar={(increase) => mudar({ increase })}
        />
      </Rotulado>
      <SimOuNao
        titulo="Pode pegar mais de uma vez"
        valor={f.repeatable}
        aoMudar={(repeatable) => mudar({ repeatable })}
      />
      <CampoLongo
        p={p}
        campo="description"
        rotulo="O que faz"
        exemplo="Os benefícios do talento."
        maximo={4000}
        mensagem="Fora o atributo, os benefícios são só texto: a ficha não faz a conta deles."
      />
    </>
  )
}
