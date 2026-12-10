using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;

namespace Razao.Application.Common;

/// <summary>Perguntas sobre o uso de uma conta, reaproveitáveis por qualquer handler.</summary>
internal static class AccountUsage
{
    /// <summary>
    /// A conta tem alguma transação (inclusive pernas de transferência)?
    /// Vira um <c>SELECT EXISTS(...)</c>: o banco para na primeira linha encontrada.
    /// </summary>
    public static Task<bool> HasTransactionsAsync(IAppDbContext db, Guid accountId, CancellationToken ct) =>
        db.Transactions.AnyAsync(t => t.AccountId == accountId, ct);
}
