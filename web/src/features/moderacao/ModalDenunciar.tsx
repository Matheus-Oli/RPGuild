import { useId, useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AreaDeTexto, AvisoDoFormulario, Campo } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { Rotulado } from '@/features/homebrew/campos'
import { mensagemDoErro } from '@/lib/api/formulario'
import { denunciarItem, TEXTO_MAXIMO_DA_DENUNCIA, type Motivo } from '@/lib/api/moderacao'
import { useRecarregarOficina, type ItemDaOficina } from '@/lib/api/oficina'
import { avisar } from '@/lib/avisos'
import { MOTIVOS } from './textos'

/** Denunciar a criação de outra pessoa. Monte só quando abrir. */
export function ModalDenunciar({ item, onFechar }: { item: ItemDaOficina; onFechar: () => void }) {
  const id = useId()
  const recarregar = useRecarregarOficina()
  const [motivo, setMotivo] = useState<Motivo | ''>('')
  const [texto, setTexto] = useState('')
  const [semMotivo, setSemMotivo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const fechar = () => {
    if (!enviando) onFechar()
  }

  const enviar = async () => {
    if (!motivo) {
      setSemMotivo(true)
      return
    }
    setErro(null)
    setEnviando(true)
    try {
      await denunciarItem(item.code, motivo, texto)
      avisar('Denúncia enviada. Obrigado por avisar.')
      onFechar()
      await recarregar()
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal aberto onFechar={fechar} rotuloId={`${id}-t`} className="max-w-[520px]">
      <AreaDeRolagem>
        <div className="flex flex-col gap-4 p-7 max-lg:p-5">
          <h2
            id={`${id}-t`}
            className="m-0 font-cinzel text-[21px] leading-7 font-bold [overflow-wrap:anywhere]"
          >
            Denunciar {item.name}
          </h2>
          <p className="m-0 text-[15px] leading-5 text-muted-foreground">
            Só a administração do site vê a sua denúncia. O autor não fica sabendo quem denunciou.
          </p>
          <Rotulado titulo="Motivo" erro={semMotivo ? 'Escolha o motivo.' : undefined}>
            <Escolha
              rotulo="Motivo"
              valor={motivo}
              opcoes={MOTIVOS}
              invalida={semMotivo}
              aoMudar={(m) => {
                setMotivo(m as Motivo)
                setSemMotivo(false)
              }}
            />
          </Rotulado>
          <Campo id={`${id}-x`} rotulo="Quer explicar? (opcional)">
            <AreaDeTexto
              id={`${id}-x`}
              value={texto}
              maxLength={TEXTO_MAXIMO_DA_DENUNCIA}
              placeholder="Ex.: o texto é igual ao de um livro publicado."
              onChange={(e) => setTexto(e.target.value)}
            />
          </Campo>
          {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
          <div className="mt-1 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" onClick={fechar} disabled={enviando}>
              CANCELAR
            </Button>
            <Button
              type="button"
              variant="perigo"
              onClick={() => void enviar()}
              disabled={enviando}
            >
              {enviando ? 'ENVIANDO…' : 'DENUNCIAR'}
            </Button>
          </div>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
