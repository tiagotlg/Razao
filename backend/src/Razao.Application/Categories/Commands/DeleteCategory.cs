using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Categories;
using Razao.Domain.Common;

namespace Razao.Application.Categories.Commands;

public sealed record DeleteCategoryCommand(Guid Id) : ICommand<Guid>;

internal sealed class DeleteCategoryHandler(IAppDbContext db) : ICommandHandler<DeleteCategoryCommand, Guid>
{
    public async Task<Result<Guid>> Handle(DeleteCategoryCommand command, CancellationToken cancellationToken)
    {
        var category = await db.Categories.FindAsync([command.Id], cancellationToken);
        if (category is null)
            return CategoryErrors.NotFound(command.Id);
        if (category.IsSystem)
            return CategoryErrors.SystemCategoryLocked;
        if (await db.Transactions.AnyAsync(t => t.CategoryId == command.Id, cancellationToken))
            return CategoryErrors.InUse;

        db.Categories.Remove(category);
        await db.SaveChangesAsync(cancellationToken);
        return command.Id;
    }
}
