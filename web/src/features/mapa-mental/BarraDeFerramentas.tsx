import { ImagePlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { TIPOS_DE_IMAGEM } from '@/lib/recortarImagem'
import { Botao } from './Botao'
import { FERRAMENTAS } from './ferramentas'
import { EscolherCor, EscolherForma, EscolherTamanho } from './Escolhas'
import type { Ferramenta, Pincel } from './useCriarNoQuadro'

/** As ferramentas do quadro: do lado no PC, embaixo no celular. */
export function BarraDeFerramentas({
  ferramenta,
  aoEscolher,
  pincel,
  aoMudarPincel,
  enviandoFoto,
  aoEscolherFoto,
}: {
  ferramenta: Ferramenta
  aoEscolher: (f: Ferramenta) => void
  pincel: Pincel
  aoMudarPincel: (p: Pincel) => void
  enviandoFoto: boolean
  aoEscolherFoto: (arquivo: File) => void
}) {
  const arquivo = useRef<HTMLInputElement>(null)
  const [fechado, setFechado] = useState(false)
  const temOpcoes = ferramenta === 'forma' || ferramenta === 'desenho'
  return (
    <div className="mm-caixa-de-ferramentas">
      <div className="mm-painel" role="toolbar" aria-label="Ferramentas">
        {FERRAMENTAS.map(({ id, icone, nome, tecla }) => (
          <Botao
            key={id}
            icone={icone}
            rotulo={`${nome} (${tecla})`}
            aria-pressed={ferramenta === id}
            onClick={() => {
              setFechado(ferramenta === id && !fechado)
              aoEscolher(id)
            }}
          />
        ))}
        <Botao
          icone={ImagePlus}
          rotulo={enviandoFoto ? 'Enviando a foto…' : 'Foto'}
          disabled={enviandoFoto}
          onClick={() => arquivo.current?.click()}
        />
        <input
          ref={arquivo}
          type="file"
          accept={TIPOS_DE_IMAGEM.join(',')}
          className="hidden"
          tabIndex={-1}
          onChange={(e) => {
            const escolhida = e.target.files?.[0]
            e.target.value = ''
            if (escolhida) aoEscolherFoto(escolhida)
          }}
        />
      </div>
      {temOpcoes && !fechado && (
        <div className="mm-painel mm-opcoes">
          {ferramenta === 'forma' ? (
            <EscolherForma
              valor={pincel.forma}
              aoMudar={(forma) => aoMudarPincel({ ...pincel, forma })}
            />
          ) : (
            <>
              <EscolherCor
                valor={pincel.cor}
                aoMudar={(cor) => aoMudarPincel({ ...pincel, cor })}
              />
              <EscolherTamanho
                de="Traço"
                valor={pincel.grossura}
                aoMudar={(grossura) => aoMudarPincel({ ...pincel, grossura })}
              />
            </>
          )}
        </div>
      )}
    </div>
  )
}
