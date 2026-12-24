namespace RPGuild.Domain.Tours;

/// <summary>
/// Identificador de um tour da interface. A lista é fixa no código; o front e a API compartilham os mesmos nomes.
/// </summary>
public static class Tour
{
    public const string Ficha = "character";

    /// <summary>A ficha do Call of Cthulhu (investigador, NPC e criatura): um tour próprio, separado do da ficha do D&amp;D.</summary>
    public const string FichaCoc = "character_coc";

    /// <summary>A ficha do Fabula Ultima (personagem e NPC): um tour próprio, como o do Call of Cthulhu.</summary>
    public const string FichaFu = "character_fu";

    public const string CampanhaMestre = "campaign_gm";
    public const string CampanhaJogador = "campaign_player";
    public const string Agenda = "schedule";

    /// <summary>A página Mensagens, com uma conversa aberta.</summary>
    public const string Mensagens = "messages";

    /// <summary>O perfil da própria pessoa.</summary>
    public const string Perfil = "profile";

    /// <summary>
    /// Não é um tour com passos: a dica de mover, redimensionar e maximizar que aparece na primeira vez que uma janela
    /// flutuante (bandeja, documentos e mapa) abre.
    /// </summary>
    public const string JanelasFlutuantes = "floating_windows";

    public static readonly IReadOnlyList<string> Todos = [Ficha, FichaCoc, FichaFu, CampanhaMestre, CampanhaJogador, Agenda, Mensagens, Perfil, JanelasFlutuantes];

    public static bool EhValido(string? nome) => nome is not null && Todos.Contains(nome);

    public static bool VersaoEhValida(int versao) => versao >= 1;
}
