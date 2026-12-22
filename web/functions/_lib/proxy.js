// Repassa a requisição do Pages para a API (API_ORIGIN, ex.: https://rpguild.duckdns.org).
// O navegador só fala com o endereço do site, então o cookie do refresh token é first-party.
// Método, corpo, cookies e Set-Cookie passam como vieram; o upgrade de WebSocket (SignalR) também.

// A API está fora do ar: a Cloudflare não conectou (52x) ou o Caddy está no ar sem ela (502 e 504).
const FORA_DO_AR = [502, 504, 520, 521, 522, 523, 524, 525, 526, 530]

// No lugar da página de erro em inglês. O site reconhece o 502 (src/lib/servidor.ts) e mostra o aviso.
function respostaForaDoAr() {
  return Response.json(
    {
      status: 502,
      code: 'server_unavailable',
      title: 'Servidor fora do ar',
      detail: 'O servidor está fora do ar ou reiniciando. Tente de novo daqui a pouco.',
    },
    {
      status: 502,
      headers: { 'Content-Type': 'application/problem+json', 'Cache-Control': 'no-store' },
    },
  )
}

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

  let resposta
  try {
    resposta = await fetch(
      new Request(destino, {
        method: request.method,
        headers,
        body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
        // Redirecionamentos voltam para o navegador, que é quem decide segui-los.
        redirect: 'manual',
      }),
    )
  } catch {
    return respostaForaDoAr()
  }
  if (FORA_DO_AR.includes(resposta.status)) return respostaForaDoAr()

  // WebSocket aceito pela API: devolve a resposta 101 com o socket, sem mexer.
  if (resposta.status === 101) return resposta

  // Copiar a resposta preserva todos os Set-Cookie.
  return new Response(resposta.body, resposta)
}
