import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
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
import { EscolherAmigos } from './EscolherAmigos'

/** Criar um grupo, na própria página: o nome e os amigos. */
export function NovoGrupo() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [nome, setNome] = useState('')
  const [escolhidos, setEscolhidos] = useState<string[]>([])
  const [erro, setErro] = useState<string | null>(null)
  const [criando, setCriando] = useState(false)

  const criar = async (e: FormEvent) => {
    e.preventDefault()
    setCriando(true)
    setErro(null)
    try {
      const grupo = await criarGrupo(nome.trim(), escolhidos)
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
