using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Application.Common;
using Razao.Domain.Common;
using Razao.Domain.Transactions;

namespace Razao.Application.Statement.Queries;

/// <param name="AccountId">null = "Todos" (todas as contas visíveis, arquivadas incluídas).</param>
/// <param name="Year">null = ano atual.</param>
/// <param name="Month">null = mês atual.</param>
public sealed record GetStatementQuery(Guid? AccountId, int? Year, int? Month) : IQuery<StatementDto>;

internal sealed class GetStatementHandler(IAppDbContext db, TimeProvider clock)
    : IQueryHandler<GetStatementQuery, StatementDto>
{
    public async Task<Result<StatementDto>> Handle(GetStatementQuery query, CancellationToken cancellationToken)
    {
        var period = MonthPeriod.Resolve(query.Year, query.Month, clock);
        if (period.IsFailure)
            return period.Error!;
        var (firstDay, lastDay) = (period.Value.FirstDay, period.Value.LastDay);

        // 1. Contas do dropdown ("Todos" ou uma), sem as excluídas.
        var scope = await AccountScope.ResolveAsync(db, query.AccountId, cancellationToken);
        if (scope.IsFailure)
            return scope.Error!;
        var accounts = scope.Value;

        // 2. Saldo de abertura = saldo no último dia do mês anterior.
        var openingBalance = await AccountBalances.GetBalanceAtAsync(db, accounts, firstDay.AddDays(-1), cancellationToken);

        // 3. Lançamentos do mês. O join com "accounts" (filtrado) deixa de fora as contas excluídas.
        var rows = await (
                from t in db.Transactions.AsNoTracking()
                join a in accounts on t.AccountId equals a.Id
                from c in db.Categories.Where(c => c.Id == t.CategoryId).DefaultIfEmpty()
                where t.Date >= firstDay && t.Date <= lastDay
                orderby t.Date, t.CreatedAt
                select new
                {
                    t.Id, t.Type, t.Date, t.Description, t.Amount, t.AccountId, AccountName = a.Name,
                    t.CategoryId, CategoryName = c != null ? c.Name : null,
                    CategoryIcon = c != null ? c.Icon : null, CategoryColor = c != null ? c.Color : null,
                    t.TransferGroupId
                })
            .ToListAsync(cancellationToken);

        // 3b. Contraparte das transferências, em uma query SEPARADA: IgnoreQueryFilters vale para a
        //     query inteira, então misturar com a query acima traria de volta as contas excluídas.
        //     Aqui queremos justamente o nome da conta excluída ("Poupança antiga (excluída)").
        var groupIds = rows.Where(r => r.TransferGroupId is not null).Select(r => r.TransferGroupId!.Value).Distinct().ToList();
        var legs = await (
                from t in db.Transactions.AsNoTracking()
                join a in db.Accounts.IgnoreQueryFilters([QueryFilters.SoftDelete]) on t.AccountId equals a.Id
                where t.TransferGroupId != null && groupIds.Contains(t.TransferGroupId.Value)
                select new { t.Id, GroupId = t.TransferGroupId!.Value, AccountId = a.Id, a.Name, a.IsDeleted })
            .ToListAsync(cancellationToken);

        IReadOnlyList<StatementEntryDto> entries = rows.Select(r =>
            {
                var other = r.TransferGroupId is null
                    ? null
                    : legs.FirstOrDefault(l => l.GroupId == r.TransferGroupId && l.Id != r.Id);

                return new StatementEntryDto(
                    r.Id, ToKind(r.Type), r.Date, r.Description,
                    r.Amount, r.Type is TransactionType.Income or TransactionType.TransferIn ? r.Amount : -r.Amount,
                    r.AccountId, r.AccountName,
                    r.CategoryId, r.CategoryName, r.CategoryIcon, r.CategoryColor,
                    other?.AccountId, other?.Name, other?.IsDeleted ?? false,
                    r.TransferGroupId);
            })
            .ToList();

        // 4. "Todos": as duas pernas visíveis viram uma linha neutra.
        if (query.AccountId is null)
            entries = StatementBuilder.MergeTransfers(entries);

        // 5. Dias e saldo do dia.
        var days = StatementBuilder.BuildDays(openingBalance, entries);
        var closingBalance = openingBalance + entries.Sum(e => e.SignedAmount);

        return new StatementDto(query.AccountId, period.Value.Year, period.Value.Month, openingBalance, closingBalance, days);
    }

    private static StatementEntryKind ToKind(TransactionType type) => type switch
    {
        TransactionType.Income => StatementEntryKind.Income,
        TransactionType.Expense => StatementEntryKind.Expense,
        TransactionType.TransferIn => StatementEntryKind.TransferIn,
        TransactionType.TransferOut => StatementEntryKind.TransferOut,
        _ => throw new ArgumentOutOfRangeException(nameof(type))
    };
}
