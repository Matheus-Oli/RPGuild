import { Check } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import { Entrada } from '@/components/comum/Campos'
import { useAmigos } from '@/lib/api/taberna'

/** Com poucos amigos, a busca só atrapalha. */
const COM_BUSCA = 8

interface EscolherAmigosProps {
  escolhidos: string[]
  aoMudar: (escolhidos: string[]) => void
  /** Quem já está no grupo não aparece. */
  fora?: string[]
  /** Quantos ainda cabem. */
  vagas: number
}

/** Os amigos em linhas que marcam e desmarcam ao clicar. */
export function EscolherAmigos({ escolhidos, aoMudar, fora = [], vagas }: EscolherAmigosProps) {
  const amigos = useAmigos()
  const [busca, setBusca] = useState('')
  const disponiveis = (amigos.data ?? []).filter((a) => !fora.includes(a.userId))
  const procurado = busca.trim().toLowerCase().replace(/^@/, '')
  const achados = disponiveis.filter((a) =>
    `${a.alias ?? ''} ${a.name} ${a.nick}`.toLowerCase().includes(procurado),
  )

  if (amigos.isError && !amigos.data) {
    return <p className="ms-nota">Não deu para carregar os seus amigos.</p>
  }
  if (amigos.isSuccess && disponiveis.length === 0) {
    return (
      <p className="ms-nota">
        {fora.length > 1 && amigos.data.length > 0 ? (
          'Todos os seus amigos já estão no grupo.'
        ) : (
          <>
            Você ainda não tem amigos para chamar. <Link to="/taberna">Ir para a Taberna</Link>
          </>
        )}
      </p>
    )
  }

  return (
    <div className="ms-escolher">
      {disponiveis.length > COM_BUSCA && (
        <Entrada
          type="search"
          aria-label="Buscar amigo"
          placeholder="Buscar amigo"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      )}
      <ul>
        {achados.map((a) => {
          const marcado = escolhidos.includes(a.userId)
          return (
            <li key={a.userId}>
              <button
                type="button"
                className="ms-linha"
                aria-pressed={marcado}
                disabled={!marcado && escolhidos.length >= vagas}
                onClick={() =>
                  aoMudar(
                    marcado ? escolhidos.filter((x) => x !== a.userId) : [...escolhidos, a.userId],
                  )
                }
              >
                <Avatar nome={a.name || a.nick} url={a.avatarUrl} />
                <span className="ms-linha-txt">
                  <span className="ms-linha-nome">{a.alias ?? a.name}</span>
                  <span className="ms-linha-resumo">@{a.nick}</span>
                </span>
                <span className="ms-marca" aria-hidden="true">
                  {marcado && <Check size={15} strokeWidth={2.6} />}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {achados.length === 0 && amigos.isSuccess && (
        <p className="ms-nota">Ninguém com esse nome.</p>
      )}
    </div>
  )
}
