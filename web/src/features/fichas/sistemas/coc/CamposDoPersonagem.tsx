import type { PropsDoEditarPersonagem } from '../tipos'
import type { DadosCoc } from './dados'

type CampoDeTexto = 'occupation' | 'gender' | 'residence' | 'birthplace'

const CAMPOS: [CampoDeTexto, string, string][] = [
  ['occupation', 'Ocupação', 'Ex.: Antiquário, Jornalista, Médico'],
  ['gender', 'Gênero', ''],
  ['residence', 'Residência', 'Ex.: Arkham, Massachusetts'],
  ['birthplace', 'Local de nascimento', ''],
]

/** Ocupação, idade, gênero, residência e local de nascimento (o nome fica com a página). */
export function CamposDoPersonagem({ dados, aoMudar }: PropsDoEditarPersonagem<DadosCoc>) {
  const id = dados.identity
  return (
    <div className="ed-grade">
      {CAMPOS.map(([chave, rotulo, exemplo]) => (
        <label key={chave} className="ed-campo">
          <span className="lb">{rotulo}</span>
          <input
            value={id[chave]}
            placeholder={exemplo}
            maxLength={80}
            onChange={(e) => aoMudar({ identity: { [chave]: e.target.value } })}
          />
        </label>
      ))}
      <label className="ed-campo">
        <span className="lb">Idade</span>
        <input
          inputMode="numeric"
          value={id.age ?? ''}
          placeholder="Ex.: 34"
          onChange={(e) => {
            const texto = e.target.value.replace(/\D/g, '').slice(0, 3)
            aoMudar({ identity: { age: texto ? Math.max(1, Number(texto)) : null } })
          }}
        />
      </label>
    </div>
  )
}
