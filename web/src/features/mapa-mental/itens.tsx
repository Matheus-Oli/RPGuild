import { Handle, NodeResizer, Position, type NodeProps } from '@xyflow/react'
import { memo, type ReactNode } from 'react'
import type { NoDoMapaMental } from '@/lib/api/mapasMentais'
import { RAIZ } from '@/lib/api/mapasMentais'
import { cn } from '@/lib/utils'
import { DesenhoDoBalao } from './BalaoDeComentario'
import { useQuadro, type Selo } from './contexto'
import { estiloDaCor } from './cores'
import { formaDe, type Forma } from './formas'
import { curva, lerTraco, LETRAS, TRACOS, type Lado } from './geometria'
import type { ItemNaTela } from './montar'
import { TextoDoItem } from './TextoDoItem'

type Propriedades = NodeProps<ItemNaTela>

const PONTAS: { lado: Lado; posicao: Position; nome: string }[] = [
  { lado: 'cima', posicao: Position.Top, nome: 'em cima' },
  { lado: 'direita', posicao: Position.Right, nome: 'à direita' },
  { lado: 'baixo', posicao: Position.Bottom, nome: 'embaixo' },
  { lado: 'esquerda', posicao: Position.Left, nome: 'à esquerda' },
]

/** As pontas de ligar (arrastar liga, clicar cria um card ao lado) e os cantos de mudar o tamanho. */
function Alcas({ id, selected, no }: { id: string; selected: boolean; no: NoDoMapaMental }) {
  const { editor, podeEditar } = useQuadro()
  return (
    <>
      <NodeResizer
        isVisible={selected && podeEditar}
        minWidth={no.type === 'drawing' ? 8 : 48}
        minHeight={no.type === 'drawing' ? 8 : 32}
        maxWidth={20_000}
        maxHeight={20_000}
        handleClassName="mm-canto"
        lineClassName="mm-borda"
        onResizeEnd={editor.terminarTamanho}
      />
      {PONTAS.map(({ lado, posicao, nome }) => (
        <Handle
          key={lado}
          id={lado}
          type="source"
          position={posicao}
          className="mm-ponta"
          title={`Arraste para ligar, ou clique para criar um card ${nome}`}
          onClick={(e) => {
            e.stopPropagation()
            if (podeEditar) editor.criarAoLado(id, lado)
          }}
        />
      ))}
    </>
  )
}

function Selos({ no, comentarios }: { no: NoDoMapaMental; comentarios: number }) {
  const { aoAbrirSelo } = useQuadro()
  const selos: { selo: Selo; nome: string; numero?: number }[] = [
    ...(no.note ? [{ selo: 'nota' as const, nome: 'Ver a nota' }] : []),
    ...(no.link ? [{ selo: 'link' as const, nome: 'Abrir o link' }] : []),
    ...(comentarios
      ? [{ selo: 'comentarios' as const, nome: 'Ver os comentários', numero: comentarios }]
      : []),
  ]
  if (!selos.length) return null
  return (
    <span className="mm-selos">
      {selos.map(({ selo, nome, numero }) => (
        <button
          key={selo}
          type="button"
          className={cn('mm-selo', selo)}
          title={nome}
          aria-label={numero ? `${nome} (${numero})` : nome}
          onClick={() => aoAbrirSelo?.(no.id, selo)}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          {numero}
        </button>
      ))}
    </span>
  )
}

/** O maior tamanho da imagem dentro de um item sem largura escolhida (px). */
const IMAGEM_NO_ITEM = { largura: 180, altura: 140 }

function Miolo({
  no,
  comentarios,
  children,
}: {
  no: NoDoMapaMental
  comentarios: number
  children: ReactNode
}) {
  const imagem = no.image
  const escala =
    imagem &&
    Math.min(1, IMAGEM_NO_ITEM.largura / imagem.width, IMAGEM_NO_ITEM.altura / imagem.height)
  return (
    <>
      {imagem && (
        <img
          src={imagem.url}
          // Com o card alargado pela pessoa, a imagem acompanha.
          width={no.width ? imagem.width : Math.max(1, Math.round(imagem.width * escala!))}
          height={no.width ? imagem.height : Math.max(1, Math.round(imagem.height * escala!))}
          alt=""
          draggable={false}
          className="mm-figura"
        />
      )}
      {children}
      <Selos no={no} comentarios={comentarios} />
    </>
  )
}

const Card = memo(function Card({ id, selected, data }: Propriedades) {
  const { no, escrevendo, comentarios } = data
  return (
    <>
      <div
        className={cn('mm-card', id === RAIZ && 'raiz', !no.width && 'solto')}
        style={{ ...estiloDaCor(no.color), minHeight: no.height ?? undefined }}
      >
        <Miolo no={no} comentarios={comentarios}>
          <TextoDoItem id={id} texto={no.text} escrevendo={escrevendo} />
        </Miolo>
      </div>
      <Alcas id={id} selected={selected} no={no} />
    </>
  )
})

const TextoSolto = memo(function TextoSolto({ id, selected, data }: Propriedades) {
  const { no, escrevendo, comentarios } = data
  return (
    <>
      <div
        className={cn('mm-solto', !no.width && 'solto')}
        style={{ ...estiloDaCor(no.color), fontSize: LETRAS[no.size ?? 0] }}
      >
        <Miolo no={no} comentarios={comentarios}>
          <TextoDoItem id={id} texto={no.text} escrevendo={escrevendo} />
        </Miolo>
      </div>
      <Alcas id={id} selected={selected} no={no} />
    </>
  )
})

export function DesenhoDaForma({ forma }: { forma: Forma }) {
  return (
    <svg
      className="mm-contorno"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {forma.pontos ? (
        <polygon points={forma.pontos} vectorEffect="non-scaling-stroke" />
      ) : (
        <ellipse cx="50" cy="50" rx="50" ry="50" vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  )
}

const FormaNoQuadro = memo(function FormaNoQuadro({ id, selected, data }: Propriedades) {
  const { no, escrevendo, comentarios } = data
  const forma = formaDe(no.shape)
  return (
    <>
      <div
        className={cn('mm-forma', forma.chave)}
        style={{ ...estiloDaCor(no.color), minHeight: no.height ?? undefined }}
      >
        <DesenhoDaForma forma={forma} />
        <div className="mm-na-forma" style={{ width: `${forma.largura}%` }}>
          <Miolo no={no} comentarios={comentarios}>
            <TextoDoItem
              id={id}
              texto={no.text}
              escrevendo={escrevendo}
              vezes={forma.vezes}
              dica=""
            />
          </Miolo>
        </div>
      </div>
      <Alcas id={id} selected={selected} no={no} />
    </>
  )
})

const Desenho = memo(function Desenho({ id, selected, data }: Propriedades) {
  const { no, comentarios } = data
  const [largura, altura] = [no.width ?? 1, no.height ?? 1]
  const pontos = lerTraco(no.points ?? '')
  // A caixa puxada pelo canto estica o traço: os pontos guardados continuam os mesmos.
  const original = {
    x: Math.max(1, Math.ceil(Math.max(...pontos.map((p) => p.x)))),
    y: Math.max(1, Math.ceil(Math.max(...pontos.map((p) => p.y)))),
  }
  const d = curva(
    pontos.map((p) => ({ x: (p.x * largura) / original.x, y: (p.y * altura) / original.y })),
  )
  const grossura = TRACOS[no.size ?? 0]
  return (
    <>
      <svg className="mm-traco" style={estiloDaCor(no.color)} width={largura} height={altura}>
        <path className="pegar" d={d} strokeWidth={Math.max(20, grossura)} />
        <path d={d} strokeWidth={grossura} />
      </svg>
      <Selos no={no} comentarios={comentarios} />
      <Alcas id={id} selected={selected} no={no} />
    </>
  )
})

const Moldura = memo(function Moldura({ id, selected, data }: Propriedades) {
  const { no, escrevendo, comentarios } = data
  return (
    <>
      <div className="mm-moldura" style={estiloDaCor(no.color)}>
        <div className="mm-moldura-nome">
          <TextoDoItem
            id={id}
            texto={no.text || (escrevendo ? '' : 'Moldura')}
            escrevendo={escrevendo}
            dica="Nome da moldura"
          />
          <Selos no={no} comentarios={comentarios} />
        </div>
        {/* Só a borda pega o toque: por dentro dá para arrastar o quadro e criar itens. */}
        {(['cima', 'direita', 'baixo', 'esquerda'] as const).map((l) => (
          <span key={l} className={`mm-moldura-borda ${l}`} />
        ))}
      </div>
      <Alcas id={id} selected={selected} no={no} />
    </>
  )
})

/** Um comentário solto no quadro: tocar abre a conversa. */
const Balao = memo(function Balao({ id, data }: Propriedades) {
  const autor = useQuadro().autores?.get(id)
  return <DesenhoDoBalao nome={autor?.nome} userId={autor?.userId} quantos={data.comentarios} />
})

export const TIPOS_DE_ITEM = {
  card: Card,
  text: TextoSolto,
  shape: FormaNoQuadro,
  drawing: Desenho,
  frame: Moldura,
  comment: Balao,
}
