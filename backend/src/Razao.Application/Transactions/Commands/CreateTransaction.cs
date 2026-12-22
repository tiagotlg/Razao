using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Accounts;
using Razao.Domain.Categories;
using Razao.Domain.Common;
using Razao.Domain.Transactions;

namespace Razao.Application.Transactions.Commands;

public sealed record CreateTransactionCommand(
    Guid AccountId, Guid? CategoryId, TransactionType Type, decimal Amount,
    DateOnly Date, string Description, string? Notes) : ICommand<Guid>;

internal sealed class CreateTransactionValidator : AbstractValidator<CreateTransactionCommand>
{
    public CreateTransactionValidator(TimeProvider clock)
    {
        RuleFor(x => x.Date).NotInFuture(clock);
        RuleFor(x => x.AccountId).NotEmpty();
        RuleFor(x => x.Type).IsInEnum();
        RuleFor(x => x.CategoryId).RequiredCategory();
        RuleFor(x => x.Amount).ValidAmount();
        RuleFor(x => x.Description).NotEmpty().MaximumLength(TransactionValidationRules.DescriptionMaxLength);
        RuleFor(x => x.Notes).MaximumLength(TransactionValidationRules.NotesMaxLength);
    }
}

internal sealed class CreateTransactionHandler(IAppDbContext db) : ICommandHandler<CreateTransactionCommand, Guid>
{
    public async Task<Result<Guid>> Handle(CreateTransactionCommand command, CancellationToken cancellationToken)
    {
        if (!await db.Accounts.AnyAsync(a => a.Id == command.AccountId, cancellationToken))
            return AccountErrors.NotFound(command.AccountId);

        Category? category = null;
        if (command.CategoryId is { } categoryId)
        {
            category = await db.Categories.FindAsync([categoryId], cancellationToken);
            if (category is null)
                return CategoryErrors.NotFound(categoryId);
        }

        var result = Transaction.Create(
            command.AccountId, category, command.Type, command.Amount,
            command.Date, command.Description, command.Notes);
        if (result.IsFailure)
            return result.Error!;

        db.Transactions.Add(result.Value);
        await db.SaveChangesAsync(cancellationToken);
        return result.Value.Id;
    }
}
