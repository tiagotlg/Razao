using Razao.Domain.Transactions;

namespace Razao.Application.Transactions;

public sealed record TransactionDto(
    Guid Id,
    Guid AccountId,
    string AccountName,
    Guid? CategoryId,
    string? CategoryName,
    string? CategoryIcon,
    string? CategoryColor,
    TransactionType Type,
    decimal Amount,
    decimal SignedAmount,
    DateOnly Date,
    string Description,
    string? Notes,
    Guid? TransferGroupId);
