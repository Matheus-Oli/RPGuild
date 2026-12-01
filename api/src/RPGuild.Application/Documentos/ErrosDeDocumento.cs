using RPGuild.Application.Comum;

namespace RPGuild.Application.Documentos;

public static class ErrosDeDocumento
{
    public static readonly Erro DocumentoNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Documento não encontrado", "O documento não existe ou você não tem acesso a ele.");

    public static readonly Erro PastaNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Pasta não encontrada", "A pasta não existe ou você não tem acesso a ela.");

    public static readonly Erro SoODono = new(
        TipoErro.Proibido, "Só o dono", "Só o dono pode alterar, mover ou excluir.");

    public static readonly Erro PastaInvalida = new(
        TipoErro.Validacao, "Pasta inválida", "A pasta precisa ser sua, nesta campanha.");

    public static readonly Erro NiveisDePastas = new(
        TipoErro.Validacao, "Níveis de pastas", "Aqui não cabe mais um nível de pastas.");

    public static readonly Erro PastaDentroDelaMesma = new(
        TipoErro.Validacao, "Pasta dentro dela mesma", "Uma pasta não pode ir para dentro dela mesma.");

    public static readonly Erro AntesDeInvalido = new(
        TipoErro.Validacao, "Posição inválida", "O item de referência (antesDe) precisa estar na pasta de destino.");

    public static readonly Erro SoOMestreMarcaODiario = new(
        TipoErro.Proibido, "Só o mestre", "Só o mestre marca o diário da campanha.");

    public static readonly Erro DiarioInvalido = new(
        TipoErro.Validacao, "Diário inválido", "O diário precisa ser um documento público do mestre.");

    public static readonly Erro DiarioEmConflito = new(
        TipoErro.Conflito, "Diário em conflito", "Outro documento acabou de ser marcado como diário. Tente de novo.");

    public static readonly Erro ImagemInvalida = new(
        TipoErro.Validacao, "Imagem inválida", "Use imagens enviadas por você (POST /api/uploads/sign, tipo documento).");
}
