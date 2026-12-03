import { useEdicao } from './edicao'

interface SeletorDeProficienciaProps<T extends string> {
  valor: T
  /** Os níveis em ordem (ex.: sem treino, proficiente, especialista); clicar passa para o próximo. */
  niveis: readonly T[]
  rotulos: Record<T, string>
  /** O que está sendo marcado (ex.: "Furtividade"). */
  nome: string
  aoMudar: (valor: T) => void
}

/** O losango de proficiência: vazio, meio cheio e cheio, conforme o nível. */
export function SeletorDeProficiencia<T extends string>({
  valor,
  niveis,
  rotulos,
  nome,
  aoMudar,
}: SeletorDeProficienciaProps<T>) {
  const editavel = useEdicao()
  const indice = Math.max(0, niveis.indexOf(valor))
  return (
    <button
      type="button"
      className="fx-dot"
      data-nivel={indice}
      title={rotulos[valor]}
      aria-label={`${rotulos[valor]}: alternar proficiência em ${nome}`}
      disabled={!editavel}
      onClick={() => aoMudar(niveis[(indice + 1) % niveis.length])}
    />
  )
}
