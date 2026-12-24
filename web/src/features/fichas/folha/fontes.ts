import cinzel from '@fontsource/cinzel/files/cinzel-latin-400-normal.woff?url'
import cinzelNegrito from '@fontsource/cinzel/files/cinzel-latin-700-normal.woff?url'
import garamond from '@fontsource/eb-garamond/files/eb-garamond-latin-400-normal.woff?url'
import garamondNegrito from '@fontsource/eb-garamond/files/eb-garamond-latin-700-normal.woff?url'
import fell from '@fontsource/im-fell-english-sc/files/im-fell-english-sc-latin-400-normal.woff?url'
import estreita from '@fontsource/pt-sans-narrow/files/pt-sans-narrow-latin-400-normal.woff?url'
import estreitaNegrito from '@fontsource/pt-sans-narrow/files/pt-sans-narrow-latin-700-normal.woff?url'
import maquina from '@fontsource/special-elite/files/special-elite-latin-400-normal.woff?url'
import dejavu from 'dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url'
import dejavuNegrito from 'dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url'

/** As letras das folhas (normal e negrito). A DejaVu entra sozinha no que as outras não têm. */
const ARQUIVOS = {
  Garamond: [garamond, garamondNegrito],
  Cinzel: [cinzel, cinzelNegrito],
  Estreita: [estreita, estreitaNegrito],
  Maquina: [maquina, maquina],
  Fell: [fell, fell],
  DejaVu: [dejavu, dejavuNegrito],
} as const

export type Letra = keyof typeof ARQUIVOS

const endereco = (caminho: string) => new URL(caminho, window.location.href).href

/** O nome no navegador, para não trocar as letras do site. */
const nomeNaTela = (letra: Letra) => `Folha ${letra}`

let carregadas: Promise<unknown> | null = null

/** Carrega as letras no navegador: é com elas que o texto é medido. */
export function carregarLetras(): Promise<unknown> {
  carregadas ??= Promise.all(
    (Object.keys(ARQUIVOS) as Letra[]).flatMap((letra) =>
      ARQUIVOS[letra].map(async (arquivo, i) => {
        const fonte = new FontFace(nomeNaTela(letra), `url(${endereco(arquivo)})`, {
          weight: i ? '700' : '400',
        })
        document.fonts.add(await fonte.load())
      }),
    ),
  ).catch((erro: unknown) => {
    carregadas = null
    throw erro
  })
  return carregadas
}

/** As letras no formato do pdfmake. */
export const letrasDoPdf = () =>
  Object.fromEntries(
    Object.entries(ARQUIVOS).map(([letra, [normal, negrito]]) => [
      letra,
      {
        normal: endereco(normal),
        italics: endereco(normal),
        bold: endereco(negrito),
        bolditalics: endereco(negrito),
      },
    ]),
  )

let tela: CanvasRenderingContext2D | null = null

/** A largura de um texto de uma letra só. Mede grande e divide, para não arredondar. */
export function medir(texto: string, letra: Letra, tamanho: number, negrito: boolean): number {
  tela ??= document.createElement('canvas').getContext('2d')!
  tela.font = `${negrito ? 700 : 400} 100px "${nomeNaTela(letra)}"`
  return (tela.measureText(texto).width * tamanho) / 100
}
