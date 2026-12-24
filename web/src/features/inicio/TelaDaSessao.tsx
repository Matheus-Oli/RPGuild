import { Iphone } from '@/components/magicui/iphone'
import { useTema } from '@/lib/tema'

/** A espessura do aparelho: uma fatia por cor, metal claro no meio e escuro nas quinas. */
const METAL = [
  '#3a3835',
  '#6b6660',
  '#98918a',
  '#aaa39b',
  '#b5aea6',
  '#b9b2aa',
  '#bcb5ad',
  '#bcb5ad',
  '#b9b2aa',
  '#b5aea6',
  '#aaa39b',
  '#98918a',
  '#6b6660',
  '#4a4743',
  '#2a2826',
]

function Celular({ src, className }: { src: string; className: string }) {
  return (
    <div className={`aparelho ${className}`}>
      {METAL.map((cor, i) => (
        <i
          key={i}
          className="aparelho-fatia"
          style={{ background: cor, transform: `translateZ(${-i * 1.7}px)` }}
        >
          {/* Botão lateral, nas fatias do meio. */}
          {i > 4 && i < 10 && <b />}
        </i>
      ))}
      <Iphone src={src} className="aparelho-frente" />
      <i className="aparelho-vidro" />
    </div>
  )
}

/** Modo sessão, na Início: o mapa da campanha com dois celulares por cima, em 3D de CSS. */
export function TelaDaSessao() {
  const tema = useTema((t) => t.tema) === 'escuro' ? '-escuro' : ''
  return (
    <div
      className="vis-in mesa-na-tela"
      role="img"
      aria-label="Mapa da campanha, com o grupo e a bandeja em dois celulares"
    >
      <div className="mesa-na-tela-palco">
        <img
          className="mesa-na-tela-mapa"
          src="/img/inicio/telas/mapa-mundo.webp"
          alt=""
          loading="lazy"
        />
        <i className="mesa-na-tela-sombra mesa-na-tela-sombra-g" />
        <i className="mesa-na-tela-sombra mesa-na-tela-sombra-b" />
        <Celular className="mesa-na-tela-grupo" src={`/img/inicio/telas/cel-grupo${tema}.webp`} />
        <Celular
          className="mesa-na-tela-bandeja"
          src={`/img/inicio/telas/cel-bandeja${tema}.webp`}
        />
      </div>
    </div>
  )
}
