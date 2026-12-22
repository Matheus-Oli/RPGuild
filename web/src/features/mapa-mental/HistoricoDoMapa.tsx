import MindElixir from 'mind-elixir'
import { useEffect, useMemo, useRef, useState } from 'react'
import { FecharModal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  useVersao,
  useVersoes,
  voltarParaVersao,
  type MapaMental,
  type MudancaDoMapaMental,
  type VersaoDoMapaMental,
} from '@/lib/api/mapasMentais'
import { avisar } from '@/lib/avisos'
import { diaDoMes, hora } from '@/lib/datas'
import { conteudoDe, paraMindElixir, type Conteudo } from './conteudo'
import { TEMA } from './tema'

const quando = (v: VersaoDoMapaMental) =>
  `${diaDoMes(v.changedAt)} às ${hora(new Date(v.changedAt))}`
const itens = (n: number) => (n === 1 ? '1 item' : `${n} itens`)

/** Um mapa só para olhar: arrasta e dá zoom, sem mexer em nada. */
function Previa({ conteudo, nome }: { conteudo: Conteudo; nome: string }) {
  const lugar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let saiu = false
    const mind = new MindElixir({
      el: lugar.current!,
      direction: MindElixir.SIDE,
      editable: false,
      toolBar: false,
      contextMenu: false,
      scaleMin: 0.2,
      scaleMax: 2,
      theme: TEMA,
    })
    void mind.init(paraMindElixir(conteudo)).then((erro) => {
      if (erro || saiu) return
      mind.scaleFit()
      mind.toCenter()
    })
    return () => {
      saiu = true
      mind.destroy()
    }
  }, [conteudo])
  return <div ref={lugar} className="mm-mapa" aria-label={nome} />
}

/** As versões guardadas do mapa, com a prévia de cada uma, e o botão de voltar para ela. */
export function HistoricoDoMapa({
  mapa,
  atual,
  podeEditar,
  aoVoltar,
  onFechar,
}: {
  mapa: MapaMental
  atual: Conteudo
  podeEditar: boolean
  aoVoltar: (mudanca: MudancaDoMapaMental) => void
  onFechar: () => void
}) {
  const versoes = useVersoes(mapa.campaignId, mapa.id)
  const [escolhida, setEscolhida] = useState<VersaoDoMapaMental | null>(null)
  const [voltando, setVoltando] = useState(false)
  const versao = useVersao(mapa.campaignId, mapa.id, escolhida?.id ?? null)
  // O mapa de agora fica parado como estava ao abrir: a prévia não pula com os outros editando.
  const [agora] = useState(atual)
  const conteudo = useMemo(
    () => (escolhida ? versao.data && conteudoDe(versao.data) : agora),
    [escolhida, versao.data, agora],
  )

  const voltar = async (v: VersaoDoMapaMental) => {
    setVoltando(true)
    try {
      aoVoltar(await voltarParaVersao(mapa.campaignId, mapa.id, v.id))
      avisar(`O mapa voltou para a versão de ${quando(v)}.`)
      onFechar()
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
      setVoltando(false)
    }
  }

  return (
    <section
      className="mm-historico"
      aria-label="Histórico do mapa"
      onKeyDown={(e) => e.key === 'Escape' && onFechar()}
    >
      <div className="mm-previa">
        {conteudo ? (
          <Previa
            key={escolhida?.id ?? 'agora'}
            conteudo={conteudo}
            nome={escolhida ? `Versão de ${quando(escolhida)}` : 'O mapa de agora'}
          />
        ) : (
          <p className="m-auto p-6">
            {versao.isError ? 'Não foi possível abrir esta versão.' : 'Abrindo a versão…'}
          </p>
        )}
      </div>
      <div className="mm-versoes">
        <div className="mm-lateral-topo">
          <h2 className="mm-lateral-titulo">Histórico</h2>
          <FecharModal onClick={onFechar} className="mm-fechar" rotulo="Fechar o histórico" />
        </div>
        <div className="mm-lateral-corpo">
          <ul className="mm-lista-de-versoes">
            <li>
              <button
                type="button"
                className="mm-versao"
                aria-pressed={!escolhida}
                onClick={() => setEscolhida(null)}
              >
                <b>Agora</b>
                <span>{itens(agora.nos.size)}</span>
              </button>
            </li>
            {versoes.data?.map((v) => (
              <li key={v.id}>
                <button
                  type="button"
                  className="mm-versao"
                  aria-pressed={escolhida?.id === v.id}
                  onClick={() => setEscolhida(v)}
                >
                  <b>{quando(v)}</b>
                  <span>
                    {itens(v.nodeCount)}
                    {v.authorName && `, por ${v.authorName}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {versoes.isError && <p className="mm-nada">Não foi possível carregar o histórico.</p>}
          {versoes.data?.length === 0 && (
            <p className="mm-nada">
              Ainda não há versões antigas. O site guarda uma a cada 5 minutos de edição e antes de
              apagar muitos itens de uma vez.
            </p>
          )}
        </div>
        {escolhida && podeEditar && (
          <div className="mm-versoes-pe">
            <Button
              className="h-auto min-h-11 w-full py-2 whitespace-normal"
              disabled={voltando || !versao.data}
              onClick={() => void voltar(escolhida)}
            >
              VOLTAR PARA ESTA VERSÃO
            </Button>
            <p className="mm-nada">O mapa de agora também fica guardado aqui.</p>
          </div>
        )}
      </div>
    </section>
  )
}
