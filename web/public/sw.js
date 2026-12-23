// Os avisos no aparelho (Web Push). Este arquivo só mostra o aviso e abre a página certa no toque: não guarda nada em
// cache nem mexe nas requisições do site. O conteúdo vem de EnvioDeWebPush.cs: { title, body, url, tag }.

self.addEventListener('push', (evento) => {
  const { title, body, url, tag } = evento.data.json()
  evento.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      renotify: true,
      lang: 'pt-BR',
      icon: '/img/icone-192.png',
      badge: '/img/icone-do-aviso.png',
      data: { url },
    }),
  )
})

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const { url } = evento.notification.data
  evento.waitUntil(
    (async () => {
      const abas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const aba = abas.find((a) => a.focused) ?? abas[0]
      if (!aba) {
        await self.clients.openWindow(url)
        return
      }
      // A própria página troca de rota (src/lib/avisosNoAparelho.ts): recarregar perderia o que não foi salvo.
      aba.postMessage({ abrir: url })
      await aba.focus().catch(() => undefined)
    })(),
  )
})
