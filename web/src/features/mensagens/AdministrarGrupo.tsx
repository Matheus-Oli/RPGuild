import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Camera, UserMinus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import { BotaoDeSegurar } from '@/components/comum/BotaoDeSegurar'
import { Campo, Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import {
  adicionarAoGrupo,
  esquecerConversa,
  excluirGrupo,
  guardarConversa,
  linkDaConversa,
  MEMBROS_MAXIMO,
  NOME_DO_GRUPO_MAXIMO,
  renomearGrupo,
  tirarDoGrupo,
  trocarFotoDoGrupo,
  type Conversa,
  type MembroDaConversa,
} from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { enviarImagem } from '@/lib/api/uploads'
import { linkDoPerfil } from '@/lib/api/usuarios'
import { avisar } from '@/lib/avisos'
import { useSeletorDeImagem } from '@/features/campanhas/useSeletorDeImagem'
import { FOTO_DO_GRUPO } from './FotoDoGrupo'
import { EscolherAmigos } from './EscolherAmigos'
import { AvatarDaConversa } from './ListaDeConversas'

/** O grupo por dentro: quem está nele, sair e, para quem administra, nome, membros e excluir. */
export function AdministrarGrupo({ conversa, meuId }: { conversa: Conversa; meuId: string }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const souDono = conversa.ownerId === meuId
  const [nome, setNome] = useState(conversa.name ?? '')
  const [escolhidos, setEscolhidos] = useState<string[]>([])
  const [tirando, setTirando] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  // Trocar a key devolve o botão de segurar ao começo depois de um erro.
  const [tentativa, setTentativa] = useState(0)

  const rodar = async (acao: () => Promise<Conversa | void>, sucesso: string) => {
    setOcupado(true)
    try {
      const mudou = await acao()
      if (mudou) guardarConversa(queryClient, mudou)
      avisar(sucesso)
      return true
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
      setTentativa((t) => t + 1)
      return false
    } finally {
      setOcupado(false)
    }
  }

  const foto = useSeletorDeImagem(FOTO_DO_GRUPO, (escolhida) => {
    if (escolhida.tipo !== 'nova') return
    const { imagem, url } = escolhida
    URL.revokeObjectURL(url)
    void rodar(
      async () => trocarFotoDoGrupo(conversa.id, await enviarImagem(imagem, 'group')),
      'Foto do grupo atualizada.',
    )
  })

  const renomear = (e: FormEvent) => {
    e.preventDefault()
    void rodar(() => renomearGrupo(conversa.id, nome.trim()), 'Nome do grupo atualizado.')
  }

  const adicionar = async () => {
    if (await rodar(() => adicionarAoGrupo(conversa.id, escolhidos), 'Grupo atualizado.')) {
      setEscolhidos([])
    }
  }

  const tirar = async (membro: MembroDaConversa) => {
    await rodar(() => tirarDoGrupo(conversa.id, membro.userId), `${membro.name} saiu do grupo.`)
    setTirando(null)
  }

  const irEmbora = async (acao: () => Promise<void>, sucesso: string) => {
    if (!(await rodar(acao, sucesso))) return
    void navigate('/mensagens', { replace: true })
    esquecerConversa(queryClient, conversa.id)
  }

  return (
    <>
      <header className="ms-cab">
        <Link to={linkDaConversa(conversa.id)} className="ms-icone" aria-label="Voltar à conversa">
          <ArrowLeft aria-hidden="true" size={20} strokeWidth={1.8} />
        </Link>
        <AvatarDaConversa conversa={conversa} meuId={meuId} />
        <div className="ms-cab-txt">
          <h2>{conversa.name}</h2>
          <p>{conversa.members.length === 1 ? '1 pessoa' : `${conversa.members.length} pessoas`}</p>
        </div>
      </header>
      <div className="ms-painel">
        {souDono && (
          <section className="ms-foto-do-grupo">
            <AvatarDaConversa conversa={conversa} meuId={meuId} />
            <div>
              <button type="button" className="ms-botao" disabled={ocupado} onClick={foto.abrir}>
                <Camera aria-hidden="true" size={17} strokeWidth={1.8} />
                {conversa.imageUrl ? 'Trocar a foto' : 'Pôr uma foto'}
              </button>
              {conversa.imageUrl && (
                <button
                  type="button"
                  className="ms-texto ms-perigo"
                  disabled={ocupado}
                  onClick={() =>
                    void rodar(() => trocarFotoDoGrupo(conversa.id, null), 'Foto tirada.')
                  }
                >
                  Tirar a foto
                </button>
              )}
            </div>
            {foto.erro && <p role="alert">{foto.erro}</p>}
            {foto.elemento}
          </section>
        )}
        {souDono && (
          <form onSubmit={renomear}>
            <Campo id="nome-do-grupo" rotulo="Nome do grupo">
              <div className="ms-nome">
                <Entrada
                  id="nome-do-grupo"
                  value={nome}
                  maxLength={NOME_DO_GRUPO_MAXIMO}
                  autoComplete="off"
                  onChange={(e) => setNome(e.target.value)}
                />
                <Button
                  type="submit"
                  disabled={ocupado || !nome.trim() || nome.trim() === conversa.name}
                >
                  SALVAR
                </Button>
              </div>
            </Campo>
          </form>
        )}

        <section>
          <h3>Quem está no grupo</h3>
          <ul>
            {conversa.members.map((m) => (
              <li key={m.userId} className="ms-membro">
                <Avatar nome={m.name || m.nick} url={m.avatarUrl} />
                <span className="ms-linha-txt">
                  {m.userId === meuId ? (
                    <span className="ms-linha-nome">Você</span>
                  ) : (
                    <Link to={linkDoPerfil(m.nick)} className="ms-linha-nome">
                      {m.name}
                    </Link>
                  )}
                  <span className="ms-linha-resumo">
                    @{m.nick}
                    {m.userId === conversa.ownerId && ' · administra o grupo'}
                  </span>
                </span>
                {souDono && m.userId !== meuId && tirando !== m.userId && (
                  <button
                    type="button"
                    className="ms-icone"
                    aria-label={`Tirar ${m.name} do grupo`}
                    title="Tirar do grupo"
                    onClick={() => setTirando(m.userId)}
                  >
                    <UserMinus aria-hidden="true" size={18} strokeWidth={1.7} />
                  </button>
                )}
                {tirando === m.userId && (
                  <span className="ms-pergunta">
                    <span>Tirar do grupo?</span>
                    <button
                      type="button"
                      className="ms-texto ms-perigo"
                      disabled={ocupado}
                      onClick={() => void tirar(m)}
                    >
                      Tirar
                    </button>
                    <button
                      type="button"
                      className="ms-texto"
                      autoFocus
                      onClick={() => setTirando(null)}
                    >
                      Cancelar
                    </button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>

        {souDono && conversa.members.length < MEMBROS_MAXIMO && (
          <section>
            <h3>Chamar mais amigos</h3>
            <EscolherAmigos
              escolhidos={escolhidos}
              aoMudar={setEscolhidos}
              fora={conversa.members.map((m) => m.userId)}
              vagas={MEMBROS_MAXIMO - conversa.members.length}
            />
            {escolhidos.length > 0 && (
              <Button type="button" disabled={ocupado} onClick={() => void adicionar()}>
                COLOCAR NO GRUPO
              </Button>
            )}
          </section>
        )}

        <section>
          <h3>Sair</h3>
          <p>
            {souDono && conversa.members.length > 1
              ? 'Se você sair, o grupo passa para quem está nele há mais tempo. Excluir apaga o grupo e as mensagens para todos.'
              : 'Quem sai do grupo deixa de ver as mensagens dele.'}
          </p>
          <div className="ms-saidas" key={tentativa}>
            <BotaoDeSegurar
              rotulo="SEGURE PARA SAIR"
              rotuloFeito="SAIU"
              descricao="Segure para sair do grupo"
              onConcluir={() =>
                void irEmbora(() => tirarDoGrupo(conversa.id, meuId), 'Você saiu do grupo.')
              }
            />
            {souDono && (
              <BotaoDeSegurar
                rotulo="SEGURE PARA EXCLUIR"
                rotuloFeito="EXCLUÍDO"
                descricao="Segure para excluir o grupo"
                onConcluir={() => void irEmbora(() => excluirGrupo(conversa.id), 'Grupo excluído.')}
              />
            )}
          </div>
        </section>
      </div>
    </>
  )
}
