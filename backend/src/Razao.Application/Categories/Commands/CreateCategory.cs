using FluentValidation;
using Razao.Application.Abstractions;
using Razao.Domain.Categories;
using Razao.Domain.Common;

namespace Razao.Application.Categories.Commands;

public sealed record CreateCategoryCommand(string Name, CategoryKind Kind, string? Icon, string? Color) : ICommand<Guid>;

internal sealed class CreateCategoryValidator : AbstractValidator<CreateCategoryCommand>
{
    public CreateCategoryValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(60);
        RuleFor(x => x.Kind).IsInEnum();
        RuleFor(x => x.Icon).MaximumLength(50);
        RuleFor(x => x.Color).Matches("^#[0-9a-fA-F]{6}$").When(x => x.Color is not null)
            .WithMessage("Cor deve estar no formato #RRGGBB.");
    }
}

internal sealed class CreateCategoryHandler(IAppDbContext db) : ICommandHandler<CreateCategoryCommand, Guid>
{
    public async Task<Result<Guid>> Handle(CreateCategoryCommand command, CancellationToken cancellationToken)
    {
        var result = Category.Create(command.Name, command.Kind, command.Icon, command.Color);
        if (result.IsFailure)
            return result.Error!;

        db.Categories.Add(result.Value);
        await db.SaveChangesAsync(cancellationToken);
        return result.Value.Id;
    }
}
