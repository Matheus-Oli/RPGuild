import type { Remendo } from '../../remendo'
import type { PropsDoEditarPersonagem } from '../tipos'
import { pvMaximo } from './calculos'
import { SeletoresDoPersonagem } from './catalogo/SeletoresDoPersonagem'
import {
  DADOS_DE_VIDA,
  LADOS,
  PV_FIXO,
  type Classe,
  type DadoDeVida,
  type DadosDnd2024,
} from './dados'
import { SUGESTOES } from './textos'
import { Escolha } from '@/components/comum/Escolha'

const DICA_DO_NIVEL = (nivel: number, antes: number) => {
  const d = nivel - antes
  if (d === 0) return 'Nível atual. Use − ou + para corrigir.'
  if (d > 0) return `Vai subir ${d} ${d === 1 ? 'nível' : 'níveis'}.`
  return `Vai descer ${-d} ${d === -1 ? 'nível' : 'níveis'}.`
}

/**
 * Os PV por nível no novo nível: crescem com o valor fixo (o 1º nível é o máximo do dado) e
 * encolhem cortando do fim. Os PV já gravados ficam.
 */
function pvNoNivel(classe: Classe, nivel: number) {
  const pv = classe.hpByLevel.slice(0, nivel)
  while (pv.length < nivel) pv.push(pv.length === 0 ? LADOS[classe.hitDie] : PV_FIXO[classe.hitDie])
  return pv
}

/**
 * Espécie, antecedente e a classe inicial (nome, nível e dado de vida) do "Editar personagem" e
 * do "Nova ficha" (o nome fica com a página). No "Editar personagem", os seletores do catálogo;
 * com a `ref`, o texto livre correspondente some (o nome vem do catálogo). Multiclasse na tela
 * vem depois.
 */
export function CamposDoPersonagem({
  campanhaId,
  dados,
  aoMudar,
  original,
  criando = false,
}: PropsDoEditarPersonagem<DadosDnd2024>) {
  const id = dados.identity
  const [classe, ...outras] = id.classes
  const nivelAntes = original.identity.classes[0]?.level ?? 1

  // A lista vai inteira no remendo. Na ficha nova, o PV atual acompanha o máximo.
  const mudarClasse = (mudanca: Partial<Classe>) => {
    const classes = [{ ...classe, ...mudanca }, ...outras]
    const remendo: Remendo<DadosDnd2024> = { identity: { classes } }
    if (criando) {
      const max = pvMaximo({ ...dados, identity: { ...id, classes } })
      remendo.hp = { current: max }
    }
    aoMudar(remendo)
  }

  const campo = (chave: 'speciesText' | 'backgroundText', rotulo: string, lista: string[]) => (
    <label className="ed-campo">
      <span className="lb">{rotulo}</span>
      <input
        list={`dnd-${chave}`}
        value={id[chave]}
        autoComplete="off"
        onChange={(e) => aoMudar({ identity: { [chave]: e.target.value } })}
      />
      <datalist id={`dnd-${chave}`}>
        {lista.map((x) => (
          <option key={x} value={x} />
        ))}
      </datalist>
    </label>
  )

  const livres = !id.speciesRef || !classe.ref || !id.backgroundRef

  return (
    <>
      {!criando && (
        <SeletoresDoPersonagem campanhaId={campanhaId} dados={dados} aoMudar={aoMudar} />
      )}
      {livres && (
        <div className="ed-grade">
          {!id.speciesRef && campo('speciesText', 'Espécie', SUGESTOES.especies)}
          {!classe.ref && (
            <label className="ed-campo">
              <span className="lb">Classe</span>
              <input
                list="dnd-classe"
                value={classe.name}
                autoComplete="off"
                onChange={(e) => mudarClasse({ name: e.target.value })}
              />
              <datalist id="dnd-classe">
                {SUGESTOES.classes.map((x) => (
                  <option key={x} value={x} />
                ))}
              </datalist>
            </label>
          )}
          {!id.backgroundRef && campo('backgroundText', 'Antecedente', SUGESTOES.antecedentes)}
        </div>
      )}
      {/* Com a classe do catálogo, o nível só muda pelo "Subir de nível" e pelo "Desfazer". */}
      {classe.ref && !criando ? (
        <div className="ed-nivel">
          <div>
            <span className="lb">Nível</span>
            <small>Muda pelo "Subir de nível" no cabeçalho da ficha.</small>
          </div>
          <span className="ed-nv num">
            {id.classes.map((c) => `${c.name || 'Classe'} ${c.level}`).join(' / ')}
          </span>
        </div>
      ) : (
        <div className="ed-nivel">
          <div>
            <span className="lb">Nível</span>
            <small>
              {criando
                ? 'O nível com que o personagem começa.'
                : DICA_DO_NIVEL(classe.level, nivelAntes)}
            </small>
          </div>
          <div className="hp-step">
            <button
              type="button"
              aria-label="Descer um nível"
              disabled={classe.level <= 1}
              onClick={() =>
                mudarClasse({
                  level: classe.level - 1,
                  hpByLevel: pvNoNivel(classe, classe.level - 1),
                })
              }
            >
              −
            </button>
            <span className="ed-nv num" aria-live="polite">
              {classe.level}
            </span>
            <button
              type="button"
              aria-label="Subir um nível"
              disabled={classe.level >= 20}
              onClick={() =>
                mudarClasse({
                  level: classe.level + 1,
                  hpByLevel: pvNoNivel(classe, classe.level + 1),
                })
              }
            >
              +
            </button>
          </div>
        </div>
      )}
      {!criando && (
        <div className="ed-nivel">
          <div>
            <span className="lb">XP</span>
            <small>Pontos de experiência (o "Subir de nível" mostra quanto o próximo pede).</small>
          </div>
          <input
            className="ed hp-die num"
            inputMode="numeric"
            aria-label="Pontos de experiência"
            value={id.xp ?? 0}
            onChange={(e) => {
              const v = Number.parseInt(e.target.value.replace(/\D/g, ''), 10)
              aoMudar({ identity: { xp: Number.isFinite(v) ? Math.min(v, 9999999) : 0 } })
            }}
          />
        </div>
      )}
      <div className="ed-nivel">
        <div>
          <span className="lb">Dado de vida</span>
          <small>
            {classe.ref
              ? 'Vem da classe do catálogo.'
              : 'Os PV de cada nível usam o valor fixo do dado.'}
          </small>
        </div>
        <Escolha
          rotulo="Dado de vida"
          compacta
          className="hp-die"
          desligada={!!classe.ref}
          valor={classe.hitDie}
          opcoes={DADOS_DE_VIDA.map((d) => ({ valor: d, rotulo: d }))}
          aoMudar={(v) => {
            // Ainda não há PV por nível na tela: trocar o dado refaz todos com o fixo do novo dado.
            const hitDie = v as DadoDeVida
            mudarClasse({
              hitDie,
              hpByLevel: pvNoNivel({ ...classe, hitDie, hpByLevel: [] }, classe.level),
            })
          }}
        />
      </div>
    </>
  )
}
