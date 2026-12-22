using FluentValidation;
using Razao.Application.Abstractions;
using Razao.Domain.Categories;
using Razao.Domain.Common;
using Razao.Domain.Transactions;

namespace Razao.Application.Transactions.Commands;

/// <summary>A conta de uma transação não muda na edição; para isso, exclua e lance de novo.</summary>
public sealed record UpdateTransactionCommand(
    Guid Id, Guid? CategoryId, TransactionType Type, decimal Amount,
    DateOnly Date, string Description, string? Notes) : ICommand<Guid>;

internal sealed class UpdateTransactionValidator : AbstractValidator<UpdateTransactionCommand>
{
    public UpdateTransactionValidator(TimeProvider clock)
    {
        RuleFor(x => x.Date).NotInFuture(clock);
        RuleFor(x => x.Type).IsInEnum();
        RuleFor(x => x.CategoryId).RequiredCategory(); // editar um antigo sem categoria pede uma
        RuleFor(x => x.Amount).ValidAmount();
        RuleFor(x => x.Description).NotEmpty().MaximumLength(TransactionValidationRules.DescriptionMaxLength);
        RuleFor(x => x.Notes).MaximumLength(TransactionValidationRules.NotesMaxLength);
    }
}

internal sealed class UpdateTransactionHandler(IAppDbContext db) : ICommandHandler<UpdateTransactionCommand, Guid>
{
    public async Task<Result<Guid>> Handle(UpdateTransactionCommand command, CancellationToken cancellationToken)
    {
        var transaction = await db.Transactions.FindAsync([command.Id], cancellationToken);
        if (transaction is null)
            return TransactionErrors.NotFound(command.Id);

        Category? category = null;
        if (command.CategoryId is { } categoryId)
        {
            category = await db.Categories.FindAsync([categoryId], cancellationToken);
            if (category is null)
                return CategoryErrors.NotFound(categoryId);
        }

        var result = transaction.Update(category, command.Type, command.Amount, command.Date, command.Description, command.Notes);
        if (result.IsFailure)
            return result.Error!;

        await db.SaveChangesAsync(cancellationToken);
        return transaction.Id;
    }
}
