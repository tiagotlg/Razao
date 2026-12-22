using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Accounts;
using Razao.Domain.Common;
using Razao.Domain.Transactions;

namespace Razao.Application.Transactions.Commands;

/// <summary>Retorna o TransferGroupId que liga as duas pernas. As observações vão nas duas.</summary>
public sealed record CreateTransferCommand(
    Guid FromAccountId, Guid ToAccountId, decimal Amount, DateOnly Date, string? Description, string? Notes) : ICommand<Guid>;

internal sealed class CreateTransferValidator : AbstractValidator<CreateTransferCommand>
{
    public CreateTransferValidator(TimeProvider clock)
    {
        RuleFor(x => x.Date).NotInFuture(clock);
        RuleFor(x => x.FromAccountId).NotEmpty();
        RuleFor(x => x.ToAccountId).NotEmpty();
        RuleFor(x => x.Amount).ValidAmount();
        RuleFor(x => x.Description).MaximumLength(TransactionValidationRules.DescriptionMaxLength);
        RuleFor(x => x.Notes).MaximumLength(TransactionValidationRules.NotesMaxLength);
    }
}

internal sealed class CreateTransferHandler(IAppDbContext db) : ICommandHandler<CreateTransferCommand, Guid>
{
    public async Task<Result<Guid>> Handle(CreateTransferCommand command, CancellationToken cancellationToken)
    {
        foreach (var accountId in new[] { command.FromAccountId, command.ToAccountId })
        {
            if (!await db.Accounts.AnyAsync(a => a.Id == accountId, cancellationToken))
                return AccountErrors.NotFound(accountId);
        }

        var result = Transaction.CreateTransfer(
            command.FromAccountId, command.ToAccountId, command.Amount, command.Date, command.Description, command.Notes);
        if (result.IsFailure)
            return result.Error!;

        var (outLeg, inLeg) = result.Value;
        db.Transactions.AddRange(outLeg, inLeg);
        await db.SaveChangesAsync(cancellationToken); // as duas pernas são salvas na mesma transação do banco
        return outLeg.TransferGroupId!.Value;
    }
}
