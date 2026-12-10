using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Application.Common;
using Razao.Domain.Accounts;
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
        var today = clock.Today();
        var year = query.Year ?? today.Year;
        var month = query.Month ?? today.Month;
        if (month is < 1 or > 12 || year is < 2000 or > 2100)
            return StatementErrors.InvalidPeriod;

        var firstDay = new DateOnly(year, month, 1);
        var lastDay = firstDay.AddMonths(1).AddDays(-1);

        // 1. Contas visíveis: db.Accounts já aplica o filtro SoftDelete (arquivadas continuam).
        var accounts = db.Accounts.AsNoTracking();
        if (query.AccountId is not null)
        {
            accounts = accounts.Where(a => a.Id == query.AccountId);
            if (!await accounts.AnyAsync(cancellationToken))
                return AccountErrors.NotFound(query.AccountId.Value);
        }

        // 2. Saldo de abertura = saldo no último dia do mês anterior (mesma regra da lista de contas).
        var initialBalances = await accounts.Select(a => new { a.Id, a.InitialBalance }).ToListAsync(cancellationToken);
        var movementsBefore = await AccountBalances.GetMovementsAsync(db, until: firstDay.AddDays(-1), cancellationToken);
        var openingBalance = initialBalances.Sum(a => a.InitialBalance + movementsBefore.GetValueOrDefault(a.Id));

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

        return new StatementDto(query.AccountId, year, month, openingBalance, closingBalance, days);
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
