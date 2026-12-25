using RPGuild.Domain.Homebrew;

namespace RPGuild.Domain.Oficina;

/// <summary>
/// Uma criação publicada na oficina da pessoa, fora de qualquer campanha. O conteúdo tem o formato do homebrew da campanha
/// (<see cref="CriacaoDaCampanha"/>). Pública aparece na oficina do perfil; privada só abre pelo link.
/// </summary>
public sealed class ItemDaOficina
{
    public const int CodigoTamanho = 12;

    private ItemDaOficina()
    {
    }

    public Guid Id { get; private set; }

    public Guid UserId { get; private set; }

    public int SystemId { get; private set; }

    /// <summary>
    /// Um dos <see cref="TiposDeCriacao"/>. Não muda depois de criado, assim como o sistema.
    /// </summary>
    public string Tipo { get; private set; } = string.Empty;

    public string Nome { get; private set; } = string.Empty;

    public string Payload { get; private set; } = "{}";

    public bool Publica { get; private set; }

    /// <summary>
    /// O link. Quem o tem vê e salva o item, mesmo privado.
    /// </summary>
    public string Codigo { get; private set; } = string.Empty;

    /// <summary>
    /// Sobe a cada mudança de conteúdo: é por ela que a cópia salva sabe que ficou para trás.
    /// </summary>
    public int Versao { get; private set; }

    /// <summary>
    /// A decisão da moderação que tirou o item do ar, ou null. Fora do ar, só o autor vê, e ele não muda a visibilidade.
    /// </summary>
    public Guid? RemocaoId { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public static ItemDaOficina Criar(
        Guid userId, int sistemaId, string tipo, string nome, string payload, bool publica, string codigo, DateTimeOffset agora) => new()
        {
            Id = Guid.CreateVersion7(agora),
            UserId = userId,
            SystemId = sistemaId,
            Tipo = tipo,
            Nome = nome,
            Payload = payload,
            Publica = publica,
            Codigo = codigo,
            Versao = 1,
            CreatedAt = agora,
            UpdatedAt = agora,
        };

    public void Editar(string nome, string payload, DateTimeOffset agora)
    {
        Nome = nome;
        Payload = payload;
        Versao++;
        UpdatedAt = agora;
    }

    public void MudarVisibilidade(bool publica) => Publica = publica;

    public void TirarDoAr(Guid decisaoId) => RemocaoId = decisaoId;

    /// <summary>
    /// Volta como estava: pública ou privada.
    /// </summary>
    public void VoltarAoAr() => RemocaoId = null;
}

/// <summary>
/// A cópia de um item que a pessoa salvou (é também o "gostei": o contador do item é o número de cópias). Não muda sozinha:
/// se o autor editar, a pessoa é avisada e atualiza se quiser; se ele apagar, a cópia fica.
/// </summary>
public sealed class ItemSalvo
{
    private ItemSalvo()
    {
    }

    public Guid Id { get; private set; }

    public Guid UserId { get; private set; }

    /// <summary>
    /// Null: o autor apagou o item (ou a conta), ou a cópia veio de uma campanha.
    /// </summary>
    public Guid? ItemId { get; private set; }

    /// <summary>
    /// Veio de uma campanha cancelada, e não da oficina de alguém.
    /// </summary>
    public bool DeCampanhaCancelada { get; private set; }

    /// <summary>
    /// Null: o autor apagou a conta.
    /// </summary>
    public Guid? AutorId { get; private set; }

    public int SystemId { get; private set; }

    public string Tipo { get; private set; } = string.Empty;

    public string Nome { get; private set; } = string.Empty;

    public string Payload { get; private set; } = "{}";

    /// <summary>
    /// A <see cref="ItemDaOficina.Versao"/> desta cópia.
    /// </summary>
    public int Versao { get; private set; }

    /// <summary>
    /// A pessoa já foi avisada de uma mudança que ainda não aplicou: as próximas não avisam de novo.
    /// </summary>
    public bool Avisado { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public static ItemSalvo Criar(Guid userId, ItemDaOficina item, DateTimeOffset agora)
    {
        var salvo = new ItemSalvo
        {
            Id = Guid.CreateVersion7(agora),
            UserId = userId,
            ItemId = item.Id,
            AutorId = item.UserId,
            SystemId = item.SystemId,
            Tipo = item.Tipo,
            CreatedAt = agora,
        };
        salvo.Atualizar(item);
        return salvo;
    }

    /// <summary>
    /// A cópia de uma criação de campanha cancelada, que nunca esteve na oficina. O autor é o mestre.
    /// </summary>
    public static ItemSalvo DeCampanha(Guid userId, Guid mestreId, int sistemaId, CriacaoDaCampanha criacao, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        UserId = userId,
        AutorId = mestreId,
        SystemId = sistemaId,
        Tipo = criacao.Tipo,
        Nome = criacao.Nome,
        Payload = criacao.Payload,
        DeCampanhaCancelada = true,
        CreatedAt = agora,
    };

    public void Atualizar(ItemDaOficina item)
    {
        Nome = item.Nome;
        Payload = item.Payload;
        Versao = item.Versao;
        Avisado = false;
    }

    public void MarcarAvisado() => Avisado = true;
}
