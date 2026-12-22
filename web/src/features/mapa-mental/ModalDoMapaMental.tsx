import { useId, useState, type FormEvent } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'
import { NOME_MAXIMO } from '@/lib/api/mapasMentais'

/** Criar ou renomear um mapa mental. Monte só quando abrir. */
export function ModalDoMapaMental({
  nomeAtual,
  aoSalvar,
  onFechar,
}: {
  /** Sem ele, é um mapa novo. */
  nomeAtual?: string
  /** Se falhar, o erro aparece no modal. */
  aoSalvar: (nome: string) => Promise<void>
  onFechar: () => void
}) {
  const id = useId()
  const novo = nomeAtual === undefined
  const [nome, setNome] = useState(nomeAtual ?? '')
  const [erroDoNome, setErroDoNome] = useState<string | undefined>()
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const fechar = () => {
    if (!enviando) onFechar()
  }

  const salvar = async (e: FormEvent) => {
    e.preventDefault()
    if (!nome.trim()) {
      setErroDoNome('Dê um nome ao mapa mental.')
      return
    }
    setErro(null)
    setEnviando(true)
    try {
      await aoSalvar(nome.trim())
      onFechar()
    } catch (falha) {
      setErro(mensagemDoErro(falha))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal aberto onFechar={fechar} rotuloId={`${id}-t`} className="max-w-[480px]">
      <AreaDeRolagem>
        <form
          className="flex flex-col gap-4 p-7 max-lg:p-5"
          onSubmit={(e) => void salvar(e)}
          noValidate
        >
          <h2 id={`${id}-t`} className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            {novo ? 'Novo mapa mental' : 'Renomear mapa mental'}
          </h2>
          <Campo id={`${id}-nome`} rotulo="Nome" erro={erroDoNome}>
            <Entrada
              id={`${id}-nome`}
              value={nome}
              maxLength={NOME_MAXIMO}
              invalido={!!erroDoNome}
              placeholder="Ex.: Facções da cidade"
              onChange={(e) => {
                setNome(e.target.value)
                setErroDoNome(undefined)
              }}
              data-autofoco
            />
          </Campo>
          {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
          <div className="mt-1 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" variant="perigo" onClick={fechar} disabled={enviando}>
              CANCELAR
            </Button>
            <Button type="submit" disabled={enviando}>
              {enviando ? 'SALVANDO…' : novo ? 'CRIAR MAPA' : 'SALVAR'}
            </Button>
          </div>
        </form>
      </AreaDeRolagem>
    </Modal>
  )
}
