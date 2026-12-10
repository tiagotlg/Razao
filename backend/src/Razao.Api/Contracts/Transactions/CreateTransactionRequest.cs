using Razao.Application.Transactions.Commands;
using Razao.Domain.Transactions;

namespace Razao.Api.Contracts.Transactions;

/// <summary>
/// Corpo (JSON) do POST /api/transactions. Só receitas e despesas:
/// transferências entre contas usam POST /api/transactions/transfers.
/// </summary>
public sealed record CreateTransactionRequest(
    Guid AccountId,
    Guid? CategoryId,
    TransactionType Type,
    decimal Amount,
    DateOnly Date,
    string Description,
    string? Notes)
{
    public CreateTransactionCommand ToCommand() =>
        new(AccountId, CategoryId, Type, Amount, Date, Description, Notes);
}
