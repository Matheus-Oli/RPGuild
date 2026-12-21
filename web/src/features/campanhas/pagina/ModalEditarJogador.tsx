import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario, Entrada } from '@/components/comum/Campos'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { chaveDaFicha, remendarFicha, type Ficha } from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { avisar } from '@/lib/avisos'
import { lerDados as lerDnd } from '@/features/fichas/sistemas/dnd2024/dados'
import { calculos } from '@/features/fichas/sistemas/dnd2024/calculos'
import { lerDados as lerCoc } from '@/features/fichas/sistemas/coc/dados'
import { pmAtual, pvAtual, sanidadeAtual } from '@/features/fichas/sistemas/coc/regras'
import { lerDados as lerFu } from '@/features/fichas/sistemas/fu/dados'
import { atualDa, definir, NIVEL_MAXIMO } from '@/features/fichas/sistemas/fu/regras'

/** Um campo da janela: o rótulo, o valor de agora e se é número (o resto é texto livre). */
interface Campo {
  chave: string
  rotulo: string
  valor: string
  numero?: { min: number; max: number }
  /** Grupo visual ("Pontos", "Dinheiro"). */
  grupo: string
}

type Valores = Record<string, string>

/**
 * Os campos que o mestre edita em cada sistema e como cada um vira o remendo da ficha. Tem que bater
 * com a lista da API (`CamposDoMestre`): PV, nível, XP e dinheiro.
 */
function camposDoSistema(sistema: string, ficha: Ficha) {
  if (sistema === 'dnd2024') {
    const d = lerDnd(ficha.data)
    const campos: Campo[] = [
      {
        chave: 'hp',
        rotulo: 'PV atual',
        valor: String(d.hp.current),
        grupo: 'Pontos de Vida',
        numero: { min: 0, max: 9999 },
      },
      {
        chave: 'temp',
        rotulo: 'PV temporários',
        valor: String(d.hp.temp),
        grupo: 'Pontos de Vida',
        numero: { min: 0, max: 9999 },
      },
      {
        chave: 'xp',
        rotulo: 'XP',
        valor: String(d.identity.xp ?? 0),
        grupo: 'Nível e XP',
        numero: { min: 0, max: 9999999 },
      },
      {
        chave: 'cp',
        rotulo: 'Cobre (PC)',
        valor: String(d.coins.cp),
        grupo: 'Dinheiro',
        numero: { min: 0, max: 9999999 },
      },
      {
        chave: 'sp',
        rotulo: 'Prata (PP)',
        valor: String(d.coins.sp),
        grupo: 'Dinheiro',
        numero: { min: 0, max: 9999999 },
      },
      {
        chave: 'ep',
        rotulo: 'Electro (PE)',
        valor: String(d.coins.ep),
        grupo: 'Dinheiro',
        numero: { min: 0, max: 9999999 },
      },
      {
        chave: 'gp',
        rotulo: 'Ouro (PO)',
        valor: String(d.coins.gp),
        grupo: 'Dinheiro',
        numero: { min: 0, max: 9999999 },
      },
      {
        chave: 'pp',
        rotulo: 'Platina (PL)',
        valor: String(d.coins.pp),
        grupo: 'Dinheiro',
        numero: { min: 0, max: 9999999 },
      },
    ]
    const remendo = (v: Valores, n: (k: string) => number) => ({
      hp: { current: n('hp'), temp: n('temp') },
      identity: { xp: n('xp') },
      coins: {
        cp: n('cp'),
        sp: n('sp'),
        ep: n('ep'),
        gp: n('gp'),
        pp: n('pp'),
        // Mexeu na moeda opcional: ela aparece na ficha.
        ...(n('ep') !== d.coins.ep && n('ep') > 0 ? { showEp: true } : {}),
        ...(n('pp') !== d.coins.pp && n('pp') > 0 ? { showPp: true } : {}),
      },
      ...(v.liberar === '1' ? { levelUpsGranted: Math.min(19, d.levelUpsGranted + 1) } : {}),
    })
    const nivel = calculos.nivelTotal(d)
    return {
      campos,
      remendo,
      nivel: {
        texto: `Nível ${nivel}${
          d.levelUpsGranted === 1
            ? ' · 1 subida liberada, esperando o jogador'
            : d.levelUpsGranted > 1
              ? ` · ${d.levelUpsGranted} subidas liberadas, esperando o jogador`
              : ''
        }`,
        podeLiberar: nivel + d.levelUpsGranted < 20 && !!d.identity.classes[0]?.ref,
      },
    }
  }
  if (sistema === 'coc') {
    const d = lerCoc(ficha.data)
    const campos: Campo[] = [
      {
        chave: 'hp',
        rotulo: 'PV',
        valor: String(pvAtual(d)),
        grupo: 'Pontos',
        numero: { min: 0, max: 999 },
      },
      {
        chave: 'mp',
        rotulo: 'PM',
        valor: String(pmAtual(d)),
        grupo: 'Pontos',
        numero: { min: 0, max: 999 },
      },
      {
        chave: 'san',
        rotulo: 'Sanidade',
        valor: String(sanidadeAtual(d)),
        grupo: 'Pontos',
        numero: { min: 0, max: 99 },
      },
      {
        chave: 'luck',
        rotulo: 'Sorte',
        valor: String(d.luck.current),
        grupo: 'Pontos',
        numero: { min: 0, max: 99 },
      },
      { chave: 'cash', rotulo: 'Dinheiro', valor: d.finances.cash, grupo: 'Dinheiro' },
      { chave: 'assets', rotulo: 'Patrimônio', valor: d.finances.assets, grupo: 'Dinheiro' },
      {
        chave: 'spendingLevel',
        rotulo: 'Nível de gastos',
        valor: d.finances.spendingLevel,
        grupo: 'Dinheiro',
      },
    ]
    const remendo = (v: Valores, n: (k: string) => number) => ({
      hp: { current: n('hp') },
      magic: { current: n('mp') },
      sanity: { current: n('san') },
      luck: { current: n('luck') },
      finances: {
        cash: v.cash.slice(0, 80),
        assets: v.assets.slice(0, 80),
        spendingLevel: v.spendingLevel.slice(0, 80),
      },
    })
    return { campos, remendo, nivel: null }
  }
  if (sistema === 'fu') {
    const d = lerFu(ficha.data)
    const campos: Campo[] = [
      {
        chave: 'hp',
        rotulo: 'PV',
        valor: String(atualDa(d, 'hp')),
        grupo: 'Pontos',
        numero: { min: 0, max: 99999 },
      },
      {
        chave: 'mp',
        rotulo: 'PM',
        valor: String(atualDa(d, 'mp')),
        grupo: 'Pontos',
        numero: { min: 0, max: 99999 },
      },
      {
        chave: 'ip',
        rotulo: 'PI',
        valor: String(atualDa(d, 'ip')),
        grupo: 'Pontos',
        numero: { min: 0, max: 99999 },
      },
      {
        chave: 'level',
        rotulo: 'Nível',
        valor: String(d.level),
        grupo: 'Nível e EXP',
        numero: { min: 5, max: NIVEL_MAXIMO },
      },
      {
        chave: 'exp',
        rotulo: 'EXP',
        valor: String(d.exp),
        grupo: 'Nível e EXP',
        numero: { min: 0, max: 99999 },
      },
      {
        chave: 'zenit',
        rotulo: 'Zênites',
        valor: String(d.inventory.zenit),
        grupo: 'Dinheiro',
        numero: { min: 0, max: 99999999 },
      },
    ]
    const remendo = (_v: Valores, n: (k: string) => number) => {
      // O nível muda os máximos: os pontos são gravados pela regra da ficha (o cheio vira null).
      const comNivel = { ...d, level: n('level') }
      return {
        level: n('level'),
        exp: n('exp'),
        inventory: { zenit: n('zenit') },
        ...definir(comNivel, 'hp', n('hp')),
        ...definir(comNivel, 'mp', n('mp')),
        ...definir(comNivel, 'ip', n('ip')),
      }
    }
    return { campos, remendo, nivel: null }
  }
  return null
}

/** Só as chaves que mudaram (o remendo mínimo, que a API confere contra a lista do mestre). */
function soOQueMudou(novo: Record<string, unknown>, velho: Record<string, unknown>) {
  const saida: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(novo)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const dentro = soOQueMudou(
        v as Record<string, unknown>,
        (velho[k] && typeof velho[k] === 'object' ? velho[k] : {}) as Record<string, unknown>,
      )
      if (Object.keys(dentro).length) saida[k] = dentro
    } else if (v !== velho[k]) saida[k] = v
  }
  return saida
}

/**
 * EDITAR, no painel do jogador (só o mestre): PV, nível, XP e dinheiro da ficha mais recente dele.
 * No D&D o nível não muda direto: o mestre libera a subida e o jogador sobe pelo assistente.
 */
export function ModalEditarJogador({
  aberto,
  onFechar,
  ficha,
  sistema,
}: {
  aberto: boolean
  onFechar: () => void
  ficha: Ficha
  sistema: string
}) {
  return (
    <Modal aberto={aberto} onFechar={onFechar} rotuloId="ej-titulo" className="max-w-[560px]">
      {aberto && <Conteudo onFechar={onFechar} ficha={ficha} sistema={sistema} />}
    </Modal>
  )
}

function Conteudo({
  onFechar,
  ficha,
  sistema,
}: {
  onFechar: () => void
  ficha: Ficha
  sistema: string
}) {
  const queryClient = useQueryClient()
  const def = camposDoSistema(sistema, ficha)
  const [valores, setValores] = useState<Valores>(() =>
    Object.fromEntries((def?.campos ?? []).map((c) => [c.chave, c.valor])),
  )
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  if (!def) return null

  const numeroDe = (v: Valores) => (chave: string) => {
    const c = def.campos.find((x) => x.chave === chave)!
    const n = Number.parseInt((v[chave] ?? '').replace(/\D/g, ''), 10)
    const lim = c.numero ?? { min: 0, max: 0 }
    return Number.isFinite(n) ? Math.max(lim.min, Math.min(lim.max, n)) : Number(c.valor)
  }

  const salvar = async () => {
    setErro(null)
    // Compara com o remendo dos valores de antes: só vai o que o mestre mudou (e o "cheio" continua
    // sem número, como a ficha grava).
    const antes = Object.fromEntries(def.campos.map((c) => [c.chave, c.valor]))
    const remendo = soOQueMudou(
      def.remendo(valores, numeroDe(valores)),
      def.remendo(antes, numeroDe(antes)),
    )
    if (!Object.keys(remendo).length) {
      onFechar()
      return
    }
    setEnviando(true)
    try {
      const atualizada = await remendarFicha(ficha.id, { data: remendo })
      queryClient.setQueryData(chaveDaFicha(ficha.id), atualizada)
      avisar(`Ficha de ${ficha.name} atualizada.`)
      onFechar()
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setEnviando(false)
    }
  }

  const grupos = [...new Set(def.campos.map((c) => c.grupo))]
  return (
    <AreaDeRolagem>
      <div className="relative flex flex-col gap-4 p-7 max-lg:p-5">
        <FecharModal onClick={onFechar} className="top-4 right-4" />
        <h2 id="ej-titulo" className="m-0 pr-9 font-cinzel text-[21px] leading-7 font-bold">
          Editar {ficha.name}
        </h2>
        <p className="m-0 text-sm text-muted-foreground">
          O jogador vê a mudança na ficha na hora. O resto da ficha continua só com ele.
        </p>
        {grupos.map((g) => (
          <fieldset key={g} className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-1 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              {g}
            </legend>
            <div className="flex flex-wrap gap-3">
              {def.campos
                .filter((c) => c.grupo === g)
                .map((c) => (
                  <label key={c.chave} className="flex flex-col gap-1">
                    <span className="text-sm text-muted-foreground">{c.rotulo}</span>
                    <Entrada
                      className={c.numero ? 'w-24 tabular-nums' : 'w-44'}
                      inputMode={c.numero ? 'numeric' : undefined}
                      maxLength={c.numero ? 9 : 80}
                      value={valores[c.chave] ?? ''}
                      onChange={(e) => setValores((v) => ({ ...v, [c.chave]: e.target.value }))}
                    />
                  </label>
                ))}
            </div>
            {g === 'Nível e XP' && def.nivel && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm">{def.nivel.texto}</span>
                {def.nivel.podeLiberar && (
                  <button
                    type="button"
                    className="bj-chip"
                    aria-pressed={valores.liberar === '1'}
                    onClick={() =>
                      setValores((v) => ({ ...v, liberar: v.liberar === '1' ? '' : '1' }))
                    }
                  >
                    Liberar subida de nível
                  </button>
                )}
              </div>
            )}
          </fieldset>
        ))}
        {sistema === 'dnd2024' && (
          <p className="m-0 text-sm text-muted-foreground">
            No D&D o nível sobe pelo assistente da ficha. Liberando a subida, o jogador vê o aviso
            ao lado do botão &quot;Subir de nível&quot;.
          </p>
        )}
        {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
        <div className="mt-1 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
          <Button type="button" variant="perigo" onClick={onFechar} disabled={enviando}>
            CANCELAR
          </Button>
          <Button type="button" onClick={() => void salvar()} disabled={enviando}>
            {enviando ? 'SALVANDO…' : 'SALVAR'}
          </Button>
        </div>
      </div>
    </AreaDeRolagem>
  )
}
