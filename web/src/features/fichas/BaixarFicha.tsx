import { MenuBaixar } from '@/features/documentos/arquivos/MenuBaixar'
import { secao, textoLivre } from '@/features/documentos/arquivos/montar'
import type { OpcoesDeRegras } from '@/lib/api/campanhas'
import type { Ficha } from '@/lib/api/fichas'
import type { QualquerSistema } from './sistemas/registro'

const semCatalogo = () => undefined

interface BaixarFichaProps {
  ficha: Pick<Ficha, 'name' | 'portraitUrl' | 'notes'> & { owner: { name: string } }
  def: QualquerSistema
  dados: unknown
  regras: OpcoesDeRegras
}

/** "Baixar" da ficha: vira um documento e sai nos mesmos formatos. Só leitura, sem importar. */
export function BaixarFicha({ ficha, def, dados, regras }: BaixarFichaProps) {
  const catalogo = (def.useCatalogo ?? semCatalogo)(dados)
  const { paraBaixar, folha } = def
  if (!paraBaixar) return null
  const notas = typeof ficha.notes.text === 'string' ? ficha.notes.text : ''
  return (
    <MenuBaixar
      tour="ficha-baixar"
      gerarPdf={
        folha &&
        (async () => {
          const [{ folhaEmPdf }, desenhar] = await Promise.all([
            import('./folha/folhaEmPdf'),
            folha(),
          ])
          return folhaEmPdf(desenhar, dados, {
            nome: ficha.name,
            jogador: ficha.owner.name,
            retratoUrl: ficha.portraitUrl,
            anotacoes: notas,
            catalogo,
            regras,
          })
        })
      }
      ler={() => ({
        titulo: ficha.name,
        conteudo: {
          type: 'doc',
          content: [
            ...paraBaixar(dados, { catalogo, regras }),
            ...secao('Anotações', textoLivre(notas)),
          ],
        },
      })}
    />
  )
}
