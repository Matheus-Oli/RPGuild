import { Bookmark } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  salvarItem,
  tirarDosSalvos,
  useRecarregarOficina,
  type ItemDaOficina,
} from '@/lib/api/oficina'
import { avisar } from '@/lib/avisos'

/** O único botão de quem vê a criação de outra pessoa: salvar é também o "gostei". */
export function BotaoSalvar({ item }: { item: ItemDaOficina }) {
  const recarregar = useRecarregarOficina()
  const [enviando, setEnviando] = useState(false)
  const salva = item.saveId !== null

  const alternar = async () => {
    setEnviando(true)
    try {
      if (item.saveId) await tirarDosSalvos(item.saveId)
      else {
        await salvarItem(item.code)
        avisar(`${item.name} está nas suas salvas.`)
      }
      await recarregar()
    } catch (e) {
      avisar(mensagemDoErro(e), 'erro')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Button
      type="button"
      size="linha"
      aria-pressed={salva}
      aria-label={`${salva ? 'Tirar das salvas' : 'Salvar'}: ${item.name} (${item.saves})`}
      disabled={enviando}
      onClick={() => void alternar()}
    >
      <Bookmark
        aria-hidden="true"
        size={15}
        strokeWidth={1.8}
        fill={salva ? 'currentColor' : 'none'}
      />
      {salva ? 'SALVA' : 'SALVAR'}
      <span className="num">{item.saves}</span>
    </Button>
  )
}

/** Quantas pessoas salvaram, para o autor. */
export function Salvamentos({ n }: { n: number }) {
  return (
    <span className="hb-estado" title="Quantas pessoas salvaram">
      <Bookmark aria-hidden="true" size={15} strokeWidth={1.8} />
      {n === 1 ? '1 pessoa salvou' : `${n} pessoas salvaram`}
    </span>
  )
}
