using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Application.Common;
using Razao.Domain.Accounts;
using Razao.Domain.Common;

namespace Razao.Application.Accounts.Queries;

public sealed record GetAccountsQuery(bool IncludeArchived = false) : IQuery<IReadOnlyList<AccountDto>>;

internal sealed class GetAccountsHandler(IAppDbContext db) : IQueryHandler<GetAccountsQuery, IReadOnlyList<AccountDto>>
{
    public async Task<Result<IReadOnlyList<AccountDto>>> Handle(GetAccountsQuery query, CancellationToken cancellationToken)
    {
        var accounts = await db.Accounts.AsNoTracking()
            .Where(a => query.IncludeArchived || !a.IsArchived)
            .OrderBy(a => a.Name)
            .ToListAsync(cancellationToken);

        var movements = await AccountBalances.GetMovementsAsync(db, until: null, cancellationToken);

        return accounts.Select(a => ToDto(a, movements.GetValueOrDefault(a.Id))).ToList();
    }

    internal static AccountDto ToDto(Account a, decimal movement) => new(
        a.Id, a.Name, a.Type, a.Institution, a.Currency, a.InitialBalance,
        a.InitialBalance + movement, a.Color, a.IsArchived);
}
