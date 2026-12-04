// Repassa a requisição do Pages para a API (API_ORIGIN, ex.: https://rpguild.duckdns.org).
// O navegador só fala com o endereço do site, então o cookie do refresh token é first-party.
// Método, corpo, cookies e Set-Cookie passam como vieram; o upgrade de WebSocket (SignalR) também.

export async function repassar(request, env) {
  if (!env.API_ORIGIN) {
    return new Response('API_ORIGIN não configurada no Cloudflare Pages.', { status: 502 })
  }

  const entrada = new URL(request.url)
  const destino = new URL(entrada.pathname + entrada.search, env.API_ORIGIN)

  const headers = new Headers(request.headers)
  // Um só IP, o real do cliente: o Caddy confia neste cabeçalho porque a conexão vem da Cloudflare.
  const ip = request.headers.get('CF-Connecting-IP')
  if (ip) headers.set('X-Forwarded-For', ip)
  else headers.delete('X-Forwarded-For')
  headers.set('X-Forwarded-Proto', entrada.protocol.replace(':', ''))
  headers.set('X-Forwarded-Host', entrada.host)

  const resposta = await fetch(
    new Request(destino, {
      method: request.method,
      headers,
      body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
      // Redirecionamentos voltam para o navegador, que é quem decide segui-los.
      redirect: 'manual',
    }),
  )

  // WebSocket aceito pela API: devolve a resposta 101 com o socket, sem mexer.
  if (resposta.status === 101) return resposta

  // Copiar a resposta preserva todos os Set-Cookie.
  return new Response(resposta.body, resposta)
}
