using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Categories;
using Razao.Domain.Common;

namespace Razao.Application.Categories.Queries;

public sealed record GetCategoriesQuery(CategoryKind? Kind = null) : IQuery<IReadOnlyList<CategoryDto>>;

internal sealed class GetCategoriesHandler(IAppDbContext db) : IQueryHandler<GetCategoriesQuery, IReadOnlyList<CategoryDto>>
{
    public async Task<Result<IReadOnlyList<CategoryDto>>> Handle(GetCategoriesQuery query, CancellationToken cancellationToken)
    {
        var categories = await db.Categories.AsNoTracking()
            .Where(c => query.Kind == null || c.Kind == query.Kind)
            .OrderBy(c => c.Kind).ThenBy(c => c.Name)
            .Select(c => new CategoryDto(c.Id, c.Name, c.Kind, c.Icon, c.Color, c.IsSystem,
                db.Transactions.Any(t => t.CategoryId == c.Id)))
            .ToListAsync(cancellationToken);

        return categories;
    }
}
