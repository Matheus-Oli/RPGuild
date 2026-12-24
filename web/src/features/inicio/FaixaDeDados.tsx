/** Rolagens, na Início: algumas das cores de dado, embaixo da bandeja. */
const CORES = ['dourado', 'vinho', 'safira', 'esmeralda', 'ametista', 'obsidiana']
export function FaixaDeDados() {
  return (
    <div className="faixa-de-dados">
      {CORES.map((c) => (
        <img key={c} src={`/img/dados/d20-${c}.webp`} alt="" loading="lazy" />
      ))}
    </div>
  )
}
