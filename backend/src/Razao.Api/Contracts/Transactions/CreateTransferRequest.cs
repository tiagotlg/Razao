using Razao.Application.Transactions.Commands;

namespace Razao.Api.Contracts.Transactions;

/// <summary>
/// Corpo (JSON) do POST /api/transactions/transfers. Transferências entre contas:
/// Cria as duas pernas (saída e entrada) de uma transferência entre contas.
/// </summary>
public sealed record CreateTransferRequest(
    Guid FromAccountId,
    Guid ToAccountId,
    decimal Amount,
    DateOnly Date,
    string? Description,
    string? Notes = null)
{
    public CreateTransferCommand ToCommand() =>
        new(FromAccountId, ToAccountId, Amount, Date, Description, Notes);
}
