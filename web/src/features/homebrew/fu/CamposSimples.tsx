import { Escolha } from '@/components/comum/Escolha'
import { ATRIBUTOS, type Atributo } from '@/features/fichas/sistemas/fu/dados'
import {
  CATEGORIAS_DE_ARMA,
  NOME_DA_CATEGORIA,
  TIPOS_DE_DANO,
} from '@/features/fichas/sistemas/fu/equipamento'
import { NOME_DO_ATRIBUTO, NOME_DO_DANO } from '@/features/fichas/sistemas/fu/textos'
import type { TipoDeDano } from '@/lib/api/rolagens'
import { CampoDeLinha, CampoLongo, Linha, Rotulado, SimOuNao } from '../campos'
import type { PropsDosCampos } from '../tipos'
import type { FormDaArma, FormDaHeroica, FormDaProtecao, FormDoFeitico } from './formularios'

const comMaiuscula = (t: string) => t[0].toUpperCase() + t.slice(1)

const OPCOES_DE_DANO = TIPOS_DE_DANO.map((t) => ({
  valor: t as string,
  rotulo: comMaiuscula(NOME_DO_DANO[t]),
}))

const OPCOES_DE_ATRIBUTO = ATRIBUTOS.map((a) => ({ valor: a, rotulo: NOME_DO_ATRIBUTO[a].sigla }))

/** O custo e a descrição, no fim de todo equipamento. */
function CustoENotas<F extends { cost: string; notes: string }>({ p }: { p: PropsDosCampos<F> }) {
  const q = p as unknown as PropsDosCampos<{ cost: string; notes: string }>
  return (
    <>
      <CampoDeLinha
        p={q}
        campo="cost"
        rotulo="Custo (zênites)"
        exemplo="Ex.: 500"
        maximo={8}
        teclado="numeric"
      />
      <CampoLongo
        p={q}
        campo="notes"
        rotulo="Característica"
        exemplo="O efeito especial do item, se tiver."
        maximo={1000}
        mensagem="Só texto: a ficha usa os números de cima."
      />
    </>
  )
}

export function CamposDaArma(p: PropsDosCampos<FormDaArma>) {
  const { f, mudar } = p
  return (
    <>
      <Rotulado titulo="Categoria">
        <Escolha
          rotulo="Categoria"
          valor={f.category}
          opcoes={CATEGORIAS_DE_ARMA.map((c) => ({ valor: c, rotulo: NOME_DA_CATEGORIA[c] }))}
          aoMudar={(category) => mudar({ category: category as FormDaArma['category'] })}
        />
      </Rotulado>
      <Rotulado titulo="Teste de Precisão" dica="Os dois atributos que rolam o ataque.">
        {([0, 1] as const).map((i) => (
          <Escolha
            key={i}
            rotulo={`Atributo ${i + 1} da Precisão`}
            valor={f.accuracy[i]}
            opcoes={OPCOES_DE_ATRIBUTO}
            aoMudar={(a) => {
              const accuracy: [Atributo, Atributo] = [...f.accuracy]
              accuracy[i] = a as Atributo
              mudar({ accuracy })
            }}
          />
        ))}
      </Rotulado>
      <Linha>
        <CampoDeLinha
          p={p}
          campo="accuracyBonus"
          rotulo="Bônus na Precisão"
          exemplo="Ex.: +1"
          maximo={3}
        />
        <CampoDeLinha
          p={p}
          campo="damage"
          rotulo="Dano (RA + n)"
          exemplo="Ex.: 6"
          maximo={3}
          teclado="numeric"
          mensagem="Só o número somado ao Resultado Alto."
        />
        <Rotulado titulo="Tipo de dano">
          <Escolha
            rotulo="Tipo de dano"
            valor={f.damageType}
            opcoes={OPCOES_DE_DANO}
            aoMudar={(t) => mudar({ damageType: t as TipoDeDano })}
          />
        </Rotulado>
      </Linha>
      <Linha>
        <Rotulado titulo="Mãos">
          <Escolha
            rotulo="Mãos"
            valor={f.twoHanded ? '2' : '1'}
            opcoes={[
              { valor: '1', rotulo: 'Uma' },
              { valor: '2', rotulo: 'Duas' },
            ]}
            aoMudar={(v) => mudar({ twoHanded: v === '2' })}
          />
        </Rotulado>
        <Rotulado titulo="Alcance">
          <Escolha
            rotulo="Alcance"
            valor={f.ranged ? 'distancia' : 'corpo'}
            opcoes={[
              { valor: 'corpo', rotulo: 'Corpo a corpo' },
              { valor: 'distancia', rotulo: 'À distância' },
            ]}
            aoMudar={(v) => mudar({ ranged: v === 'distancia' })}
          />
        </Rotulado>
        <SimOuNao titulo="Marcial" valor={f.martial} aoMudar={(martial) => mudar({ martial })} />
      </Linha>
      <CustoENotas p={p} />
    </>
  )
}

export function CamposDaProtecao(p: PropsDosCampos<FormDaProtecao>) {
  const { f, mudar } = p
  const armadura = f.tipo === 'armor'
  return (
    <>
      {armadura && (
        <Rotulado titulo="Defesa">
          <Escolha
            rotulo="Defesa"
            valor={f.fixa ? 'fixa' : 'destreza'}
            opcoes={[
              { valor: 'destreza', rotulo: 'Dado de Destreza + bônus' },
              { valor: 'fixa', rotulo: 'Número fixo' },
            ]}
            aoMudar={(v) => mudar({ fixa: v === 'fixa', defense: '' })}
          />
        </Rotulado>
      )}
      <Linha>
        <CampoDeLinha
          p={p}
          campo="defense"
          rotulo={f.fixa ? 'Defesa fixa' : 'Bônus na Defesa'}
          exemplo={f.fixa ? 'Ex.: 11' : 'Ex.: +2'}
          maximo={3}
        />
        <CampoDeLinha
          p={p}
          campo="magicDefense"
          rotulo="Bônus na Defesa Mágica"
          exemplo="Ex.: +1"
          maximo={3}
        />
        <CampoDeLinha p={p} campo="initiative" rotulo="Iniciativa" exemplo="Ex.: -2" maximo={3} />
      </Linha>
      {f.tipo !== 'accessory' && (
        <SimOuNao
          titulo="Marcial"
          dica="Só equipa quem tem uma classe que libera."
          valor={f.martial}
          aoMudar={(martial) => mudar({ martial })}
        />
      )}
      <CustoENotas p={p} />
    </>
  )
}

export function CamposDoFeitico(p: PropsDosCampos<FormDoFeitico>) {
  const { f, mudar } = p
  return (
    <>
      <Linha>
        <CampoDeLinha
          p={p}
          campo="mp"
          rotulo="Custo (PM)"
          exemplo="Ex.: 10"
          maximo={3}
          teclado="numeric"
        />
        <CampoDeLinha p={p} campo="target" rotulo="Alvo" exemplo="Ex.: Uma criatura" maximo={60} />
        <Rotulado titulo="Duração">
          <Escolha
            rotulo="Duração"
            valor={f.duration === 'Cena' ? 'Cena' : 'Instantânea'}
            opcoes={[
              { valor: 'Instantânea', rotulo: 'Instantânea' },
              { valor: 'Cena', rotulo: 'Cena' },
            ]}
            aoMudar={(duration) => mudar({ duration })}
          />
        </Rotulado>
      </Linha>
      <SimOuNao
        titulo="Ofensivo"
        dica="Rola o teste de Magia contra a Defesa Mágica do alvo."
        valor={f.offensive}
        aoMudar={(offensive) => mudar({ offensive })}
      />
      {f.offensive && (
        <Linha>
          <Rotulado titulo="Tipo de dano">
            <Escolha
              rotulo="Tipo de dano"
              vazia="Sem dano"
              valor={f.damageType}
              opcoes={OPCOES_DE_DANO}
              aoMudar={(t) => mudar({ damageType: t as TipoDeDano | '' })}
            />
          </Rotulado>
          {f.damageType && (
            <CampoDeLinha
              p={p}
              campo="damage"
              rotulo="Dano (RA + n)"
              exemplo="Ex.: 15"
              maximo={3}
              teclado="numeric"
            />
          )}
        </Linha>
      )}
      <CampoLongo
        p={p}
        campo="notes"
        rotulo="O que faz"
        exemplo="O efeito do feitiço."
        maximo={1000}
      />
    </>
  )
}

export function CamposDaHeroica(p: PropsDosCampos<FormDaHeroica>) {
  return (
    <CampoLongo
      p={p}
      campo="notes"
      rotulo="O que faz"
      exemplo="O efeito do poder heroico, e quem pode pegar."
      maximo={300}
      mensagem="Só texto: a ficha não faz a conta sozinha."
    />
  )
}
