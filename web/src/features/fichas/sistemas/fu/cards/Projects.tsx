import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { DicaInfo } from '../../../componentes/DicaInfo'
import {
  BotaoAdicionar,
  CampoDeTexto,
  CampoNumerico,
  TextoLongo,
} from '../../../componentes/campos'
import { useEdicao } from '../../../componentes/edicao'
import { useRegraDoFu } from '../atlas/useRegras'
import { REGRA_FU } from '../regrasDaMesa'
import {
  tirarDaLista,
  usarMateriais,
  valorDosUsos,
  zenit as zenitDoMaterial,
} from '../natural/materiais'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import {
  EFEITO_DO_GADGET,
  NOME_DO_DEGRAU,
  NOME_DO_GADGET,
  TIPOS_DE_GADGET,
  degrausDevidos,
  degrausUsados,
} from '../gadgets'
import { fazProjects } from '../motor'
import {
  AREAS,
  MAXIMO_DE_PROJECTS,
  POTENCIAS,
  POTENCIA_DE_EFEITO,
  QUANTIDADES_POR_NIVEL,
  USOS,
  abatimentoDoVisionary,
  custoAPagar,
  custoDaTabela,
  custoTotal,
  diaPadrao,
  motivoParaNaoPagar,
  nivelDoVisionary,
  pagamentoDosAjudantes,
  pagarProject,
  pedeIngrediente,
  progressoDoDia,
  progressoPedido,
  projectPronto,
  projectVazio,
  trabalharNoProject,
  type DiaDeTrabalho,
  type ProjectDaFicha,
} from '../projetos'
import { useFu } from '../useFu'

/** Os Gadgets do Tinkerer: um degrau por SL, cada um sobre o anterior do mesmo tipo (p. 207). */
export function Gadgets() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const devidos = degrausDevidos(dados)
  const usados = degrausUsados(dados)
  if (devidos === 0 && usados === 0) return null
  const sobram = devidos - usados
  return (
    <div className="fu-gadgets">
      <p className="fx-pq m-0">
        <b>Engenhocas</b>:{' '}
        <b className="num">
          {usados} / {devidos}
        </b>{' '}
        degraus usados. {sobram > 0 && `Faltam ${sobram} a escolher.`}
        {sobram < 0 && `Sobram ${-sobram} degraus além do NP de Engenhocas.`}
      </p>
      {TIPOS_DE_GADGET.map((t) => {
        const atual = dados.gadgets[t]
        return (
          <div key={t} className="fu-gadget">
            <span className="fu-gadget-nome">
              <b>{NOME_DO_GADGET[t]}</b>
              {atual > 0 && <DicaInfo texto={EFEITO_DO_GADGET[t].slice(0, atual).join(' ')} />}
            </span>
            <Escolha
              rotulo={`Degrau de ${NOME_DO_GADGET[t]}`}
              formato="botoes"
              compacta
              valor={String(atual)}
              desligada={!editavel}
              opcoes={NOME_DO_DEGRAU.map((nome, i) => ({
                valor: String(i),
                rotulo: nome,
                // Só sobe um degrau de cada vez, e só se ainda sobra SL.
                desligada: i > atual + 1 || (i > atual && sobram <= 0),
              }))}
              aoMudar={(v) =>
                v !== '' && mudarDados((d) => ({ gadgets: { ...d.gadgets, [t]: Number(v) } }))
              }
            />
          </div>
        )
      })}
    </div>
  )
}

/** Uma das três tabelas do Project (potência, área, uso) como botões, com os exemplos numa dica. */
function EscolhaDaTabela({
  titulo,
  tabela,
  valor,
  aoMudar,
}: {
  titulo: string
  tabela: { id: string; rotulo: string; exemplos: string }[]
  valor: string
  aoMudar: (id: string) => void
}) {
  const editavel = useEdicao()
  const atual = tabela.find((x) => x.id === valor)
  return (
    <div className="fu-project-escolha">
      <span className="lb">
        {titulo}
        {atual && <DicaInfo texto={atual.exemplos} />}
      </span>
      <Escolha
        rotulo={titulo}
        formato="botoes"
        compacta
        valor={valor}
        desligada={!editavel}
        opcoes={tabela.map((x) => ({ valor: x.id, rotulo: x.rotulo }))}
        aoMudar={(v) => v && aoMudar(v)}
      />
    </div>
  )
}

const zenit = (n: number) => `${n.toLocaleString('pt-BR')} z`

/**
 * Pagar o custo do Project com materiais (Atlas Natural Fantasy, regra "fu.materials"): os materiais valem o valor
 * total, por inteiro (a sobra se perde). Um material também pode ser o ingrediente especial, mas não paga o custo.
 */
function UsoDeMateriais({
  p,
  aPagar,
  mudar,
  setAviso,
}: {
  p: ProjectDaFicha
  aPagar: number
  mudar: (r: Partial<ProjectDaFicha>) => void
  setAviso: (t: string) => void
}) {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const regra = useRegraDoFu(REGRA_FU.materials)
  const [usos, setUsos] = useState<Record<string, number>>({})
  if (!regra || !editavel || dados.materials.length === 0) return null
  const valor = valorDosUsos(dados, usos)
  const falta = p.paid
    ? null
    : valor < aPagar
      ? `Faltam ${zenitDoMaterial(aPagar - valor)} em materiais.`
      : null
  const ingrediente = pedeIngrediente(p.potency) && !p.manual && !p.gotIngredient
  return (
    <details className="fu-guia">
      <summary>Materiais da ficha</summary>
      <ul className="fu-skills">
        {dados.materials.map((m) => (
          <li key={m.id} className="fu-skill flex-wrap">
            <span className="fu-skill-nome">
              {m.name || 'Material'} · {zenitDoMaterial(m.value)} (tem {m.qty})
            </span>
            {!p.paid && (
              <CampoNumerico
                className="num"
                rotulo={`Unidades de ${m.name || 'material'} para pagar`}
                valor={Math.min(usos[m.id] ?? 0, m.qty)}
                min={0}
                max={m.qty}
                aoMudar={(q) => setUsos((u) => ({ ...u, [m.id]: q }))}
              />
            )}
            {ingrediente && (
              <button
                type="button"
                className="fu-botao"
                title="Gasta 1 unidade como o ingrediente especial. Ele não paga o custo."
                onClick={() => {
                  mudarDados((d) => ({ materials: tirarDaLista(d.materials, m.id, 1) }))
                  mudar({ ingredient: p.ingredient.trim() || m.name, gotIngredient: true })
                  setAviso(
                    `${m.name || 'Material'} serve de ingrediente especial (não paga o custo).`,
                  )
                }}
              >
                Usar como ingrediente
              </button>
            )}
          </li>
        ))}
      </ul>
      {!p.paid && (
        <div className="fx-row">
          <button
            type="button"
            className="fu-botao"
            disabled={!!falta}
            title={falta ?? 'Usa os materiais pelo valor total; a sobra se perde'}
            onClick={() => {
              mudarDados((d) => usarMateriais(d, usos))
              mudar({ paid: true })
              setAviso(
                valor > aPagar
                  ? `Custo pago com materiais (${zenitDoMaterial(valor)}); a sobra de ${zenitDoMaterial(valor - aPagar)} se perdeu.`
                  : 'Custo pago com materiais.',
              )
              setUsos({})
            }}
          >
            Pagar com materiais ({zenitDoMaterial(valor)})
          </button>
          {valor > aPagar && (
            <span className="fx-pq">A sobra de {zenitDoMaterial(valor - aPagar)} se perde.</span>
          )}
        </div>
      )}
    </details>
  )
}

/** Cálculo e progresso de um Project. */
function UmProject({
  p,
  mudar,
  remover,
}: {
  p: ProjectDaFicha
  mudar: (r: Partial<ProjectDaFicha>) => void
  remover: () => void
}) {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState('')
  const [dia, setDia] = useState<DiaDeTrabalho | null>(null)
  const diaAtual = diaPadrao(dia, dados, p)
  const mudarDia = (r: Partial<DiaDeTrabalho>) => setDia({ ...diaAtual, ...r })

  const total = custoTotal(p)
  const abatimento = abatimentoDoVisionary(dados, p)
  const aPagar = custoAPagar(dados, p)
  const pedido = progressoPedido(p)
  const pronto = projectPronto(p)
  const motivo = motivoParaNaoPagar(dados, p)
  const ingredienteFalta = pedeIngrediente(p.potency) && !p.manual

  const pagar = () => {
    const r = pagarProject(dados, p.id)
    if (typeof r === 'string') return setAviso(r)
    mudarDados(() => r)
    setAviso(`Custo pago: ${zenit(aPagar)}.`)
  }
  const trabalhar = () => {
    const ganho = progressoDoDia(diaAtual)
    mudarDados((d) => trabalharNoProject(d, p.id, diaAtual))
    setAviso(
      p.progress + ganho >= pedido
        ? `+${ganho} de progresso: o projeto fica pronto em uma ou duas horas!`
        : `+${ganho} de progresso no dia.`,
    )
  }

  return (
    <div className="fu-project">
      <div className="fx-row fu-project-topo">
        <CampoDeTexto
          className="fu-project-nome"
          rotulo="Nome do projeto"
          placeholder="Nome da invenção"
          valor={p.name}
          maxLength={80}
          aoMudar={(name) => mudar({ name })}
        />
        <BotaoRemover nome={p.name || 'Projeto'} onClick={remover} />
      </div>

      {editavel && (
        <label className="fu-marcar">
          <input
            type="checkbox"
            checked={p.manual}
            onChange={(e) => mudar({ manual: e.target.checked })}
          />
          Digitar o custo à mão
        </label>
      )}
      {p.manual ? (
        <div className="fu-num">
          <span className="lb">Custo em materiais (zênites)</span>
          <CampoNumerico
            className="num"
            rotulo="Custo do projeto em zênites"
            valor={p.cost}
            min={0}
            max={99999999}
            aoMudar={(cost) => mudar({ cost })}
          />
        </div>
      ) : (
        <div className="fu-project-tabelas">
          <EscolhaDaTabela
            titulo="Potência"
            tabela={POTENCIAS.map((x) => ({ ...x, rotulo: `${x.nome} (${x.custo} z)` }))}
            valor={p.potency}
            aoMudar={(potency) => mudar({ potency: potency as ProjectDaFicha['potency'] })}
          />
          <EscolhaDaTabela
            titulo="Área"
            tabela={AREAS.map((x) => ({ ...x, rotulo: `${x.nome} (×${x.vezes})` }))}
            valor={p.area}
            aoMudar={(area) => mudar({ area: area as ProjectDaFicha['area'] })}
          />
          <EscolhaDaTabela
            titulo="Uso"
            tabela={USOS.map((x) => ({ ...x, rotulo: `${x.nome} (×${x.vezes})` }))}
            valor={p.use}
            aoMudar={(use) => mudar({ use: use as ProjectDaFicha['use'] })}
          />
        </div>
      )}

      {ingredienteFalta && (
        <div className="fu-project-ingrediente">
          <span className="lb">
            Ingrediente especial
            <DicaInfo texto="Potência média ou maior pede um ingrediente ou material que não se compra: obtê-lo é o foco de uma ou duas sessões. Ele não paga o custo do projeto." />
          </span>
          <CampoDeTexto
            rotulo="Ingrediente especial"
            placeholder="O que o mestre pediu"
            valor={p.ingredient}
            maxLength={120}
            aoMudar={(ingredient) => mudar({ ingredient })}
          />
          <label className="fu-marcar">
            <input
              type="checkbox"
              checked={p.gotIngredient}
              disabled={!editavel}
              onChange={(e) => mudar({ gotIngredient: e.target.checked })}
            />
            Já tenho o ingrediente
          </label>
          {!p.ingredient.trim() && (
            <span className="fx-pq">O mestre ainda precisa dizer qual é o ingrediente.</span>
          )}
        </div>
      )}

      <div className="fu-project-defeito">
        <label className="fu-marcar">
          <input
            type="checkbox"
            checked={p.flaw}
            disabled={!editavel}
            onChange={(e) => mudar({ flaw: e.target.checked })}
          />
          Defeito terrível (−25% do custo)
        </label>
        {p.flaw && (
          <CampoDeTexto
            rotulo="Qual é o defeito"
            placeholder="Precisa de recarga, é pesada, barulhenta, pouco confiável..."
            valor={p.flawText}
            maxLength={120}
            aoMudar={(flawText) => mudar({ flawText })}
          />
        )}
      </div>

      <p className="fu-project-conta m-0 num">
        {p.manual ? (
          <>Custo {zenit(p.cost)}</>
        ) : (
          <>
            {zenit(custoDaTabela(p))} ({POTENCIAS.find((x) => x.id === p.potency)?.nome} ×{' '}
            {AREAS.find((x) => x.id === p.area)?.vezes} × {USOS.find((x) => x.id === p.use)?.vezes})
          </>
        )}
        {p.flaw && <> − 25% = {zenit(total)}</>}
        {abatimento > 0 && <> − Visionário {zenit(abatimento)}</>}
        {' → '}
        <b>{zenit(aPagar)} a pagar</b>
      </p>
      <div className="fx-row fu-project-pagar">
        {p.paid ? (
          <span className="fx-chip">Custo pago</span>
        ) : (
          editavel && (
            <>
              <button
                type="button"
                className="fu-botao"
                disabled={!!motivo}
                title={motivo ?? `Gastar ${zenit(aPagar)} da ficha`}
                onClick={pagar}
              >
                Pagar {zenit(aPagar)}
              </button>
              <button
                type="button"
                className="fu-botao"
                title="Pago com materiais preciosos ou pelo grupo"
                onClick={() => mudar({ paid: true })}
              >
                Marcar como pago
              </button>
            </>
          )
        )}
        {p.paid && editavel && (
          <button type="button" className="fu-botao" onClick={() => mudar({ paid: false })}>
            Desmarcar pagamento
          </button>
        )}
      </div>

      <UsoDeMateriais p={p} aPagar={aPagar} mudar={mudar} setAviso={setAviso} />

      <div className="fu-project-progresso">
        <span className="lb">Progresso</span>
        <b className="num">
          {p.progress} / {pedido}
        </b>
        {pronto && <span className="fx-chip">Pronto!</span>}
        <progress className="fu-project-barra" value={Math.min(p.progress, pedido)} max={pedido} />
      </div>
      {editavel && !pronto && (
        <div className="fu-project-dia">
          <span className="lb">Dia de trabalho</span>
          <div className="fu-project-dia-campos">
            {(
              [
                ['PJs que trabalharam', 'pjs'],
                ['Com Inventor', 'inventores'],
                ['Bônus de Visionário', 'visionary'],
                ['Ajudantes', 'ajudantes'],
              ] as const
            ).map(([rotulo, chave]) => (
              <label key={chave} className="fu-num">
                <span className="lb">{rotulo}</span>
                <CampoNumerico
                  className="num"
                  rotulo={rotulo}
                  valor={diaAtual[chave]}
                  min={0}
                  max={99}
                  aoMudar={(v) => mudarDia({ [chave]: v })}
                />
              </label>
            ))}
          </div>
          <div className="fx-row">
            <button type="button" className="fu-botao" onClick={trabalhar}>
              Somar +{progressoDoDia(diaAtual)} de progresso
            </button>
            <DicaInfo texto="No fim de cada dia, +1 por PJ que trabalhou, +1 a mais por PJ com Inventor, +NP de Visionário de quem tem o poder e +1 por ajudante contratado." />
          </div>
        </div>
      )}
      {editavel && (
        <div className="fu-project-ajudantes fx-row">
          <span className="lb">
            Ajudantes contratados
            <DicaInfo texto="Cada ajudante custa metade do custo total do projeto e gera +1 de progresso por dia, mesmo sem você. Alguns ajudam de graça." />
          </span>
          <CampoNumerico
            className="num"
            rotulo="Ajudantes contratados"
            valor={p.helpers}
            min={0}
            max={99}
            aoMudar={(helpers) => mudar({ helpers })}
          />
          {p.helpers > 0 && (
            <span className="fx-pq">pagamento total: {zenit(pagamentoDosAjudantes(p))}</span>
          )}
        </div>
      )}
      <TextoLongo
        rotulo="Notas do projeto"
        placeholder="O que ela faz, como se opera, que energia usa..."
        valor={p.notes}
        maxLength={1000}
        aoMudar={(notes) => mudar({ notes })}
      />
      {aviso && (
        <p className="fu-uso m-0" role="status">
          {aviso}
        </p>
      )}
    </div>
  )
}

/** Tabela de consulta: o que a potência permite de dano, cura e proteção (p. 136). */
function GuiaDeEfeitos({ nivel }: { nivel: number }) {
  const q = QUANTIDADES_POR_NIVEL.filter((x) => nivel >= Number(x.nivel.replace('+', ''))).at(-1)
  return (
    <details className="fu-guia">
      <summary>Dano, cura e proteção por potência</summary>
      <table className="fu-tabela">
        <thead>
          <tr>
            <th>Potência</th>
            <th>Dano</th>
            <th>Cura</th>
            <th>Proteção</th>
          </tr>
        </thead>
        <tbody>
          {POTENCIA_DE_EFEITO.map((l) => (
            <tr key={l.potencia}>
              <td>{l.potencia}</td>
              <td>{l.dano}</td>
              <td>{l.cura}</td>
              <td>{l.protecao}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {q && (
        <p className="fx-pq m-0">
          No seu nível: Fraco {q.fraco}, Forte {q.forte}, Intenso {q.intenso}. Evite Imunidade a
          dano físico; efeito misto vira dois projetos.
        </p>
      )}
    </details>
  )
}

/**
 * Projects (livro básico, p. 134–139): invenções com custo pela potência, área e uso, ingrediente,
 * defeito e progresso diário. O Tinkerer começa Projects de graça, mas qualquer ficha pode ajudar.
 */
export function Projects() {
  const { dados, mudarDados } = useFu()
  const mudarLista = (mudar: (l: ProjectDaFicha[]) => ProjectDaFicha[]) =>
    mudarDados((d) => ({ projects: mudar(d.projects) }))
  const visionary = nivelDoVisionary(dados)
  return (
    <div className="fu-projects">
      {!fazProjects(dados) && dados.projects.length === 0 && (
        <p className="fx-pq m-0">
          Projetos são do Inventor, mas outros personagens podem ajudar: é só adicionar o projeto do
          grupo e somar o progresso do dia.
        </p>
      )}
      {visionary > 0 && (
        <p className="fx-pq m-0">
          Visionário NP {visionary}: até {zenit(visionary * 100)} do custo saem de graça e +
          {visionary} de progresso por dia.
        </p>
      )}
      <Gadgets />
      <ListaEditavel
        itens={dados.projects}
        aoMudar={mudarLista}
        nome={(p) => p.name}
        vazio={<p className="fx-pq">Nenhum projeto ainda.</p>}
      >
        {(p, { mudar, remover }) => <UmProject p={p} mudar={mudar} remover={remover} />}
      </ListaEditavel>
      {dados.projects.length < MAXIMO_DE_PROJECTS ? (
        <BotaoAdicionar onClick={() => mudarLista((l) => [...l, projectVazio()])}>
          Adicionar projeto
        </BotaoAdicionar>
      ) : (
        <span className="fx-pq">Já são {MAXIMO_DE_PROJECTS} projetos, o máximo.</span>
      )}
      <GuiaDeEfeitos nivel={dados.level} />
    </div>
  )
}
