using Razao.Domain.Accounts;

namespace Razao.Application.Accounts;

public sealed record AccountDto(
    Guid Id,
    string Name,
    AccountType Type,
    string? Institution,
    string Currency,
    decimal InitialBalance,
    decimal CurrentBalance,
    string Color,
    bool IsArchived);
