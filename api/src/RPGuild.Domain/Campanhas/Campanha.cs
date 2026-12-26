using RPGuild.Domain.Rolagens;

namespace RPGuild.Domain.Campanhas;

/// <summary>
/// Sistema de RPG (D&amp;D 2024, Tormenta 20...). Só os ativos aceitam campanha nova.
/// </summary>
public sealed class SistemaDeJogo
{
    private SistemaDeJogo()
    {
    }

    public SistemaDeJogo(int id, string slug, string nome, bool ativo)
    {
        Id = id;
        Slug = slug;
        Nome = nome;
        Ativo = ativo;
    }

    public int Id { get; private set; }

    public string Slug { get; private set; } = string.Empty;

    public string Nome { get; private set; } = string.Empty;

    public bool Ativo { get; private set; }
}

/// <summary>
/// As opções de regra da mesa, guardadas no JSONB rule_options da campanha. Tudo desligado é o padrão.
/// Só o front aplica: o servidor não sabe se uma rolagem livre é "de atributos" ou "de PV".
/// </summary>
/// <param name="PermitirAtributosRolados">Deixa rolar 4d6 (descartando o menor) na criação do personagem.</param>
/// <param name="PermitirPvRolado">Deixa rolar o dado de vida ao subir de nível.</param>
/// <param name="RegrasOpcionais">Chaves das regras opcionais ligadas. Nenhuma é conhecida ainda: só são guardadas.</param>
/// <param name="PermitirRolagensEscondidas">Deixa os jogadores esconderem as próprias rolagens (o mestre sempre vê).
/// Ligada por padrão; o JSON antigo, sem o campo, também fica ligado.</param>
/// <param name="Epoca">A época do jogo nos sistemas que a têm (Call of Cthulhu: "1920s" ou "modern"); null = a padrão do
/// sistema. O front decide o que muda (perícias e dinheiro).</param>
/// <param name="FaseDeDesenvolvimento">Call of Cthulhu: quando o mestre abriu a fase de desenvolvimento para a mesa; null =
/// fechada. Cada ficha guarda a fase que já rolou (o front confere).</param>
public sealed record OpcoesDeRegras(
    bool PermitirAtributosRolados,
    bool PermitirPvRolado,
    IReadOnlyList<string> RegrasOpcionais,
    bool PermitirRolagensEscondidas = true,
    string? Epoca = null,
    DateTimeOffset? FaseDeDesenvolvimento = null)
{
    public static readonly OpcoesDeRegras Padrao = new(PermitirAtributosRolados: false, PermitirPvRolado: false, RegrasOpcionais: []);

    /// <summary>
    /// Call of Cthulhu: gastar Sorte para mudar um teste (p. 99). Ligada nas campanhas novas; o servidor impõe.
    /// </summary>
    public const string GastarSorte = "coc.spendLuck";

    /// <summary>
    /// Call of Cthulhu: a verificação de melhoria da Sorte depois de cada sessão (p. 99). Ligada nas campanhas novas.
    /// </summary>
    public const string RecuperarSorte = "coc.recoverLuck";

    /// <summary>
    /// O chat da campanha vem ligado; a chave presente é o mestre que desligou. As mensagens continuam guardadas.
    /// </summary>
    public const string SemChat = "chatOff";

    /// <summary>
    /// O padrão de uma campanha nova do sistema: no Call of Cthulhu, gastar e recuperar Sorte vêm ligadas.
    /// </summary>
    public static OpcoesDeRegras PadraoDoSistema(string slug) =>
        slug == "coc" ? Padrao with { RegrasOpcionais = [GastarSorte, RecuperarSorte] } : Padrao;

    public bool TemRegra(string regra) => RegrasOpcionais.Contains(regra);

    public bool Equals(OpcoesDeRegras? outra) =>
        outra is not null
        && PermitirAtributosRolados == outra.PermitirAtributosRolados
        && PermitirPvRolado == outra.PermitirPvRolado
        && PermitirRolagensEscondidas == outra.PermitirRolagensEscondidas
        && Epoca == outra.Epoca
        && FaseDeDesenvolvimento == outra.FaseDeDesenvolvimento
        && RegrasOpcionais.SequenceEqual(outra.RegrasOpcionais);

    public override int GetHashCode() => HashCode.Combine(PermitirAtributosRolados, PermitirPvRolado, PermitirRolagensEscondidas, Epoca, RegrasOpcionais.Count);
}

/// <summary>
/// Campanha. Quem cria é o mestre (<see cref="OwnerId"/>); os jogadores ficam em <see cref="MembroDaCampanha"/>.
/// O sistema não muda depois de criada.
/// </summary>
public sealed class Campanha
{
    private Campanha()
    {
    }

    public Guid Id { get; private set; }

    public Guid OwnerId { get; private set; }

    public int SystemId { get; private set; }

    public string Nome { get; private set; } = string.Empty;

    public string? Descricao { get; private set; }

    public string? CapaPath { get; private set; }

    public string? BannerPath { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    /// <summary>
    /// Quem pode rolar agora (o mestre sempre pode). Não é edição da campanha: o updated_at não anda.
    /// </summary>
    public ModoDaBandeja ModoBandeja { get; private set; } = ModoDaBandeja.Livre;

    /// <summary>
    /// Regras da mesa que o mestre liga ou desliga. Não é edição da campanha: o updated_at não anda.
    /// </summary>
    public OpcoesDeRegras OpcoesDeRegras { get; private set; } = OpcoesDeRegras.Padrao;

    /// <summary>
    /// Fabula Ultima: os alvos do conflito que o mestre cadastrou na bandeja (nome, Defense, Magic Defense e se ficam
    /// escondidas), como texto do JSONB. Não é edição da campanha: o updated_at não anda.
    /// </summary>
    public string AlvosDoConflito { get; private set; } = "[]";

    /// <summary>
    /// O mestre foi banido: a campanha some para todos, os jogadores têm <see cref="PrazoDaDespedida"/> para levar o que é
    /// deles, e depois ela é apagada. Null: não está cancelada. As consultas escondem as canceladas (filtro no EF).
    /// </summary>
    public DateTimeOffset? CanceladaEm { get; private set; }

    public static readonly TimeSpan PrazoDaDespedida = TimeSpan.FromDays(30);

    public DateTimeOffset? ApagadaEm => CanceladaEm + PrazoDaDespedida;

    public void Cancelar(DateTimeOffset agora) => CanceladaEm ??= agora;

    public void Restaurar() => CanceladaEm = null;

    public static Campanha Criar(
        Guid mestreId,
        int sistemaId,
        string nome,
        string? descricao,
        string? capaPath,
        string? bannerPath,
        DateTimeOffset agora,
        OpcoesDeRegras? opcoes = null) => new()
    {
        OpcoesDeRegras = opcoes ?? OpcoesDeRegras.Padrao,
        Id = Guid.CreateVersion7(agora),
        OwnerId = mestreId,
        SystemId = sistemaId,
        Nome = nome,
        Descricao = descricao,
        CapaPath = capaPath,
        BannerPath = bannerPath,
        CreatedAt = agora,
        UpdatedAt = agora,
    };

    /// <summary>
    /// Troca nome, descrição e imagens. Devolve se algo mudou (só então o updated_at anda).
    /// </summary>
    public bool Editar(string nome, string? descricao, string? capaPath, string? bannerPath, DateTimeOffset agora)
    {
        if (nome == Nome && descricao == Descricao && capaPath == CapaPath && bannerPath == BannerPath)
        {
            return false;
        }

        Nome = nome;
        Descricao = descricao;
        CapaPath = capaPath;
        BannerPath = bannerPath;
        UpdatedAt = agora;
        return true;
    }

    /// <summary>
    /// Devolve se as opções mudaram.
    /// </summary>
    public bool MudarOpcoesDeRegras(OpcoesDeRegras opcoes)
    {
        if (opcoes.Equals(OpcoesDeRegras))
        {
            return false;
        }

        OpcoesDeRegras = opcoes;
        return true;
    }

    /// <summary>
    /// Devolve se os alvos mudaram.
    /// </summary>
    public bool TrocarAlvosDoConflito(string json)
    {
        if (json == AlvosDoConflito)
        {
            return false;
        }

        AlvosDoConflito = json;
        return true;
    }

    /// <summary>
    /// Devolve se o modo mudou.
    /// </summary>
    public bool MudarModoDaBandeja(ModoDaBandeja modo)
    {
        if (modo == ModoBandeja)
        {
            return false;
        }

        ModoBandeja = modo;
        return true;
    }
}

/// <summary>
/// Jogador da campanha (o mestre não entra aqui). Quem cria a linha é o aceite do convite.
/// </summary>
public sealed class MembroDaCampanha
{
    private MembroDaCampanha()
    {
    }

    public MembroDaCampanha(Guid campaignId, Guid userId, DateTimeOffset joinedAt)
    {
        CampaignId = campaignId;
        UserId = userId;
        JoinedAt = joinedAt;
    }

    public Guid CampaignId { get; private set; }

    public Guid UserId { get; private set; }

    public DateTimeOffset JoinedAt { get; private set; }
}

/// <summary>
/// A foto que a pessoa (mestre ou jogador) escolheu para uma campanha. Sem linha, vale a do perfil.
/// </summary>
public sealed class FotoNaCampanha
{
    private FotoNaCampanha()
    {
    }

    public FotoNaCampanha(Guid campaignId, Guid userId, string path)
    {
        CampaignId = campaignId;
        UserId = userId;
        Path = path;
    }

    public Guid CampaignId { get; private set; }

    public Guid UserId { get; private set; }

    public string Path { get; private set; } = string.Empty;

    public void Trocar(string path) => Path = path;
}

/// <summary>
/// Posição de uma campanha na grade de um usuário (mestre ou jogador). 0 é a primeira.
/// </summary>
public sealed class PosicaoNaGrade
{
    private PosicaoNaGrade()
    {
    }

    public PosicaoNaGrade(Guid userId, Guid campaignId, int posicao)
    {
        UserId = userId;
        CampaignId = campaignId;
        Posicao = posicao;
    }

    public Guid UserId { get; private set; }

    public Guid CampaignId { get; private set; }

    public int Posicao { get; private set; }
}
