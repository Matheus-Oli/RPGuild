import { Link } from 'react-router'
import { Pagina } from '@/components/comum/Pagina'
import { EmailDeContato, ULTIMA_ATUALIZACAO } from './comum'

/** Política de Privacidade (LGPD), pública. */
export function PrivacidadePage() {
  return (
    <Pagina>
      <article className="legal">
        <h1>Política de Privacidade</h1>
        <p className="legal-data">Última atualização: {ULTIMA_ATUALIZACAO}</p>

        <p>
          Esta página explica quais dados o RPGuild guarda, para que eles servem e o que você pode
          pedir sobre eles, de acordo com a Lei Geral de Proteção de Dados (LGPD, Lei nº
          13.709/2018). Dúvidas ou pedidos: <EmailDeContato />.
        </p>

        <h2>Que dados guardamos</h2>
        <ul>
          <li>
            <strong>Conta:</strong> nome, nick e e-mail e, se você preencher, o texto sobre você,
            como costuma jogar e seus sistemas favoritos.
          </li>
          <li>
            <strong>Senha:</strong> guardada só como hash (uma versão embaralhada que não dá para
            reverter). Ninguém, nem a equipe do RPGuild, consegue ver a sua senha.
          </li>
          <li>
            <strong>Imagens que você envia:</strong> avatar, capas e banners de campanha, retratos
            de personagem, mapas, imagens dentro de documentos e fotos das mensagens.
          </li>
          <li>
            <strong>Conteúdo que você cria:</strong> campanhas, fichas, documentos, sessões da
            agenda, rolagens de dados, amizades e as suas preferências (como a cor dos dados).
          </li>
          <li>
            <strong>Mensagens privadas:</strong> o que você escreve e as fotos que manda nas
            conversas com amigos e nos grupos. Elas são apagadas do servidor depois de um ano, e
            você pode apagar as suas antes disso.
          </li>
          <li>
            <strong>Denúncias da oficina:</strong> quem denunciou, o motivo e o que foi escrito,
            além da decisão da administração e da contestação do autor.
          </li>
          <li>
            <strong>Suspensões e banimentos:</strong> o motivo, a data e o prazo, se a sua conta for
            suspensa ou banida.
          </li>
          <li>
            <strong>Avisos no aparelho:</strong> se você ligar os avisos neste aparelho, guardamos o
            endereço que o seu navegador cria para recebê-los. O aviso passa pelo serviço do
            navegador (Google, Apple, Mozilla ou Microsoft) criptografado, e só o seu aparelho
            consegue ler. Ao desligar os avisos ou sair da conta, o endereço é apagado.
          </li>
        </ul>
        <p>
          Usamos esses dados só para o RPGuild funcionar: entrar na conta, mostrar as suas mesas,
          avisar das sessões e mandar os e-mails da conta (confirmação de e-mail, redefinição de
          senha e lembretes).
        </p>

        <h2>Login com Google</h2>
        <p>
          Se você escolher &quot;Continuar com Google&quot;, recebemos do Google o seu nome, o seu
          e-mail e o identificador da sua conta Google. Usamos isso só para criar a sua conta ou
          entrar nela. Não acessamos mais nada da sua conta Google: nem contatos, nem arquivos, nem
          agenda.
        </p>

        <h2>Cookies</h2>
        <p>
          Usamos um único cookie, de sessão, para manter você conectado. Ele é HttpOnly (o código
          das páginas não consegue lê-lo) e só serve para renovar o login. Não usamos cookies de
          anúncio nem de rastreamento.
        </p>

        <h2>Vídeos do YouTube</h2>
        <p>
          O mestre pode tocar músicas do YouTube para a mesa. Quando uma delas toca (ou quando o
          mestre confere um link), o seu navegador carrega o player do YouTube, que usa os serviços
          de API do YouTube, e o Google recebe dados como o seu endereço IP e pode guardar dados no
          seu navegador. Usamos o modo de privacidade reforçada do player e não mandamos ao YouTube
          quem você é no RPGuild. Quem fecha a janelinha do vídeo para de carregá-lo. Veja a{' '}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">
            Política de Privacidade do Google
          </a>
          .
        </p>

        <h2>Chamada de voz</h2>
        <p>
          Na chamada de voz de uma campanha, a sua voz vai criptografada do seu navegador direto
          para o de cada pessoa da chamada. Não gravamos nem ouvimos nada. Para essa conexão direta
          existir, os aparelhos de quem está na chamada trocam os endereços IP entre si. Para
          descobrir o próprio IP, o seu navegador consulta servidores da Cloudflare e do Google. Se
          a sua rede não deixar a conexão direta, a voz passa, ainda criptografada, pelo nosso
          servidor. O microfone só é usado enquanto você está na chamada.
        </p>

        <h2>Quem vê o que você cria</h2>
        <ul>
          <li>As fichas são privadas: só o dono da ficha e o mestre da campanha veem.</li>
          <li>
            O resto do conteúdo de uma campanha aparece para os participantes dela, conforme o que
            cada um compartilha (por exemplo, um documento público da campanha).
          </li>
          <li>
            Seu perfil (nome, nick, avatar, o mês em que você entrou no RPGuild, o que você contar
            sobre você, como costuma jogar, seus sistemas favoritos, seu dado e sua bandeja) pode
            ser visto por qualquer pessoa com conta no RPGuild. O seu e-mail nunca aparece para
            outras pessoas com conta.
          </li>
          <li>
            A administração do RPGuild vê, de cada conta, o nome, o nick, o e-mail, o avatar, quando
            ela foi criada, o último acesso e em quantas campanhas a pessoa é mestre. Ela não abre
            campanhas, fichas nem conversas; do uso do site, vê só totais.
          </li>
          <li>
            As criações públicas da oficina aparecem para qualquer pessoa com conta. As privadas
            abrem só para quem tem o link. Se alguém denunciar uma criação, a administração do
            RPGuild vê a criação inteira, mesmo privada, e quem denunciou. O autor não fica sabendo
            quem foi.
          </li>
          <li>
            As mensagens privadas aparecem só para quem participa da conversa. Elas não são
            criptografadas de ponta a ponta. A foto de uma mensagem fica num endereço secreto: quem
            receber esse endereço consegue abri-la.
          </li>
          <li>No seu perfil, cada pessoa vê só as campanhas que vocês dois dividem.</li>
        </ul>

        <h2>Onde os dados ficam</h2>
        <ul>
          <li>Banco de dados e arquivos (imagens): Supabase.</li>
          <li>Servidor da API: Oracle Cloud.</li>
          <li>Site: Cloudflare.</li>
          <li>E-mails da conta: enviados por uma conta do Gmail.</li>
        </ul>
        <p>
          Esses serviços podem guardar os dados fora do Brasil. Eles só processam os dados para
          manter o RPGuild no ar.
        </p>

        <h2>Compartilhamento</h2>
        <p>Não vendemos os seus dados e não os compartilhamos com terceiros para publicidade.</p>

        <h2>Seus direitos</h2>
        <p>Pela LGPD, você pode pedir, a qualquer momento:</p>
        <ul>
          <li>acesso aos dados que temos sobre você;</li>
          <li>correção de dados errados ou desatualizados;</li>
          <li>exclusão da conta e dos seus dados.</li>
        </ul>
        <p>
          Mande o pedido para <EmailDeContato />. Você também pode corrigir os seus dados e excluir
          a conta sozinho, no <Link to="/perfil">Perfil</Link>. Ao excluir a conta, apagamos o seu
          perfil, as suas fichas, documentos e imagens. O histórico de atividades das campanhas de
          outras pessoas (como &quot;sessão agendada&quot;) continua mostrando o nome que você
          usava.
        </p>
        <p>
          Todo dia guardamos uma cópia de segurança do banco de dados e das músicas das campanhas,
          na Oracle Cloud, para recuperar o RPGuild se algo der errado. Um dado apagado sai também
          dessas cópias em até 90 dias.
        </p>

        <h2>Mudanças nesta política</h2>
        <p>Se esta política mudar, avisamos no site e atualizamos a data no topo desta página.</p>
      </article>
    </Pagina>
  )
}
