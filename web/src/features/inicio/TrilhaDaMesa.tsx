import { CloudRain, Flame, Swords } from 'lucide-react'

/** Alturas (%) das barras de uma faixa: sempre as mesmas, para o pré-render bater. */
const onda = (barras: number, passo: number) =>
  Array.from(
    { length: barras },
    (_, i) => 22 + Math.abs(Math.sin(i * passo) * 48 + Math.sin(i * passo * 2.7) * 30),
  )
const FAIXAS = [
  { nome: 'Batalha', papel: 'Tocando na mesa', Icone: Swords, passo: 0.43, barras: 46 },
  { nome: 'Chuva na floresta', papel: 'Por cima', Icone: CloudRain, passo: 0.91, barras: 38 },
  { nome: 'Fogueira', papel: 'Por cima', Icone: Flame, passo: 0.67, barras: 34 },
]
/** Música, na Início: a trilha e os sons por cima, com as ondas se mexendo. */
export function TrilhaDaMesa() {
  return (
    <div className="vis-in trilha" aria-hidden="true">
      {FAIXAS.map(({ nome, papel, Icone, passo, barras }, i) => (
        <div key={nome} className={`trilha-faixa trilha-faixa-${i}`}>
          <span className="trilha-icone">
            <Icone size={i ? 22 : 28} strokeWidth={1.7} />
          </span>
          <span className="trilha-nome">
            <b>{nome}</b>
            <small>{papel}</small>
          </span>
          <span className="trilha-onda">
            {onda(barras, passo).map((h, j) => (
              <i key={j} style={{ height: `${h}%`, animationDelay: `${-(j * 137) % 1300}ms` }} />
            ))}
          </span>
        </div>
      ))}
    </div>
  )
}
