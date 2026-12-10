using Razao.Application.Accounts.Commands;
using Razao.Domain.Accounts;

namespace Razao.Api.Contracts.Accounts;

/// <summary>
/// Corpo (JSON) do PUT /api/accounts/{id}.
/// Não tem Id: quem identifica a conta é a URL. O Id entra só na conversão para o command.
/// </summary>
public sealed record UpdateAccountRequest(
    string Name,
    AccountType Type,
    string? Institution,
    decimal InitialBalance,
    string? Color)
{
    public UpdateAccountCommand ToCommand(Guid id) =>
        new(id, Name, Type, Institution, InitialBalance, Color);
}
