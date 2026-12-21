using Razao.Domain.Common;

namespace Razao.Application.Abstractions;

/// <summary>
/// Usuários e senhas. A Application só conhece esta interface; por trás está o ASP.NET Identity (Infrastructure).
/// </summary>
public interface IUserAccounts
{
    Task<IReadOnlyList<UserAccount>> ListAsync(CancellationToken cancellationToken);
    Task<bool> ExistsAsync(string email);

    /// <summary>
    /// Cria o usuário com as categorias iniciais. Salva tudo que estiver pendente no DbContext de uma vez só:
    /// ou grava usuário, categorias e convite usado, ou não grava nada.
    /// </summary>
    Task<Result> CreateAsync(string email, string password);

    /// <summary>Código de uso único para trocar a senha (vale 1 dia).</summary>
    Task<Result<string>> CreatePasswordResetCodeAsync(string userId);
    Task<Result> ResetPasswordAsync(string code, string newPassword);
}

public sealed record UserAccount(string Id, string Email);
