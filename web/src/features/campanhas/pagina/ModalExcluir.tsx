import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario, Entrada } from '@/components/comum/Campos'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { chaveDasCampanhas, chaveDaCampanha, excluirCampanha } from '@/lib/api/campanhas'
import { ERRO_DE_CONEXAO } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import { avisar } from '@/lib/avisos'

const FRASE = 'desejo excluir a campanha'

interface ModalExcluirProps {
  campanhaId: string
  nome: string
  aberto: boolean
  onFechar: () => void
}

/** Excluir campanha em dois passos: o nome da campanha e depois a frase. */
export function ModalExcluir({ campanhaId, nome, aberto, onFechar }: ModalExcluirProps) {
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
  const nomeBate = nomeDigitado.trim() === nome.trim()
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
      await excluirCampanha(campanhaId, nomeDigitado.trim(), frase.trim())
      avisar(`A campanha ${nome} foi excluída.`)
      await navigate('/campanhas')
      queryClient.removeQueries({ queryKey: chaveDaCampanha(campanhaId) })
      void queryClient.invalidateQueries({ queryKey: chaveDasCampanhas })
    } catch (e) {
      setErro(
        isApiError(e) ? (e.problem.detail ?? e.problem.title ?? ERRO_DE_CONEXAO) : ERRO_DE_CONEXAO,
      )
      setExcluindo(false)
    }
  }

  return (
    <Modal
      aberto={aberto}
      onFechar={fechar}
      rotuloId="ex-titulo"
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
            <h2 id="ex-titulo" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
              Excluir campanha
            </h2>
            {passo === 1 ? (
              <div className="flex flex-col gap-1.5" key="nome">
                <label htmlFor="ex-1" className="text-muted-foreground">
                  Digite o nome da campanha: <b className="text-tinta">{nome}</b>
                </label>
                <Entrada
                  id="ex-1"
                  autoComplete="off"
                  value={nomeDigitado}
                  onChange={(e) => setNomeDigitado(e.target.value)}
                />
              </div>
            ) : (
              <div className="flex flex-col gap-1.5" key="frase">
                <label htmlFor="ex-2" className="text-muted-foreground">
                  Para confirmar, digite: <b className="text-tinta">{FRASE}</b>
                </label>
                <Entrada
                  id="ex-2"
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
                {passo === 1 ? 'CONTINUAR' : excluindo ? 'EXCLUINDO…' : 'EXCLUIR CAMPANHA'}
              </Button>
            </div>
          </form>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
