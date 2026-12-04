import { repassar } from '../_lib/proxy.js'

export const onRequest = ({ request, env }) => repassar(request, env)
