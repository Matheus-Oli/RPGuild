import { Check, Copy } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { bandejaDoValor, useCorDaBandeja } from '@/components/comum/bandejaDeDados'
import { Dados3D, type Dados3DHandle } from '@/components/comum/Dados3D'
import { FotoDoDado } from '@/components/comum/FotoDoDado'
import { Button } from '@/components/ui/button'
import { useSomDosDados } from '@/features/rolagens/estado'
import type { PerfilDeUsuario } from '@/lib/api/usuarios'
import { avisar } from '@/lib/avisos'
import {
  coresDaEscolha,
  escolhaDoTexto,
  FONTES,
  MATERIAIS,
  nomeDoDado,
  textoDaEscolha,
  TEXTURAS,
  useCorDosDados,
} from '@/lib/corDosDados'

/** Um dado de cada tipo, do d4 ao d20. */
const CONJUNTO = [4, 6, 8, 10, 12, 20]
/** Força do arremesso: menor que a da Início, para os seis se espalharem sem rolar demais. */
const FORCA = 1.4

/** Tamanho dos dados numa bandeja mais estreita que isto: eles encolhem para caber. */
const CELULAR = '(max-width: 767.98px)'
const ESCALA = 0.8
const ESCALA_NO_CELULAR = 0.55

function assinarCelular(avisarMudanca: () => void) {
  const media = window.matchMedia(CELULAR)
  media.addEventListener('change', avisarMudanca)
  return () => media.removeEventListener('change', avisarMudanca)
}

const ehCelular = () => window.matchMedia(CELULAR).matches

/** Os seis dados com valores sorteados aqui: é só para ver, não é uma rolagem da mesa. */
const sortear = () => {
  const tipos = CONJUNTO.map((lados) => `1d${lados}`).join('+')
  return `${tipos}@${CONJUNTO.map((lados) => 1 + Math.floor(Math.random() * lados)).join(',')}`
}

/** O dado e a bandeja de outra pessoa: o conjunto na bandeja dela e os botões para copiar. */
export function DadoEBandeja({ perfil }: { perfil: PerfilDeUsuario }) {
  const dado = escolhaDoTexto(perfil.diceColor)
  const bandeja = bandejaDoValor(perfil.trayColor)
  const { formato } = bandeja
  const meu = useCorDosDados()
  const minhaBandeja = useCorDaBandeja()
  const som = useSomDosDados((s) => s.ligado)
  const celular = useSyncExternalStore(assinarCelular, ehCelular, () => false)

  const dadosRef = useRef<Dados3DHandle>(null)
  const rolando = useRef(false)
  /** A primeira rolagem é sozinha, ao abrir: sem som. */
  const [tocou, setTocou] = useState(false)

  const texto = textoDaEscolha(dado)
  const rolar = async () => {
    if (rolando.current) return
    rolando.current = true
    try {
      await dadosRef.current?.rolar(sortear(), { cores: coresDaEscolha(escolhaDoTexto(texto)) })
    } catch {
      // sem WebGL: fica a bandeja vazia, com a miniatura e os detalhes ao lado
    } finally {
      rolando.current = false
    }
  }
  const rolarRef = useRef(rolar)
  useEffect(() => {
    rolarRef.current = rolar
  })
  useEffect(() => {
    void rolarRef.current()
  }, [texto, bandeja])

  const mesmoDado = textoDaEscolha(meu.escolha) === texto
  const mesmaBandeja = minhaBandeja.escolhida.valor === bandeja.valor

  return (
    <section
      aria-labelledby="pu-dado"
      className="flex flex-auto flex-col gap-4 rounded-[18px] border bg-papiro p-5 lg:p-6"
    >
      <h2 id="pu-dado" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
        Dado e bandeja
      </h2>
      <div className="grid flex-auto items-center gap-6 md:grid-cols-[minmax(0,1fr)_280px]">
        <button
          type="button"
          aria-label={`Rolar os dados de ${perfil.name}`}
          title="Clique para rolar"
          onClick={() => {
            setTocou(true)
            void rolar()
          }}
          className="relative mx-auto block w-full max-w-[440px] cursor-pointer rounded-[18px] border-0 bg-transparent p-0"
        >
          <img
            src={bandeja.src}
            alt=""
            width={formato.largura}
            height={formato.altura}
            draggable={false}
            className="block h-auto w-full"
          />
          <Dados3D
            ref={dadosRef}
            className="bandeja-dados"
            limite={formato.contorno}
            folga={formato.folga}
            reducao={formato.reducao}
            forca={FORCA}
            escala={celular ? ESCALA_NO_CELULAR : ESCALA}
            sons={tocou && som}
          />
        </button>
        <div className="flex min-w-0 flex-col gap-4 self-stretch md:justify-center">
          <Peca
            imagem={<FotoDoDado escolha={escolhaDoTexto(texto)} className="size-16 flex-none" />}
            rotulo="Dado"
            titulo={nomeDoDado(dado)}
            jaUso={mesmoDado}
            botao="USAR ESTE DADO"
            onUsar={() => {
              meu.escolher(dado)
              avisar(`Agora você usa o dado de ${perfil.name}.`)
            }}
          >
            {dado.tipo === 'livre' && (
              <dl className="m-0 border-t pt-2">
                <Detalhe rotulo="Cor do dado" cor={dado.cor} />
                {dado.material !== 'neon' && (
                  <Detalhe rotulo="Cor dos números" cor={dado.numeros} />
                )}
                <Detalhe
                  rotulo="Textura"
                  valor={TEXTURAS.find((t) => t.id === dado.textura)?.nome}
                />
                <Detalhe
                  rotulo="Material"
                  valor={MATERIAIS.find((m) => m.id === dado.material)?.nome}
                />
                {dado.fonte !== 'original' && (
                  <Detalhe
                    rotulo="Fonte dos números"
                    valor={FONTES.find((f) => f.id === dado.fonte)?.nome}
                  />
                )}
              </dl>
            )}
          </Peca>
          <Peca
            imagem={<img src={bandeja.mini} alt="" className="size-16 flex-none object-contain" />}
            rotulo="Bandeja"
            titulo={`${formato.nome} ${bandeja.nome.toLowerCase()}`}
            jaUso={mesmaBandeja}
            botao="USAR ESTA BANDEJA"
            onUsar={() => {
              minhaBandeja.escolher(bandeja.valor)
              avisar(`Agora você usa a bandeja de ${perfil.name}.`)
            }}
          />
        </div>
      </div>
    </section>
  )
}

function Peca({
  imagem,
  rotulo,
  titulo,
  jaUso,
  botao,
  onUsar,
  children,
}: {
  imagem: ReactNode
  rotulo: string
  titulo: string
  jaUso: boolean
  botao: string
  onUsar: () => void
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 rounded-[14px] border bg-[rgb(var(--papiro-escuro-rgb)/0.3)] p-4">
      <div className="flex items-center gap-3">
        {imagem}
        <div className="flex min-w-0 flex-col">
          <span className="text-[15px] leading-5 text-muted-foreground">{rotulo}</span>
          <b className="text-[19px] leading-6">{titulo}</b>
        </div>
      </div>
      {children}
      <Button type="button" className="w-full px-3" disabled={jaUso} onClick={onUsar}>
        {jaUso ? (
          <>
            <Check aria-hidden="true" size={15} strokeWidth={2.2} /> VOCÊ JÁ USA
          </>
        ) : (
          <>
            <Copy aria-hidden="true" size={15} /> {botao}
          </>
        )}
      </Button>
    </div>
  )
}

function Detalhe({ rotulo, valor, cor }: { rotulo: string; valor?: string; cor?: string }) {
  return (
    <div className="flex min-h-7 items-center justify-between gap-3 text-[15px]">
      <dt className="text-muted-foreground">{rotulo}</dt>
      <dd className="m-0 font-semibold">
        {cor ? (
          <span
            role="img"
            aria-label={cor}
            title={cor}
            className="block size-5 rounded-full border border-[rgb(var(--tinta-rgb)/0.35)]"
            style={{ background: cor }}
          />
        ) : (
          valor
        )}
      </dd>
    </div>
  )
}
