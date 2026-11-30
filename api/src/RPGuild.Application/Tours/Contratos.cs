namespace RPGuild.Application.Tours;

/// <param name="Versao">Versão do tour que o usuário viu, a partir de 1.</param>
public sealed record MarcarTourVistoRequest(int Versao);

public sealed record TourVistoResponse(string Tour, int Versao, DateTimeOffset VistoEm);
