namespace RPGuild.Domain.Documentos;

public enum VisibilidadeDoDocumento
{
    Privada,
    Publica,
}

/// <summary>
/// O aviso que um salvamento pede: nº 28 (ficou público pela primeira vez) ou nº 29 (público editado).
/// </summary>
public enum AvisoDoDocumento
{
    Nenhum,
    Publicado,
    Editado,
}

/// <summary>
/// Documento de um usuário numa campanha, na raiz (<see cref="FolderId"/> null) ou numa pasta dele. O
/// <see cref="Conteudo"/> é o JSON do TipTap ({"type":"doc",...}), guardado como texto do JSONB. Nasce privado e vazio.
/// Privado, só o dono e o mestre veem, mais os jogadores que o dono escolher (<see cref="VisivelPara"/>).
/// Um documento público do mestre pode ser o diário da campanha (no máximo um por campanha).
/// </summary>
public sealed class Documento
{
    public const string ConteudoVazio = """{"type":"doc","content":[]}""";

    /// <summary>
    /// O aviso nº 29 sai no máximo uma vez neste intervalo, por documento.
    /// </summary>
    public static readonly TimeSpan IntervaloDoAvisoDeEdicao = TimeSpan.FromHours(1);

    private Documento()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    // A FK para users é Restrict, como nas fichas (veja Pasta.OwnerId).
    public Guid OwnerId { get; private set; }

    public Guid? FolderId { get; private set; }

    public string Titulo { get; private set; } = string.Empty;

    public string Conteudo { get; private set; } = ConteudoVazio;

    public VisibilidadeDoDocumento Visibilidade { get; private set; }

    /// <summary>
    /// Os jogadores que também veem o documento privado, além do dono e do mestre. Sempre vazio num documento público.
    /// </summary>
    public List<Guid> VisivelPara { get; private set; } = [];

    public int Posicao { get; private set; }

    /// <summary>
    /// A primeira vez que ficou público. Nunca volta a null.
    /// </summary>
    public DateTimeOffset? PublicadoEm { get; private set; }

    /// <summary>
    /// O último aviso nº 28 ou 29 enviado.
    /// </summary>
    public DateTimeOffset? AvisoEdicaoEm { get; private set; }

    public bool Diario { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public bool EhPublico => Visibilidade == VisibilidadeDoDocumento.Publica;

    public static Documento Criar(Guid campanhaId, Guid donoId, Guid? folderId, string titulo, int posicao, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        OwnerId = donoId,
        FolderId = folderId,
        Titulo = titulo,
        Conteudo = ConteudoVazio,
        Visibilidade = VisibilidadeDoDocumento.Privada,
        Posicao = posicao,
        CreatedAt = agora,
        UpdatedAt = agora,
    };

    /// <summary>
    /// Grava o documento inteiro (vale a última gravação). O updated_at sempre anda. Ficar público pela primeira vez pede
    /// o aviso nº 28; já publicado, público, com título ou conteúdo mudados e sem aviso na última hora, o nº 29. Voltar a
    /// ficar público depois de já publicado segue a regra do 29. Ficar privado tira a marca de diário.
    /// </summary>
    public AvisoDoDocumento Salvar(
        string titulo, string conteudo, bool conteudoMudou, VisibilidadeDoDocumento visibilidade, DateTimeOffset agora)
    {
        var tituloMudou = titulo != Titulo;
        Titulo = titulo;
        Conteudo = conteudo;
        Visibilidade = visibilidade;
        UpdatedAt = agora;
        if (!EhPublico)
        {
            Diario = false;
            return AvisoDoDocumento.Nenhum;
        }

        var aviso = PublicadoEm is null ? AvisoDoDocumento.Publicado
            : (tituloMudou || conteudoMudou) && (AvisoEdicaoEm is null || agora - AvisoEdicaoEm > IntervaloDoAvisoDeEdicao)
                ? AvisoDoDocumento.Editado
                : AvisoDoDocumento.Nenhum;
        PublicadoEm ??= agora;
        if (aviso != AvisoDoDocumento.Nenhum)
        {
            AvisoEdicaoEm = agora;
        }

        return aviso;
    }

    /// <summary>
    /// Troca os jogadores que veem o documento privado (já conferidos como jogadores da campanha) e devolve os que
    /// entraram agora. Público, a lista fica vazia: todos já veem.
    /// </summary>
    public IReadOnlyList<Guid> Compartilhar(IEnumerable<Guid> jogadores)
    {
        List<Guid> nova = EhPublico ? [] : [.. jogadores.Where(id => id != OwnerId).Distinct()];
        List<Guid> entraram = [.. nova.Except(VisivelPara)];
        VisivelPara = nova;
        return entraram;
    }

    /// <summary>
    /// Marca ou desmarca como diário da campanha. Quem pode (o mestre, num documento público dele) já foi conferido.
    /// </summary>
    public void MarcarComoDiario(bool marcado) => Diario = marcado;

    /// <summary>
    /// Na saída do jogador: o documento vira do mestre, privado e fora do diário, na pasta dada. O updated_at não anda.
    /// </summary>
    public void PassarParaOMestre(Guid mestreId, Guid pastaId, int posicao)
    {
        OwnerId = mestreId;
        FolderId = pastaId;
        Posicao = posicao;
        Visibilidade = VisibilidadeDoDocumento.Privada;
        VisivelPara = [];
        Diario = false;
    }

    /// <summary>
    /// Vai para outra pasta (ou para a raiz, com null) na posição dada. A pasta já foi conferida.
    /// </summary>
    public void Mover(Guid? folderId, int posicao)
    {
        FolderId = folderId;
        Posicao = posicao;
    }
}
