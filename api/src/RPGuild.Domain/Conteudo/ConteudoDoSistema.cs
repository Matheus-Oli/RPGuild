namespace RPGuild.Domain.Conteudo;

/// <summary>
/// Um registro de conteúdo de um sistema (magia, condição, monstro...), carregado do seed em <c>api/seed</c>.
/// Há uma linha só por (sistema, tipo, slug, origem). <see cref="Dados"/> é o objeto <c>data</c> do arquivo, sem mudança
/// (texto do JSONB).
/// </summary>
public sealed class ConteudoDoSistema
{
    private ConteudoDoSistema()
    {
    }

    public Guid Id { get; private set; }

    public int SystemId { get; private set; }

    /// <summary>
    /// Tipo do registro, como no arquivo (<c>spell</c>, <c>condition</c>, <c>magicItem</c>...).
    /// </summary>
    public string Tipo { get; private set; } = string.Empty;

    public string Slug { get; private set; } = string.Empty;

    public string Nome { get; private set; } = string.Empty;

    /// <summary>
    /// <c>2024</c> (SRD 5.2.1) ou <c>legacy</c> (SRD 5.1).
    /// </summary>
    public string Origem { get; private set; } = string.Empty;

    public string Dados { get; private set; } = "{}";

    /// <summary>
    /// Versão do registro no seed; o banco só é atualizado quando a do arquivo é maior.
    /// </summary>
    public int Versao { get; private set; }
}
