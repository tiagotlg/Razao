using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Accounts;
using Razao.Domain.Common;
using Razao.Domain.Transactions;

namespace Razao.Application.Accounts.Queries;

public sealed record GetAccountByIdQuery(Guid Id) : IQuery<AccountDto>;

internal sealed class GetAccountByIdHandler(IAppDbContext db) : IQueryHandler<GetAccountByIdQuery, AccountDto>
{
    public async Task<Result<AccountDto>> Handle(GetAccountByIdQuery query, CancellationToken cancellationToken)
    {
        var account = await db.Accounts.AsNoTracking().FirstOrDefaultAsync(a => a.Id == query.Id, cancellationToken);
        if (account is null)
            return AccountErrors.NotFound(query.Id);

        var movement = await db.Transactions
            .Where(t => t.AccountId == query.Id)
            .SumAsync(t => t.Type == TransactionType.Income || t.Type == TransactionType.TransferIn
                ? t.Amount
                : -t.Amount, cancellationToken);

        return GetAccountsHandler.ToDto(account, movement);
    }
}
