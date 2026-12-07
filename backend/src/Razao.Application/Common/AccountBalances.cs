using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Transactions;

namespace Razao.Application.Common;

/// <summary>
/// Saldo NÃO é armazenado: é sempre InitialBalance + soma das transações com sinal.
/// Centralizado aqui para contas e dashboard usarem a mesma regra.
/// </summary>
internal static class AccountBalances
{
    /// <summary>Soma (com sinal) das transações por conta, até a data informada (inclusive).</summary>
    public static async Task<Dictionary<Guid, decimal>> GetMovementsAsync(
        IAppDbContext db, DateOnly? until, CancellationToken ct)
    {
        var query = db.Transactions.AsNoTracking();
        if (until is not null)
            query = query.Where(t => t.Date <= until);

        return await query
            .GroupBy(t => t.AccountId)
            .Select(g => new
            {
                AccountId = g.Key,
                Total = g.Sum(t => t.Type == TransactionType.Income || t.Type == TransactionType.TransferIn
                    ? t.Amount
                    : -t.Amount)
            })
            .ToDictionaryAsync(x => x.AccountId, x => x.Total, ct);
    }
}
