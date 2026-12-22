using System.Reflection.Metadata.Ecma335;
using Razao.Domain.Categories;
using Razao.Domain.Common;

namespace Razao.Domain.Transactions;

public sealed class Transaction : Entity, IOwned
{
    private Transaction() { } // EF Core

    /// <summary>Dono do registro. Preenchido pelo AppDbContext ao salvar.</summary>
    public string UserId { get; private set; } = null!;

    public Guid AccountId { get; private set; }
    public Guid? CategoryId { get; private set; }
    public TransactionType Type { get; private set; }

    /// <summary>Sempre positivo. O sinal é derivado de <see cref="Type"/>.</summary>
    public decimal Amount { get; private set; }

    public DateOnly Date { get; private set; }
    public string Description { get; private set; } = null!;
    public string? Notes { get; private set; }

    /// <summary>Id vindo do banco (FITID do OFX) para evitar importação duplicada.</summary>
    public string? ExternalId { get; private set; }

    /// <summary>Liga as duas pernas (TransferOut/TransferIn) de uma transferência.</summary>
    public Guid? TransferGroupId { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; } = DateTimeOffset.UtcNow;

    public decimal SignedAmount => Type is TransactionType.Income or TransactionType.TransferIn ? Amount : -Amount;

    public static Result<Transaction> Create(
        Guid accountId, Category? category, TransactionType type, decimal amount,
        DateOnly date, string description, string? notes = null, string? externalId = null)
    {
        var validation = Validate(type, amount, description, category);
        if (validation.IsFailure)
            return validation.Error!;

        return new Transaction
        {
            AccountId = accountId,
            CategoryId = category?.Id,
            Type = type,
            Amount = amount,
            Date = date,
            Description = description.Trim(),
            Notes = notes,
            ExternalId = externalId
        };
    }

    public Result Update(Category? category, TransactionType type, decimal amount, DateOnly date, string description, string? notes)
    {
        if (TransferGroupId is not null)
            return TransactionErrors.TransferIsReadOnly;

        var validation = Validate(type, amount, description, category);
        if (validation.IsFailure)
            return validation;

        CategoryId = category?.Id;
        Type = type;
        Amount = amount;
        Date = date;
        Description = description.Trim();
        Notes = notes;
        return Result.Success();
    }

    /// <summary>Cria as duas pernas de uma transferência entre contas.</summary>
    /// <param name="notes">Observações opcionais; vão nas duas pernas.</param>
    public static Result<(Transaction Out, Transaction In)> CreateTransfer(
        Guid fromAccountId, Guid toAccountId, decimal amount, DateOnly date, string? description, string? notes = null)
    {
        if (fromAccountId == toAccountId)
            return TransactionErrors.TransferSameAccount;
        if (amount <= 0)
            return TransactionErrors.AmountMustBePositive;

        var groupId = Guid.CreateVersion7();
        var text = string.IsNullOrWhiteSpace(description) ? "Transferência" : description.Trim();
        var cleanNotes = string.IsNullOrWhiteSpace(notes) ? null : notes.Trim();

        var outLeg = new Transaction
        {
            AccountId = fromAccountId, Type = TransactionType.TransferOut, Amount = amount,
            Date = date, Description = text, Notes = cleanNotes, TransferGroupId = groupId
        };
        var inLeg = new Transaction
        {
            AccountId = toAccountId, Type = TransactionType.TransferIn, Amount = amount,
            Date = date, Description = text, Notes = cleanNotes, TransferGroupId = groupId
        };
        return (outLeg, inLeg);
    }

    private static Result Validate(TransactionType type, decimal amount, string description, Category? category)
    {
        if (amount <= 0) return TransactionErrors.AmountMustBePositive;
        if (string.IsNullOrWhiteSpace(description)) return TransactionErrors.DescriptionRequired;
        if (type == TransactionType.TransferIn || type == TransactionType.TransferOut) return TransactionErrors.InvalidTypeForCreate;

        var expectedKind = type switch
        {
            TransactionType.Income  => CategoryKind.Income,
            TransactionType.Expense => CategoryKind.Expense,
            _ => throw new ArgumentOutOfRangeException(nameof(type))
        };

        if (category is not null && category.Kind != expectedKind) return TransactionErrors.CategoryKindMismatch;

        return Result.Success();
    }
}

public static class TransactionErrors
{
    public static readonly Error AmountMustBePositive =
        Error.Validation("Transaction.AmountMustBePositive", "O valor deve ser maior que zero.");
    public static readonly Error DescriptionRequired =
        Error.Validation("Transaction.DescriptionRequired", "A descrição é obrigatória.");
    public static readonly Error InvalidTypeForCreate =
        Error.Validation("Transaction.InvalidType", "Use CreateTransfer para transferências entre contas.");
    public static readonly Error CategoryKindMismatch =
        Error.Validation("Transaction.CategoryKindMismatch", "A categoria não corresponde ao tipo (receita/despesa).");
    public static readonly Error TransferSameAccount =
        Error.Validation("Transaction.TransferSameAccount", "Origem e destino da transferência devem ser diferentes.");
    public static readonly Error TransferIsReadOnly =
        Error.Conflict("Transaction.TransferIsReadOnly", "Transferências não podem ser editadas; exclua e crie novamente.");
    public static Error NotFound(Guid id) => Error.NotFound("Transaction.NotFound", $"Transação '{id}' não encontrada.");
}
