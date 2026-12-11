using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Accounts;
using Razao.Domain.Common;

namespace Razao.Application.Common;

/// <summary>
/// As contas que entram numa consulta do dropdown: todas as visíveis ("Todos") ou só uma.
/// db.Accounts já aplica o filtro SoftDelete; arquivadas continuam entrando.
/// </summary>
internal static class AccountScope
{
    public static async Task<Result<IQueryable<Account>>> ResolveAsync(IAppDbContext db, Guid? accountId, CancellationToken ct)
    {
        var accounts = db.Accounts.AsNoTracking();
        if (accountId is null)
            return Result<IQueryable<Account>>.Success(accounts);

        accounts = accounts.Where(a => a.Id == accountId);
        if (!await accounts.AnyAsync(ct))
            return AccountErrors.NotFound(accountId.Value);

        return Result<IQueryable<Account>>.Success(accounts);
    }
}
