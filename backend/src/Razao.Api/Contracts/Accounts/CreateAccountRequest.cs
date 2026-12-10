using Razao.Application.Accounts.Commands;
using Razao.Domain.Accounts;

namespace Razao.Api.Contracts.Accounts;

/// <summary>Corpo (JSON) do POST /api/accounts.</summary>
public sealed record CreateAccountRequest(
    string Name,
    AccountType Type,
    string? Institution,
    decimal InitialBalance,
    string? Color)
{
    public CreateAccountCommand ToCommand() =>
        new(Name, Type, Institution, InitialBalance, Color);
}
