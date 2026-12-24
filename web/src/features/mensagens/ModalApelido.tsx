import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'
import { APELIDO_MAXIMO, chaveDaTaberna, darApelido, useApelidos } from '@/lib/api/taberna'
import { avisar } from '@/lib/avisos'

interface ModalApelidoProps {
  amigo: { userId: string; nick: string }
  aberto: boolean
  aoFechar: () => void
}

/** Dar, trocar ou tirar o apelido de um amigo. Só quem deu vê. */
export function ModalApelido({ amigo, aberto, aoFechar }: ModalApelidoProps) {
  const idDoTitulo = `titulo-apelido-${amigo.userId}`
  return (
    <Modal aberto={aberto} onFechar={aoFechar} rotuloId={idDoTitulo}>
      {aberto && <Formulario amigo={amigo} idDoTitulo={idDoTitulo} aoFechar={aoFechar} />}
    </Modal>
  )
}

function Formulario({
  amigo,
  idDoTitulo,
  aoFechar,
}: Pick<ModalApelidoProps, 'amigo' | 'aoFechar'> & { idDoTitulo: string }) {
  const queryClient = useQueryClient()
  const atual = useApelidos()[amigo.userId] ?? ''
  const [apelido, setApelido] = useState(atual)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const id = `apelido-${amigo.userId}`

  const salvar = async (novo: string) => {
    setSalvando(true)
    setErro(null)
    try {
      await darApelido(amigo.userId, novo)
      await queryClient.invalidateQueries({ queryKey: chaveDaTaberna })
      avisar(novo ? 'Apelido salvo.' : 'Apelido tirado.')
      aoFechar()
    } catch (falha) {
      setErro(mensagemDoErro(falha))
      setSalvando(false)
    }
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    void salvar(apelido.trim())
  }

  return (
    <form className="ms-apelido" onSubmit={enviar}>
      <h2 id={idDoTitulo}>Apelido de @{amigo.nick}</h2>
      <FecharModal onClick={aoFechar} />
      <Campo id={id} rotulo="Apelido" mensagem="Só você vê, no chat, na Taberna e nos avisos.">
        <Entrada
          id={id}
          value={apelido}
          maxLength={APELIDO_MAXIMO}
          autoComplete="off"
          onChange={(e) => setApelido(e.target.value)}
        />
      </Campo>
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
      <div>
        {atual && (
          <Button
            type="button"
            variant="perigo"
            disabled={salvando}
            onClick={() => void salvar('')}
          >
            TIRAR APELIDO
          </Button>
        )}
        <Button type="submit" disabled={salvando || !apelido.trim() || apelido.trim() === atual}>
          SALVAR
        </Button>
      </div>
    </form>
  )
}
