using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Categories;
using Razao.Domain.Common;

namespace Razao.Application.Categories.Commands;

/// <summary>O Kind (receita/despesa) não pode mudar: quebraria as transações já vinculadas.</summary>
public sealed record UpdateCategoryCommand(Guid Id, string Name, string? Icon, string? Color) : ICommand<Guid>;

internal sealed class UpdateCategoryValidator : AbstractValidator<UpdateCategoryCommand>
{
    public UpdateCategoryValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(60);
        RuleFor(x => x.Icon).MaximumLength(50);
        RuleFor(x => x.Color).Matches("^#[0-9a-fA-F]{6}$").When(x => x.Color is not null)
            .WithMessage("Cor deve estar no formato #RRGGBB.");
    }
}

internal sealed class UpdateCategoryHandler(IAppDbContext db) : ICommandHandler<UpdateCategoryCommand, Guid>
{
    public async Task<Result<Guid>> Handle(UpdateCategoryCommand command, CancellationToken cancellationToken)
    {
        var category = await db.Categories.FindAsync([command.Id], cancellationToken);
        if (category is null)
            return CategoryErrors.NotFound(command.Id);

        var isInUse = await db.Transactions.AnyAsync(t => t.CategoryId == command.Id, cancellationToken);
        var result = category.Update(command.Name, command.Icon, command.Color, isInUse);
        if (result.IsFailure)
            return result.Error!;

        await db.SaveChangesAsync(cancellationToken);
        return category.Id;
    }
}
