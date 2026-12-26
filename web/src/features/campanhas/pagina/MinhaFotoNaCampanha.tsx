import { useQueryClient } from '@tanstack/react-query'
import { Camera, Upload } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import {
  chaveDaCampanha,
  chaveDasCampanhas,
  trocarFotoNaCampanha,
  type DetalheDaCampanha,
  type Membro,
} from '@/lib/api/campanhas'
import { chaveDasConversas } from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { useUsuario } from '@/lib/api/me'
import { chaveDaAgenda } from '@/lib/api/sessoes'
import { enviarImagem } from '@/lib/api/uploads'
import { avisar } from '@/lib/avisos'
import { useSeletorDeImagem } from '../useSeletorDeImagem'

const FOTO = { proporcao: 1, largura: 512, redondo: true }

/** A minha foto no meu cartão do Grupo: clicar abre a janela para trocar a foto só nesta campanha. */
export function MinhaFotoNaCampanha({
  campanha,
  membro,
  children,
}: {
  campanha: DetalheDaCampanha
  membro: Membro
  /** O avatar do cartão. */
  children: ReactNode
}) {
  const queryClient = useQueryClient()
  const { usuario } = useUsuario()
  const tituloId = useId()
  const [aberto, setAberto] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  // Sem foto própria, a API manda a do perfil.
  const propria = !!usuario && membro.avatarUrl !== usuario.avatarUrl

  const salvar = async (imagem: Blob | null) => {
    setErro(null)
    setSalvando(true)
    try {
      const path = imagem && (await enviarImagem(imagem, 'avatar'))
      await trocarFotoNaCampanha(campanha.id, path)
      // A foto aparece em tudo da campanha, na grade, na agenda e em Mensagens.
      await Promise.all(
        [chaveDaCampanha(campanha.id), chaveDasCampanhas, chaveDaAgenda, chaveDasConversas].map(
          (queryKey) => queryClient.invalidateQueries({ queryKey }),
        ),
      )
      setAberto(false)
      avisar(imagem ? 'Foto trocada nesta campanha.' : 'Aqui vale de novo a foto do seu perfil.')
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setSalvando(false)
    }
  }

  const seletor = useSeletorDeImagem(FOTO, (escolha) => {
    if (escolha.tipo !== 'nova') return
    URL.revokeObjectURL(escolha.url)
    void salvar(escolha.imagem)
  })
  const aviso = erro ?? seletor.erro

  return (
    <>
      <button
        type="button"
        className="jg-foto"
        aria-label="Trocar a sua foto nesta campanha"
        title="Trocar a sua foto nesta campanha"
        aria-haspopup="dialog"
        onClick={() => setAberto(true)}
      >
        {children}
        <span className="jg-camera">
          <Camera aria-hidden="true" size={12} strokeWidth={2.2} />
        </span>
      </button>
      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        rotuloId={tituloId}
        className="max-w-[420px]"
      >
        <div className="flex flex-col items-center gap-4 p-6 text-center">
          <FecharModal onClick={() => setAberto(false)} />
          <h2
            id={tituloId}
            tabIndex={-1}
            data-autofoco
            className="m-0 px-8 font-cinzel text-[21px] leading-7 font-bold"
          >
            Sua foto nesta campanha
          </h2>
          <Avatar
            nome={membro.name}
            url={membro.avatarUrl}
            className="size-36 text-[42px] font-bold"
          />
          <p className="m-0 max-w-full leading-6 break-words text-muted-foreground">
            {propria
              ? `Só aparece em ${campanha.name}. Se remover, volta a foto do seu perfil.`
              : `Agora é a do seu perfil. A que você enviar aqui só aparece em ${campanha.name}.`}
          </p>
          {aviso && <AvisoDoFormulario tipo="erro">{aviso}</AvisoDoFormulario>}
          <div className="flex flex-wrap justify-center gap-2.5">
            <Button type="button" size="linha" disabled={salvando} onClick={seletor.abrir}>
              <Upload aria-hidden="true" size={15} strokeWidth={2} />
              {salvando ? 'SALVANDO…' : 'ENVIAR FOTO'}
            </Button>
            {propria && (
              <Button
                type="button"
                size="linha"
                variant="perigo"
                disabled={salvando}
                onClick={() => void salvar(null)}
              >
                REMOVER
              </Button>
            )}
          </div>
        </div>
      </Modal>
      {seletor.elemento}
    </>
  )
}
