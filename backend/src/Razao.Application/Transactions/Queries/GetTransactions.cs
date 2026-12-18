using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Application.Common;
using Razao.Domain.Common;
using Razao.Domain.Transactions;

namespace Razao.Application.Transactions.Queries;

/// <param name="Types">
/// Um ou mais tipos (?types=Income ou ?types=TransferIn&amp;types=TransferOut). Vazio = todos.
/// Lista porque o filtro "Transferências" da tela precisa das duas pernas.
/// </param>
public sealed record GetTransactionsQuery(
    Guid? AccountId = null,
    Guid? CategoryId = null,
    TransactionType[]? Types = null,
    DateOnly? From = null,
    DateOnly? To = null,
    string? Search = null,
    int Page = 1,
    int PageSize = 50) : IQuery<PagedResult<TransactionDto>>;

internal sealed class GetTransactionsHandler(IAppDbContext db)
    : IQueryHandler<GetTransactionsQuery, PagedResult<TransactionDto>>
{
    private const int MaxPageSize = 200;

    public async Task<Result<PagedResult<TransactionDto>>> Handle(GetTransactionsQuery q, CancellationToken cancellationToken)
    {
        var page = Math.Max(1, q.Page);
        var pageSize = Math.Clamp(q.PageSize, 1, MaxPageSize);

        // Só transações de contas visíveis. db.Accounts aplica o filtro SoftDelete, então
        // isto vira um EXISTS (... AND NOT is_deleted). Precisa ficar ANTES do CountAsync,
        // senão o total contaria lançamentos de contas excluídas que não aparecem na página.
        var transactions = db.Transactions.AsNoTracking()
            .Where(t => db.Accounts.Any(a => a.Id == t.AccountId));
        if (q.AccountId is not null) transactions = transactions.Where(t => t.AccountId == q.AccountId);
        if (q.CategoryId is not null) transactions = transactions.Where(t => t.CategoryId == q.CategoryId);
        if (q.Types is { Length: > 0 }) transactions = transactions.Where(t => q.Types.Contains(t.Type));
        if (q.From is not null) transactions = transactions.Where(t => t.Date >= q.From);
        if (q.To is not null) transactions = transactions.Where(t => t.Date <= q.To);
        if (!string.IsNullOrWhiteSpace(q.Search))
        {
            var term = q.Search.Trim().ToLower();
            transactions = transactions.Where(t => t.Description.ToLower().Contains(term));
        }

        var total = await transactions.CountAsync(cancellationToken);

        var items = await (
                from t in transactions
                join a in db.Accounts on t.AccountId equals a.Id
                from c in db.Categories.Where(c => c.Id == t.CategoryId).DefaultIfEmpty()
                orderby t.Date descending, t.CreatedAt descending
                select new TransactionDto(
                    t.Id, t.AccountId, a.Name,
                    t.CategoryId, c != null ? c.Name : null, c != null ? c.Icon : null, c != null ? c.Color : null,
                    t.Type, t.Amount,
                    t.Type == TransactionType.Income || t.Type == TransactionType.TransferIn ? t.Amount : -t.Amount,
                    t.Date, t.Description, t.Notes, t.TransferGroupId))
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<TransactionDto>(items, page, pageSize, total);
    }
}
