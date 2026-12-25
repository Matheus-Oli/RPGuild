import { AreaDeTexto, Entrada } from '@/components/comum/Campos'
import type { ItemMarcial } from '@/features/fichas/sistemas/fu/classes'
import { CampoDeLinha, CampoLongo, Linha, Marcar, Rotulado, SimOuNao } from '../campos'
import type { PropsDosCampos } from '../tipos'
import type { FormDaClasse } from './formularios'

const MARCIAIS: { valor: ItemMarcial; rotulo: string }[] = [
  { valor: 'melee', rotulo: 'Armas corpo a corpo' },
  { valor: 'ranged', rotulo: 'Armas à distância' },
  { valor: 'armor', rotulo: 'Armaduras' },
  { valor: 'shields', rotulo: 'Escudos' },
]

const BENEFICIOS = [
  ['hp', 'PV a mais', 'Ex.: 5'],
  ['mp', 'PM a mais', 'Ex.: 5'],
  ['ip', 'PI a mais', 'Ex.: 2'],
] as const

export function CamposDaClasse(p: PropsDosCampos<FormDaClasse>) {
  const { f, mudar, erros } = p
  const mudarPoder = (i: number, r: Partial<FormDaClasse['skills'][number]>) =>
    mudar({ skills: f.skills.map((s, j) => (j === i ? { ...s, ...r } : s)) })
  return (
    <>
      <CampoLongo
        p={p}
        campo="summary"
        rotulo="Descrição"
        exemplo="Uma frase sobre a classe."
        maximo={200}
      />
      <Rotulado
        titulo="Benefícios iniciais"
        dica="Valem ao pegar o primeiro nível, e a ficha já soma sozinha."
      >
        <Linha>
          {BENEFICIOS.map(([campo, rotulo, exemplo]) => (
            <CampoDeLinha
              key={campo}
              p={p}
              campo={campo}
              rotulo={rotulo}
              exemplo={exemplo}
              maximo={2}
              teclado="numeric"
            />
          ))}
        </Linha>
      </Rotulado>
      <Rotulado titulo="Libera itens marciais">
        <Marcar
          rotulo="Libera itens marciais"
          opcoes={MARCIAIS}
          valores={f.martial}
          aoMudar={(martial) => mudar({ martial })}
        />
      </Rotulado>
      <Linha>
        <SimOuNao
          titulo="Faz rituais"
          valor={f.rituals}
          aoMudar={(rituals) => mudar({ rituals })}
        />
        <SimOuNao
          titulo="Faz projetos"
          valor={f.projects}
          aoMudar={(projects) => mudar({ projects })}
        />
      </Linha>
      <Rotulado
        titulo="Os cinco poderes"
        dica="O NP máximo é quantas vezes dá para pegar o poder (1: uma vez só). O efeito é só texto."
        erro={erros.skills}
      >
        <ol className="hb-vagas">
          {f.skills.map((s, i) => (
            <li key={i} className="hb-vaga">
              <span className="hb-poder">
                <Entrada
                  aria-label={`Nome do poder ${i + 1}`}
                  value={s.name}
                  maxLength={60}
                  placeholder={`Nome do poder ${i + 1}`}
                  invalido={!!erros[`skill${i}`]}
                  onChange={(e) => mudarPoder(i, { name: e.target.value })}
                />
                <label>
                  <span>NP máx.</span>
                  <Entrada
                    inputMode="numeric"
                    aria-label={`NP máximo do poder ${i + 1}`}
                    value={s.max}
                    maxLength={2}
                    onChange={(e) => mudarPoder(i, { max: e.target.value })}
                  />
                </label>
              </span>
              <AreaDeTexto
                aria-label={`O que o poder ${i + 1} faz`}
                value={s.text}
                maxLength={1000}
                placeholder="O que ele faz."
                onChange={(e) => mudarPoder(i, { text: e.target.value })}
              />
              {erros[`skill${i}`] && (
                <span role="alert" className="text-[15px] leading-5 text-vinho">
                  {erros[`skill${i}`]}
                </span>
              )}
            </li>
          ))}
        </ol>
      </Rotulado>
    </>
  )
}
