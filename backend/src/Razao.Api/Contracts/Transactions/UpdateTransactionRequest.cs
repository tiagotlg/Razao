using Razao.Application.Transactions.Commands;
using Razao.Domain.Transactions;

namespace Razao.Api.Contracts.Transactions;

/// <summary>
/// Corpo (JSON) do PUT /api/transactions/{id}.
/// Sem Id (vem da URL) e sem AccountId: a conta de um lançamento não muda na edição.
/// </summary>
public sealed record UpdateTransactionRequest(
    Guid? CategoryId,
    TransactionType Type,
    decimal Amount,
    DateOnly Date,
    string Description,
    string? Notes)
{
    public UpdateTransactionCommand ToCommand(Guid id) =>
        new(id, CategoryId, Type, Amount, Date, Description, Notes);
}
