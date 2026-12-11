using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Accounts;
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

    /// <summary>
    /// Saldo somado das contas informadas no fim do dia <paramref name="until"/>.
    /// Extrato (saldo de abertura) e dashboard (card Saldo) usam a mesma função, então nunca divergem.
    /// </summary>
    public static async Task<decimal> GetBalanceAtAsync(
        IAppDbContext db, IQueryable<Account> accounts, DateOnly until, CancellationToken ct)
    {
        var initialBalances = await accounts.Select(a => new { a.Id, a.InitialBalance }).ToListAsync(ct);
        var movements = await GetMovementsAsync(db, until, ct);
        return initialBalances.Sum(a => a.InitialBalance + movements.GetValueOrDefault(a.Id));
    }
}
