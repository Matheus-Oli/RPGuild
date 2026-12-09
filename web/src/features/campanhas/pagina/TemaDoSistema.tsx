import { useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { DicaInfo } from '@/features/fichas/componentes/DicaInfo'
import {
  chaveDasMinhasPreferencias,
  mudarMinhasPreferencias,
  useMinhasPreferencias,
  type DetalheDaCampanha,
} from '@/lib/api/campanhas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { sistemaTemTema } from '@/lib/temaDoSistema'
import { siglaDoSistema } from '../textos'

/**
 * APARÊNCIA (mestre e jogador): liga ou desliga o visual do sistema só para quem mexe. Salva na hora.
 * Não aparece em sistema sem tema próprio (o D&D já usa o tema do site).
 */
export function TemaDoSistema({ detalhe }: { detalhe: DetalheDaCampanha }) {
  const queryClient = useQueryClient()
  const rotuloId = useId()
  const comTema = sistemaTemTema(detalhe.system.slug)
  const preferencias = useMinhasPreferencias(detalhe.id, comTema)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  if (!comTema) return null
  const ligado = preferencias.data?.useSystemTheme ?? true

  const alternar = async () => {
    setSalvando(true)
    setErro(null)
    try {
      const novas = await mudarMinhasPreferencias(detalhe.id, { useSystemTheme: !ligado })
      queryClient.setQueryData(chaveDasMinhasPreferencias(detalhe.id), novas)
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="cartao flex flex-col gap-1 p-6 max-lg:p-[18px]">
      <span className="text-xs font-semibold tracking-[0.16em] text-muted-foreground">
        APARÊNCIA
      </span>
      <div className="cf-regra">
        <span className="cf-regra-texto" id={rotuloId}>
          Usar o visual de {siglaDoSistema(detalhe.system)}
          <DicaInfo texto="Muda as cores e as letras da campanha, das fichas e dos documentos para o clima do sistema. Vale só para você; os outros escolhem o deles. Desligado, fica o visual padrão do site." />
        </span>
        <button
          type="button"
          role="switch"
          className="cf-chave"
          aria-checked={ligado}
          aria-labelledby={rotuloId}
          disabled={salvando || preferencias.isPending}
          onClick={() => void alternar()}
        />
      </div>
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
    </div>
  )
}
