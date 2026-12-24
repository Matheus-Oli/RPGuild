/** Fichas, na Início: os PDFs que o site gera, um de cada sistema, espalhados como na mesa. */
export function FichasDePapel() {
  return (
    <div
      className="vis-in fichas-de-papel"
      role="img"
      aria-label="Fichas de Call of Cthulhu, D&D 2024 e Fabula Ultima"
    >
      <img className="fichas-de-papel-fu" src="/img/inicio/telas/fu.webp" alt="" loading="lazy" />
      <img className="fichas-de-papel-coc" src="/img/inicio/telas/coc.webp" alt="" loading="lazy" />
      <img className="fichas-de-papel-dnd" src="/img/inicio/telas/dnd.webp" alt="" loading="lazy" />
    </div>
  )
}
