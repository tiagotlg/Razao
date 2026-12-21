using System.Globalization;
using Razao.Domain.Common;

namespace Razao.Domain.Accounts;

public sealed class Account : Entity, IOwned
{
    private Account() { } // EF Core

    /// <summary>Dono do registro. Preenchido pelo AppDbContext ao salvar.</summary>
    public string UserId { get; private set; } = null!;

    public string Name { get; private set; } = null!;
    public AccountType Type { get; private set; }
    public string? Institution { get; private set; }
    public string Currency { get; private set; } = "BRL";
    public decimal InitialBalance { get; private set; }
    public string Color { get; private set; } = "#6366f1";
    public bool IsArchived { get; private set; }
    public bool IsDeleted { get; private set; }
    public DateTimeOffset? DeletedAt { get; private set; }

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

    /// <summary>
    /// Soft delete: a conta some das listas, mas o histórico continua no banco
    /// (transferências aparecem no extrato da outra conta). Só para contas arquivadas e zeradas.
    /// O saldo vem de fora porque é calculado a partir das transações (o domínio não acessa o banco).
    /// </summary>
    public Result Delete(decimal currentBalance)
    {
        if (!IsArchived) return AccountErrors.MustBeArchivedToDelete;
        if (currentBalance != 0) return AccountErrors.BalanceNotZero(currentBalance);

        IsDeleted = true;
        DeletedAt = DateTimeOffset.UtcNow;
        return Result.Success();
    }
}

public static class AccountErrors
{
    private static readonly CultureInfo PtBr = CultureInfo.GetCultureInfo("pt-BR");

    public static readonly Error NameRequired = Error.Validation("Account.NameRequired", "O nome da conta é obrigatório.");
    public static readonly Error MustBeArchivedToDelete = Error.Conflict("Account.MustBeArchivedToDelete", "Arquive a conta antes de excluí-la.");
    public static Error BalanceNotZero(decimal balance) => Error.Conflict("Account.BalanceNotZero",
        $"Só é possível excluir contas com saldo zerado (saldo atual: R$ {balance.ToString("N2", PtBr)}).");
    public static Error NotFound(Guid id) => Error.NotFound("Account.NotFound", $"Conta '{id}' não encontrada.");
}
