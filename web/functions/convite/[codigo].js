// A prévia do link de convite no WhatsApp, Discord etc.: esses robôs não rodam JavaScript, então as tags saem prontas
// daqui, em cima da mesma casca (app.html) das outras telas. Para quem abre o site nada muda.

// O robô desiste rápido e quem abre o link está esperando: sem resposta da API, vai o convite sem nomes.
const ESPERA_MS = 2000

const SEM_NOMES = {
  titulo: 'Você recebeu um convite no RPGuild',
  descricao: 'Abra o link para ver quem convidou você e aceitar.',
}

const INVALIDO = {
  titulo: 'Este convite não vale mais',
  descricao: 'O link venceu ou foi desativado. Peça um novo para quem convidou você.',
}

async function mensagemDoConvite(codigo, env) {
  if (!env.API_ORIGIN || !/^[A-Za-z0-9]{1,40}$/.test(codigo)) return SEM_NOMES
  try {
    const resposta = await fetch(new URL(`/api/invite-links/${codigo}/preview`, env.API_ORIGIN), {
      signal: AbortSignal.timeout(ESPERA_MS),
    })
    const dados = await resposta.json()
    // Só o 404 do próprio convite; o de uma API ainda sem este endpoint não diz que o link venceu.
    if (resposta.status === 404 && dados.title === 'Link inválido') return INVALIDO
    if (!resposta.ok) return SEM_NOMES

    if (dados.type === 'campaign') {
      return {
        titulo: `${dados.name} convidou você para a campanha ${dados.campaignName}`,
        descricao: 'Abra o link para entrar na mesa pelo RPGuild.',
        imagem: dados.imageUrl,
        alt: `Imagem da campanha ${dados.campaignName}`,
      }
    }
    return {
      titulo: `${dados.name} enviou um convite de amizade para você`,
      descricao: 'Abra o link para aceitar e jogar nas mesmas mesas pelo RPGuild.',
      imagem: dados.imageUrl,
      alt: `Foto de ${dados.name}`,
      quadrada: true,
    }
  } catch {
    return SEM_NOMES
  }
}

export async function onRequestGet({ request, env, params }) {
  const url = new URL(request.url)
  const [casca, convite] = await Promise.all([
    env.ASSETS.fetch(new URL('/app', url)),
    mensagemDoConvite(params.codigo, env),
  ])

  const { titulo, descricao, imagem } = convite
  const conteudo = (valor) => ({ element: (e) => void e.setAttribute('content', valor) })
  const remover = { element: (e) => void e.remove() }

  const html = new HTMLRewriter()
    .on('title', { element: (e) => void e.setInnerContent(titulo) })
    .on('meta[name="description"]', conteudo(descricao))
    .on('meta[property="og:title"]', conteudo(titulo))
    .on('meta[property="og:description"]', conteudo(descricao))
    .on('meta[property="og:url"]', conteudo(url.origin + url.pathname))
    .on('link[rel="canonical"]', remover)
    .on('meta[property="og:image"]', conteudo(imagem ?? `${url.origin}/img/og-convite.jpg`))
    .on(
      'meta[property="og:image:alt"]',
      conteudo(imagem ? convite.alt : 'Brasão do RPGuild e o texto: Você recebeu um convite.'),
    )
  if (imagem) {
    // O tamanho das imagens enviadas varia: quem mostra a prévia mede.
    html.on('meta[property="og:image:width"]', remover)
    html.on('meta[property="og:image:height"]', remover)
    // A foto é quadrada: vai pequena, ao lado do texto.
    if (convite.quadrada) html.on('meta[name="twitter:card"]', conteudo('summary'))
  }

  const resposta = html.transform(casca)
  const headers = new Headers(resposta.headers)
  // O ETag é o da casca, igual para todos os convites.
  headers.delete('ETag')
  headers.set('Cache-Control', 'no-cache')
  return new Response(resposta.body, { status: resposta.status, headers })
}
