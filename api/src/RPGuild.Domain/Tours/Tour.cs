namespace RPGuild.Domain.Tours;

/// <summary>
/// Identificador de um tour da interface. A lista é fixa no código; o front e a API compartilham os mesmos nomes.
/// </summary>
public static class Tour
{
    public const string Ficha = "ficha";
    public const string CampanhaMestre = "campanha_mestre";
    public const string CampanhaJogador = "campanha_jogador";
    public const string Agenda = "agenda";

    public static readonly IReadOnlyList<string> Todos = [Ficha, CampanhaMestre, CampanhaJogador, Agenda];

    public static bool EhValido(string? nome) => nome is not null && Todos.Contains(nome);

    public static bool VersaoEhValida(int versao) => versao >= 1;
}
