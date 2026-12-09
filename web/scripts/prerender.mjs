/**
 * Depois do `vite build`: gera o HTML estático das páginas públicas (Início, Cadastro, Créditos,
 * Termos, Privacidade), o sitemap.xml, a casca das telas logadas (app.html) e o 404.html.
 * Buscadores e prévias de link (WhatsApp, Discord) passam a ver o conteúdo sem rodar JavaScript.
 * No navegador o React desenha a página por cima, então nada muda para quem usa o site.
 */
import { readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const web = fileURLToPath(new URL('..', import.meta.url))
const dist = `${web}dist/`
const { render, PAGINAS_PUBLICAS, SITE_URL, tituloCompleto } = await import(
  `${web}dist-ssr/prerender.js`
)

const casca = await readFile(`${dist}index.html`, 'utf8')
if (!casca.includes('<!--prerender-->'))
  throw new Error('index.html sem o marcador <!--prerender-->')

const escapar = (s) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function trocar(html, re, novo) {
  if (!re.test(html)) throw new Error(`Não achei ${re} no index.html`)
  return html.replace(re, novo)
}

function pagina({ titulo, descricao, url, indexar, corpo }) {
  let html = casca
  html = trocar(html, /<title>[^<]*<\/title>/, `<title>${escapar(titulo)}</title>`)
  html = trocar(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapar(descricao)}" />`,
  )
  html = trocar(
    html,
    /<meta name="robots" content="[^"]*" \/>/,
    `<meta name="robots" content="${indexar ? 'index, follow' : 'noindex, follow'}" />`,
  )
  html = trocar(
    html,
    /<link rel="canonical" href="[^"]*" \/>/,
    `<link rel="canonical" href="${url}" />`,
  )
  html = trocar(
    html,
    /<meta property="og:title" content="[^"]*" \/>/,
    `<meta property="og:title" content="${escapar(titulo)}" />`,
  )
  html = trocar(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escapar(descricao)}" />`,
  )
  html = trocar(
    html,
    /<meta property="og:url" content="[^"]*" \/>/,
    `<meta property="og:url" content="${url}" />`,
  )
  return html.replace('<!--prerender-->', corpo)
}

const urls = []
for (const [caminho, seo] of Object.entries(PAGINAS_PUBLICAS)) {
  const url = SITE_URL + caminho
  const html = pagina({
    titulo: tituloCompleto(seo),
    descricao: seo.descricao,
    url,
    indexar: seo.indexar,
    corpo: render(caminho),
  })
  // Cloudflare Pages serve /termos a partir de termos.html
  const arquivo = caminho === '/' ? 'index.html' : `${caminho.slice(1)}.html`
  await writeFile(`${dist}${arquivo}`, html)
  if (seo.indexar) urls.push(url)
  console.log(`prerender: ${caminho} -> ${arquivo}`)
}

// Telas logadas e de conta: casca vazia, sem indexar (o _redirects manda as rotas delas para cá).
const semIndexar = { descricao: PAGINAS_PUBLICAS['/'].descricao, indexar: false, corpo: '' }
await writeFile(
  `${dist}app.html`,
  pagina({ ...semIndexar, titulo: 'RPGuild', url: `${SITE_URL}/` }),
)
// Qualquer caminho que não existe: o Pages responde 404 de verdade com esta página (o React mostra
// "Página não encontrada"). Ter um 404.html desliga o fallback automático de SPA do Pages.
await writeFile(
  `${dist}404.html`,
  pagina({ ...semIndexar, titulo: 'Página não encontrada | RPGuild', url: `${SITE_URL}/` }),
)

const hoje = new Date().toISOString().slice(0, 10)
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${hoje}</lastmod></url>`).join('\n')}
</urlset>
`
await writeFile(`${dist}sitemap.xml`, sitemap)
console.log(`prerender: sitemap.xml com ${urls.length} páginas`)

await rm(`${web}dist-ssr`, { recursive: true, force: true })
