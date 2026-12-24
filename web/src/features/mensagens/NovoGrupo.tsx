import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Camera, UsersRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import {
  criarGrupo,
  guardarConversa,
  linkDaConversa,
  MEMBROS_MAXIMO,
  NOME_DO_GRUPO_MAXIMO,
} from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { enviarImagem } from '@/lib/api/uploads'
import { usePreviaDaImagem, useSeletorDeImagem } from '@/features/campanhas/useSeletorDeImagem'
import type { ImagemNoForm } from '@/features/campanhas/imagens'
import { FOTO_DO_GRUPO } from './FotoDoGrupo'
import { EscolherAmigos } from './EscolherAmigos'

/** Criar um grupo, na própria página: a foto (opcional), o nome e os amigos. */
export function NovoGrupo() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [nome, setNome] = useState('')
  const [escolhidos, setEscolhidos] = useState<string[]>([])
  const [foto, setFoto] = useState<ImagemNoForm>({ tipo: 'removida' })
  const previa = usePreviaDaImagem(foto, null)
  const seletor = useSeletorDeImagem(FOTO_DO_GRUPO, setFoto)
  const [erro, setErro] = useState<string | null>(null)
  const [criando, setCriando] = useState(false)

  const criar = async (e: FormEvent) => {
    e.preventDefault()
    setCriando(true)
    setErro(null)
    try {
      const path = foto.tipo === 'nova' ? await enviarImagem(foto.imagem, 'group') : null
      const grupo = await criarGrupo(nome.trim(), escolhidos, path)
      guardarConversa(queryClient, grupo)
      void navigate(linkDaConversa(grupo.id), { replace: true })
    } catch (falha) {
      setErro(mensagemDoErro(falha))
      setCriando(false)
    }
  }

  return (
    <>
      <header className="ms-cab">
        <Link to="/mensagens" className="ms-icone ms-voltar" aria-label="Voltar às conversas">
          <ArrowLeft aria-hidden="true" size={20} strokeWidth={1.8} />
        </Link>
        <div className="ms-cab-txt">
          <h2>Novo grupo</h2>
        </div>
      </header>
      <form className="ms-painel" onSubmit={(e) => void criar(e)}>
        <section className="ms-foto-do-grupo">
          <span className="ms-av-grupo" aria-hidden="true">
            {previa ? <img src={previa} alt="" /> : <UsersRound size={28} strokeWidth={1.6} />}
          </span>
          <div>
            <button type="button" className="ms-botao" onClick={seletor.abrir}>
              <Camera aria-hidden="true" size={17} strokeWidth={1.8} />
              {previa ? 'Trocar a foto' : 'Pôr uma foto'}
            </button>
            {previa && (
              <button
                type="button"
                className="ms-texto ms-perigo"
                onClick={() => setFoto({ tipo: 'removida' })}
              >
                Tirar a foto
              </button>
            )}
          </div>
          {seletor.erro && <p role="alert">{seletor.erro}</p>}
          {seletor.elemento}
        </section>
        <Campo id="nome-do-grupo" rotulo="Nome do grupo">
          <Entrada
            id="nome-do-grupo"
            value={nome}
            maxLength={NOME_DO_GRUPO_MAXIMO}
            autoComplete="off"
            onChange={(e) => setNome(e.target.value)}
          />
        </Campo>
        <section>
          <h3>
            Quem participa
            {escolhidos.length > 0 && (
              <span>
                {escolhidos.length === 1 ? '1 escolhido' : `${escolhidos.length} escolhidos`}
              </span>
            )}
          </h3>
          <EscolherAmigos
            escolhidos={escolhidos}
            aoMudar={setEscolhidos}
            vagas={MEMBROS_MAXIMO - 1}
          />
        </section>
        {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
        <Button type="submit" disabled={criando || !nome.trim() || escolhidos.length === 0}>
          CRIAR GRUPO
        </Button>
      </form>
    </>
  )
}
