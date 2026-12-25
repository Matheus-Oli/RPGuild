import { useId, useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { useFichas } from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'

/** O "Dar para…": o mestre põe a criação direto na ficha de um jogador. Monte só quando abrir. */
export function ModalDar({
  campanhaId,
  nome,
  aoDar,
  onFechar,
}: {
  campanhaId: string
  nome: string
  aoDar: (ficha: { id: string; name: string }) => Promise<void>
  onFechar: () => void
}) {
  const id = useId()
  const consulta = useFichas(campanhaId)
  const fichas = (consulta.data ?? []).filter((f) => !f.isNpc)
  const [escolhida, setEscolhida] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const ficha = fichas.find((f) => f.id === escolhida)

  const fechar = () => {
    if (!enviando) onFechar()
  }

  const dar = async () => {
    if (!ficha) return
    setErro(null)
    setEnviando(true)
    try {
      await aoDar(ficha)
      onFechar()
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal aberto onFechar={fechar} rotuloId={`${id}-t`} className="max-w-[480px]">
      <AreaDeRolagem>
        <div className="flex flex-col gap-4 p-7 max-lg:p-5">
          <h2
            id={`${id}-t`}
            className="m-0 font-cinzel text-[21px] leading-7 font-bold [overflow-wrap:anywhere]"
          >
            Dar {nome} para…
          </h2>
          {consulta.isPending ? (
            <p className="m-0 text-muted-foreground">Carregando…</p>
          ) : fichas.length ? (
            <Escolha
              rotulo="Ficha do jogador"
              valor={escolhida}
              opcoes={fichas.map((f) => ({
                valor: f.id,
                rotulo: f.name,
                detalhe: f.owner.name,
              }))}
              aoMudar={setEscolhida}
            />
          ) : (
            <p className="m-0 text-muted-foreground">
              {consulta.isError
                ? 'Não foi possível carregar as fichas.'
                : 'Nenhum jogador tem ficha ainda.'}
            </p>
          )}
          <p className="m-0 text-[15px] leading-5 text-muted-foreground">
            Entra na hora na ficha escolhida, mesmo que a criação esteja escondida.
          </p>
          {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
          <div className="mt-1 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" variant="perigo" onClick={fechar} disabled={enviando}>
              CANCELAR
            </Button>
            <Button type="button" onClick={() => void dar()} disabled={enviando || !ficha}>
              {enviando ? 'DANDO…' : 'DAR'}
            </Button>
          </div>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
