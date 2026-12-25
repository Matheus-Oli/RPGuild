import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { CartaoForaDoAr } from '@/components/comum/ForaDoAr'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { Button } from '@/components/ui/button'
import { MenuBaixar } from '@/features/documentos/arquivos/MenuBaixar'
import { BaixarFicha } from '@/features/fichas/BaixarFicha'
import { definicaoDoSistema } from '@/features/fichas/sistemas/registro'
import { CartaoDaCriacao } from '@/features/homebrew/CartaoDaCriacao'
import { tiposDoSistema } from '@/features/homebrew/sistemas'
import { Voltar } from '@/features/oficina/Voltar'
import type { OpcoesDeRegras } from '@/lib/api/campanhas'
import {
  useDespedida,
  useLevarParaAOficina,
  type Despedida,
  type FichaDaDespedida,
} from '@/lib/api/campanhasCanceladas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { useUsuario } from '@/lib/api/me'
import { comoCriacao } from '@/lib/api/oficina'
import { useErroDeQueda } from '@/lib/api/useErroDeQueda'
import { avisar } from '@/lib/avisos'
import { diaDoMes, diasAte } from '@/lib/datas'

function Parte({
  titulo,
  texto,
  acao,
  children,
}: {
  titulo: string
  texto: string
  acao?: ReactNode
  children: ReactNode
}) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-1">
          <h2 className="m-0 font-cinzel text-[21px] leading-7 font-bold">{titulo}</h2>
          <p className="m-0 text-muted-foreground">{texto}</p>
        </div>
        {acao}
      </div>
      {children}
    </section>
  )
}

function Linha({
  nome,
  detalhe,
  children,
}: {
  nome: string
  detalhe?: string
  children: ReactNode
}) {
  return (
    <li className="cd-linha">
      <span className="ad-texto">
        <strong>{nome}</strong>
        {detalhe && <span>{detalhe}</span>}
      </span>
      {children}
    </li>
  )
}

function LinhaDaFicha({
  ficha,
  sistema,
  regras,
}: {
  ficha: FichaDaDespedida
  sistema: string
  regras: OpcoesDeRegras
}) {
  const { usuario } = useUsuario()
  const def = definicaoDoSistema(sistema)
  if (!def) return null
  const dados = def.lerDados(ficha.data)
  return (
    <Linha nome={ficha.name} detalhe={def.resumo(dados)}>
      <BaixarFicha
        ficha={{ ...ficha, owner: { name: usuario?.name ?? '' } }}
        def={def}
        dados={dados}
        regras={regras}
      />
    </Linha>
  )
}

function Criacoes({ despedida: { campaign, homebrew } }: { despedida: Despedida }) {
  const levar = useLevarParaAOficina(campaign.id)
  const [enviando, setEnviando] = useState(false)
  const faltam = homebrew.filter((c) => !c.isSaved).length
  const tipos = tiposDoSistema(campaign.system.slug)

  const guardar = async (ids: string[] | null, aviso: string) => {
    setEnviando(true)
    try {
      await levar(ids)
      avisar(aviso)
    } catch (e) {
      avisar(mensagemDoErro(e), 'erro')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Parte
      titulo="Criações da campanha"
      texto={`Vão para as salvas da sua oficina, com o nome de ${campaign.gmName}. Só você vê.`}
      acao={
        faltam > 1 && (
          <Button
            type="button"
            className="max-sm:w-full"
            disabled={enviando}
            onClick={() => void guardar(null, 'Todas estão na sua oficina.')}
          >
            LEVAR TODAS
          </Button>
        )
      }
    >
      <ul className="mm-lista">
        {homebrew.map((c) => {
          const tipo = tipos.find((t) => t.tipo === c.type)
          return (
            tipo && (
              <CartaoDaCriacao
                key={c.id}
                ver="abrir"
                criacao={comoCriacao({ ...c, system: campaign.system.slug })}
                tipo={tipo}
                subtitulo={tipo.textos.plural}
              >
                {c.isSaved ? (
                  <span className="hb-estado">Já está na sua oficina.</span>
                ) : (
                  <Button
                    type="button"
                    size="linha"
                    className="ml-auto"
                    disabled={enviando}
                    onClick={() => void guardar([c.id], `${c.name} está na sua oficina.`)}
                  >
                    LEVAR PARA A OFICINA
                  </Button>
                )}
              </CartaoDaCriacao>
            )
          )
        })}
      </ul>
    </Parte>
  )
}

const quantoFalta = (prazo: string) => {
  const dias = diasAte(prazo)
  return dias <= 0 ? 'hoje é o último dia' : dias === 1 ? 'falta 1 dia' : `faltam ${dias} dias`
}

/** O que o jogador pode guardar de uma campanha cancelada (`/campanhas/canceladas/:id`). */
export function DespedidaPage() {
  const { id = '' } = useParams()
  const { data: d, error } = useDespedida(id)
  const queda = useErroDeQueda(error)

  if (!d) {
    return (
      <Pagina>
        {error && !queda ? (
          <EstadoVazio
            titulo="Não há mais nada aqui"
            texto="O prazo para guardar acabou, a campanha voltou ou o link é de outra conta."
            acoes={
              <Button asChild>
                <Link to="/campanhas">MINHAS CAMPANHAS</Link>
              </Button>
            }
          />
        ) : (
          <CartaoForaDoAr />
        )}
      </Pagina>
    )
  }

  const { campaign, characters, documents, homebrew } = d
  return (
    <Pagina className="flex flex-col gap-9">
      <div className="flex flex-col gap-4">
        <Voltar para="/campanhas">Campanhas</Voltar>
        <div className="flex flex-col gap-2">
          <TituloDaPagina className="[&_h1]:[overflow-wrap:anywhere]">
            {campaign.name}
          </TituloDaPagina>
          <p className="m-0 max-w-[720px] [overflow-wrap:anywhere] text-muted-foreground">
            A campanha foi cancelada, porque a conta de {campaign.gmName} foi banida. Você pode
            guardar o que está aqui até {diaDoMes(campaign.deadline)} (
            {quantoFalta(campaign.deadline)}). Depois disso, tudo é apagado.
          </p>
        </div>
      </div>
      {characters.length > 0 && (
        <Parte titulo="As suas fichas" texto="Baixe em PDF, Word ou Markdown.">
          <ul className="ad-lista cd-lista">
            {characters.map((f) => (
              <LinhaDaFicha
                key={f.id}
                ficha={f}
                sistema={campaign.system.slug}
                regras={d.ruleOptions}
              />
            ))}
          </ul>
        </Parte>
      )}
      {documents.length > 0 && (
        <Parte
          titulo="Documentos"
          texto="Os seus e os que você podia ler, em PDF, Word ou Markdown."
        >
          <ul className="ad-lista cd-lista">
            {documents.map((doc) => (
              <Linha
                key={doc.id}
                nome={doc.title}
                detalhe={doc.ownerName ? `de ${doc.ownerName}` : 'Seu'}
              >
                <MenuBaixar ler={() => ({ titulo: doc.title, conteudo: doc.content })} />
              </Linha>
            ))}
          </ul>
        </Parte>
      )}
      {homebrew.length > 0 && <Criacoes despedida={d} />}
      {!characters.length && !documents.length && !homebrew.length && (
        <p className="m-0 text-muted-foreground">Você não tinha nada guardado nesta campanha.</p>
      )}
    </Pagina>
  )
}
