import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario, Entrada } from '@/components/comum/Campos'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { chaveDaFicha, chaveDasFichas, excluirFicha, type Ficha } from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { avisar } from '@/lib/avisos'
import { linkDasFichas } from './regras'

const FRASE = 'desejo excluir a ficha'

interface ModalExcluirFichaProps {
  ficha: Ficha
  aberto: boolean
  onFechar: () => void
  /** Avisa a página antes de sair (o `CharacterDeleted` da própria exclusão não mostra aviso). */
  aoExcluir: () => void
}

/** Excluir ficha em dois passos, como a campanha: o nome da ficha e depois a frase. */
export function ModalExcluirFicha({ ficha, aberto, onFechar, aoExcluir }: ModalExcluirFichaProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [passo, setPasso] = useState<1 | 2>(1)
  const [nomeDigitado, setNomeDigitado] = useState('')
  const [frase, setFrase] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [excluindo, setExcluindo] = useState(false)

  const fechar = () => {
    if (excluindo) return
    onFechar()
    setPasso(1)
    setNomeDigitado('')
    setFrase('')
    setErro(null)
  }

  // Exatos, ignorando só os espaços das pontas (a mesma regra da API).
  const nomeBate = nomeDigitado.trim() === ficha.name.trim()
  const fraseBate = frase.trim() === FRASE

  const avancar = async () => {
    if (passo === 1) {
      if (nomeBate) setPasso(2)
      return
    }
    if (!fraseBate) return
    setErro(null)
    setExcluindo(true)
    try {
      aoExcluir()
      await excluirFicha(ficha.id, nomeDigitado.trim(), frase.trim())
      avisar('Ficha excluída.')
      await navigate(linkDasFichas(ficha.campaignId))
      queryClient.removeQueries({ queryKey: chaveDaFicha(ficha.id) })
      void queryClient.invalidateQueries({ queryKey: chaveDasFichas(ficha.campaignId) })
    } catch (e) {
      setErro(mensagemDoErro(e))
      setExcluindo(false)
    }
  }

  return (
    <Modal
      aberto={aberto}
      onFechar={fechar}
      rotuloId="exf-titulo"
      className="max-w-[520px] border-vinho"
    >
      <AreaDeRolagem>
        <div className="relative flex flex-col gap-3.5 p-7 max-lg:p-5">
          <form
            className="flex flex-col gap-3.5"
            onSubmit={(e) => {
              e.preventDefault()
              void avancar()
            }}
          >
            <span className="text-[13px] font-semibold tracking-[0.16em] text-vinho tabular-nums">
              PASSO {passo} DE 2
            </span>
            <h2 id="exf-titulo" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
              Excluir ficha
            </h2>
            <p className="m-0 text-muted-foreground">
              A ficha some para sempre, com as anotações e o retrato. Não dá para desfazer.
            </p>
            {passo === 1 ? (
              <div className="flex flex-col gap-1.5" key="nome">
                <label htmlFor="exf-1" className="text-muted-foreground">
                  Digite o nome da ficha: <b className="text-tinta">{ficha.name}</b>
                </label>
                <Entrada
                  id="exf-1"
                  autoComplete="off"
                  value={nomeDigitado}
                  onChange={(e) => setNomeDigitado(e.target.value)}
                />
              </div>
            ) : (
              <div className="flex flex-col gap-1.5" key="frase">
                <label htmlFor="exf-2" className="text-muted-foreground">
                  Para confirmar, digite: <b className="text-tinta">{FRASE}</b>
                </label>
                <Entrada
                  id="exf-2"
                  autoComplete="off"
                  autoFocus
                  value={frase}
                  onChange={(e) => setFrase(e.target.value)}
                />
              </div>
            )}
            {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
            <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
              <Button type="button" onClick={fechar} disabled={excluindo}>
                CANCELAR
              </Button>
              <Button
                type="submit"
                variant="perigo"
                disabled={excluindo || (passo === 1 ? !nomeBate : !fraseBate)}
              >
                {passo === 1 ? 'CONTINUAR' : excluindo ? 'EXCLUINDO…' : 'EXCLUIR'}
              </Button>
            </div>
          </form>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
