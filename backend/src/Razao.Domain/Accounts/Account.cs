using Razao.Domain.Common;

namespace Razao.Domain.Accounts;

public sealed class Account : Entity
{
    private Account() { } // EF Core

    public string Name { get; private set; } = null!;
    public AccountType Type { get; private set; }
    public string? Institution { get; private set; }
    public string Currency { get; private set; } = "BRL";
    public decimal InitialBalance { get; private set; }
    public string Color { get; private set; } = "#6366f1";
    public bool IsArchived { get; private set; }

    public static Result<Account> Create(
        string name, AccountType type, string? institution, decimal initialBalance, string? color)
    {
        if (string.IsNullOrWhiteSpace(name))
            return AccountErrors.NameRequired;

        return new Account
        {
            Name = name.Trim(),
            Type = type,
            Institution = string.IsNullOrWhiteSpace(institution) ? null : institution.Trim(),
            InitialBalance = initialBalance,
            Color = string.IsNullOrWhiteSpace(color) ? "#6366f1" : color
        };
    }

    public Result Update(string name, AccountType type, string? institution, decimal initialBalance, string? color)
    {
        if (string.IsNullOrWhiteSpace(name))
            return AccountErrors.NameRequired;

        Name = name.Trim();
        Type = type;
        Institution = string.IsNullOrWhiteSpace(institution) ? null : institution.Trim();
        InitialBalance = initialBalance;
        if (!string.IsNullOrWhiteSpace(color)) Color = color;
        return Result.Success();
    }

    public void Archive() => IsArchived = true;
    public void Unarchive() => IsArchived = false;
}

public static class AccountErrors
{
    public static readonly Error NameRequired = Error.Validation("Account.NameRequired", "O nome da conta é obrigatório.");
    public static Error NotFound(Guid id) => Error.NotFound("Account.NotFound", $"Conta '{id}' não encontrada.");
}
