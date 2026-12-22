import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { DicaInfo } from '@/features/fichas/componentes/DicaInfo'
import { CLASSES } from '@/features/fichas/sistemas/fu/classes'
import {
  CLASSES_RECOMENDADAS,
  classeExtraDaMesa,
  comClasseExtra,
  modoDaMesa,
} from '@/features/fichas/sistemas/fu/techno/tecnosferas'
import {
  chaveDaCampanha,
  mudarFaseDeDesenvolvimento,
  type DetalheDaCampanha,
  type OpcoesDeRegras,
} from '@/lib/api/campanhas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { CampoDeBusca } from './Abas'
import { LinhaDeChave, LinhaDePilulas } from './LinhaDeRegra'
import {
  alternarRegra,
  contaComoRegra,
  gruposDeRegras,
  regraBateComABusca,
  regraLigada,
  totalDeLigadas,
} from './regrasDaCampanha'
import { useSalvarOpcoes } from './useSalvarOpcoes'

/**
 * REGRAS DA MESA (só o mestre): as regras opcionais do sistema, agrupadas por livro ou assunto, com
 * busca. Cada mudança salva na hora; o que já foi rolado não muda.
 */
export function RegrasDaMesa({ detalhe }: { detalhe: DetalheDaCampanha }) {
  const opcoes = detalhe.ruleOptions
  const sistema = detalhe.system.slug
  const { salvar, salvando, erro } = useSalvarOpcoes(detalhe)
  const [busca, setBusca] = useState('')
  /**
   * As regras que estavam ligadas ao escolher "Ligadas"; null mostra todas. Fica parado para a
   * regra não sumir debaixo do dedo ao ser desligada ali.
   */
  const [soLigadas, setSoLigadas] = useState<Set<string> | null>(null)

  const grupos = gruposDeRegras(sistema)
  const visiveis = grupos
    .map((g) => ({
      ...g,
      regras: g.regras.filter(
        (r) => (!soLigadas || soLigadas.has(r.chave)) && regraBateComABusca(busca, g.titulo, r),
      ),
    }))
    .filter((g) => g.regras.length > 0)
  const comFase = sistema === 'coc' && !busca.trim() && !soLigadas

  const verLigadas = () =>
    setSoLigadas(
      new Set(
        grupos
          .flatMap((g) => g.regras)
          .filter((r) => regraLigada(r, opcoes))
          .map((r) => r.chave),
      ),
    )

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <CampoDeBusca
          id="cf-busca"
          rotulo="Buscar regra"
          placeholder="Buscar regra"
          valor={busca}
          onMudar={setBusca}
          className="flex-auto"
        />
        <div role="group" aria-label="Quais regras mostrar" className="bj-chips">
          <button
            type="button"
            className="bj-chip"
            aria-pressed={!soLigadas}
            onClick={() => setSoLigadas(null)}
          >
            Todas
          </button>
          <button
            type="button"
            className="bj-chip tabular-nums"
            aria-pressed={!!soLigadas}
            onClick={verLigadas}
          >
            Ligadas ({totalDeLigadas(sistema, opcoes)})
          </button>
        </div>
      </div>
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}

      {comFase && <FaseDeDesenvolvimento campanhaId={detalhe.id} opcoes={opcoes} />}
      {visiveis.map((g) => {
        const todas = grupos.find((x) => x.titulo === g.titulo)!.regras.filter(contaComoRegra)
        const ligadas = todas.filter((r) => regraLigada(r, opcoes)).length
        return (
          <section key={g.titulo} className="cartao cf-grupo" aria-label={g.titulo}>
            <div className="cf-grupo-cab">
              <h3 className="cf-grupo-titulo">{g.titulo}</h3>
              <span className="cf-grupo-conta">
                {ligadas} de {todas.length} {todas.length === 1 ? 'ligada' : 'ligadas'}
              </span>
            </div>
            {g.regras.map((r) =>
              r.tipo === 'chave' ? (
                <LinhaDeChave
                  key={r.chave}
                  rotulo={r.rotulo}
                  resumo={r.resumo}
                  dica={r.dica}
                  ligada={regraLigada(r, opcoes)}
                  ocupado={salvando}
                  onAlternar={() => void salvar(alternarRegra(r.chave, opcoes))}
                />
              ) : (
                <LinhaDePilulas
                  key={r.chave}
                  rotulo={r.rotulo}
                  resumo={r.resumo}
                  dica={r.dica}
                  opcoes={r.opcoes}
                  valor={r.valor(opcoes)}
                  ocupado={salvando}
                  onMudar={(id) => void salvar(r.mudar(opcoes, id))}
                />
              ),
            )}
            {g.regras.some((r) => r.chave === 'tecnosferas') && (
              <ClasseDasMnemosferas opcoes={opcoes} salvar={salvar} />
            )}
          </section>
        )
      })}
      {visiveis.length === 0 && (
        <p className="m-0 text-muted-foreground">
          {busca.trim()
            ? 'Nenhuma regra com esse nome.'
            : 'Nenhuma regra opcional ligada nesta campanha.'}
        </p>
      )}
    </>
  )
}

/** Fabula Ultima: a classe a mais nas mnemosferas, só nos modos que usam mnemosferas. */
function ClasseDasMnemosferas({
  opcoes,
  salvar,
}: {
  opcoes: OpcoesDeRegras
  salvar: (mudanca: Partial<OpcoesDeRegras>) => Promise<void>
}) {
  const modo = modoDaMesa(opcoes.optionalRules)
  if (modo === 'off' || modo === 'hoplo') return null
  return (
    <div className="cf-regra flex-wrap">
      <div className="min-w-0 flex-[1_1_240px]">
        <span className="cf-regra-texto">Classe a mais nas mnemosferas</span>
        <p className="cf-regra-resumo">
          O livro recomenda {CLASSES_RECOMENDADAS.length} classes; aqui você libera mais uma.
        </p>
      </div>
      <Escolha
        rotulo="Classe a mais nas mnemosferas"
        compacta
        valor={classeExtraDaMesa(opcoes.optionalRules) ?? ''}
        opcoes={[
          { valor: '', rotulo: 'Nenhuma' },
          ...CLASSES.filter((c) => !CLASSES_RECOMENDADAS.includes(c.id)).map((c) => ({
            valor: c.id,
            rotulo: c.nome,
          })),
        ]}
        aoMudar={(v) =>
          void salvar({ optionalRules: comClasseExtra(opcoes.optionalRules, v || null) })
        }
      />
    </div>
  )
}

/**
 * Call of Cthulhu: o mestre abre a fase de desenvolvimento para a mesa (no fim de um cenário ou
 * capítulo) e cada jogador faz a sua na ficha, uma vez por fase. Abrir de novo começa outra fase.
 */
function FaseDeDesenvolvimento({
  campanhaId,
  opcoes,
}: {
  campanhaId: string
  opcoes: OpcoesDeRegras
}) {
  const queryClient = useQueryClient()
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const aberta = opcoes.developmentPhase ?? null
  const mudar = async (abrir: boolean) => {
    setSalvando(true)
    setErro(null)
    try {
      const atualizada = await mudarFaseDeDesenvolvimento(campanhaId, abrir)
      queryClient.setQueryData(chaveDaCampanha(campanhaId), atualizada)
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setSalvando(false)
    }
  }
  return (
    <div className="cartao cf-grupo cf-fase">
      <span className="cf-regra-texto">
        Fase de desenvolvimento
        <DicaInfo texto="No fim de um cenário ou capítulo, abra a fase: cada jogador vê o aviso na ficha e rola as perícias marcadas (e a Sorte, se a regra estiver ligada), uma vez por fase. Feche quando todos terminarem. Livro, p. 94–96." />
        <span className="fx-pq">
          {aberta
            ? `Aberta em ${new Date(aberta).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`
            : 'Fechada'}
        </span>
      </span>
      <span className="cf-fase-bt">
        <button
          type="button"
          className="bj-chip"
          disabled={salvando}
          onClick={() => void mudar(true)}
        >
          {aberta ? 'Abrir outra' : 'Abrir para a mesa'}
        </button>
        {aberta && (
          <button
            type="button"
            className="bj-chip"
            disabled={salvando}
            onClick={() => void mudar(false)}
          >
            Fechar
          </button>
        )}
      </span>
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
    </div>
  )
}
