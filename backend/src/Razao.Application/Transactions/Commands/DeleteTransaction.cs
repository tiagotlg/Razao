using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Common;
using Razao.Domain.Transactions;

namespace Razao.Application.Transactions.Commands;

/// <summary>Se for uma perna de transferência, exclui as duas pernas juntas.</summary>
public sealed record DeleteTransactionCommand(Guid Id) : ICommand<Guid>;

internal sealed class DeleteTransactionHandler(IAppDbContext db) : ICommandHandler<DeleteTransactionCommand, Guid>
{
    public async Task<Result<Guid>> Handle(DeleteTransactionCommand command, CancellationToken cancellationToken)
    {
        var transaction = await db.Transactions.FindAsync([command.Id], cancellationToken);
        if (transaction is null)
            return TransactionErrors.NotFound(command.Id);

        if (transaction.TransferGroupId is { } groupId)
        {
            var legs = await db.Transactions.Where(t => t.TransferGroupId == groupId).ToListAsync(cancellationToken);
            db.Transactions.RemoveRange(legs);
        }
        else
        {
            db.Transactions.Remove(transaction);
        }

        await db.SaveChangesAsync(cancellationToken);
        return command.Id;
    }
}
