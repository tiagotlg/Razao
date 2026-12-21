using Razao.Domain.Common;

namespace Razao.Domain.Users;

/// <summary>
/// Convite para criar uma conta: vale para um e-mail, uma única vez, por tempo limitado.
/// Guarda só o hash do código que vai no link. Quem ler o banco não consegue montar um link válido.
/// </summary>
public sealed class Invitation : Entity
{
    public const int ValidityDays = 7;

    private Invitation() { } // EF Core

    public string Email { get; private set; } = null!;
    public string TokenHash { get; private set; } = null!;
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset ExpiresAt { get; private set; }

    /// <summary>null = ainda não foi usado.</summary>
    public DateTimeOffset? AcceptedAt { get; private set; }

    public static Invitation Create(string email, string tokenHash, DateTimeOffset now) => new()
    {
        Email = email.Trim().ToLowerInvariant(),
        TokenHash = tokenHash,
        CreatedAt = now,
        ExpiresAt = now.AddDays(ValidityDays)
    };

    /// <summary>Marca o convite como usado, se ele ainda vale.</summary>
    public Result Accept(DateTimeOffset now)
    {
        if (AcceptedAt is not null) return InvitationErrors.AlreadyUsed;
        if (now > ExpiresAt) return InvitationErrors.Expired;

        AcceptedAt = now;
        return Result.Success();
    }
}

public static class InvitationErrors
{
    public static readonly Error Invalid = Error.NotFound("Invitation.Invalid", "Convite inválido. Confira se o link está completo.");
    public static readonly Error AlreadyUsed = Error.Conflict("Invitation.AlreadyUsed", "Este convite já foi usado. Entre com o seu e-mail e senha.");
    public static readonly Error Expired = Error.Conflict("Invitation.Expired", "Este convite expirou. Peça um novo link.");
    public static Error NotFound(Guid id) => Error.NotFound("Invitation.NotFound", $"Convite '{id}' não encontrado.");
}

public static class UserErrors
{
    public static readonly Error AlreadyRegistered = Error.Conflict("User.AlreadyRegistered", "Já existe um usuário com este e-mail.");
    public static readonly Error InvalidResetCode = Error.Validation("User.InvalidResetCode", "Link inválido ou expirado. Peça um novo.");
    public static Error InvalidPassword(string details) => Error.Validation("User.InvalidPassword", details);
    public static Error NotFound(string id) => Error.NotFound("User.NotFound", $"Usuário '{id}' não encontrado.");
}
