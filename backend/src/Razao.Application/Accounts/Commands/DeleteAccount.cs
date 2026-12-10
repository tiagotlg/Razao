using Razao.Application.Abstractions;
using Razao.Application.Common;
using Razao.Domain.Accounts;
using Razao.Domain.Common;

namespace Razao.Application.Accounts.Commands;

/// <summary>
/// Sem transações: exclusão definitiva (conta criada por engano).
/// Com histórico: soft delete, só se arquivada e com saldo zerado (regra no domínio).
/// </summary>
public sealed record DeleteAccountCommand(Guid Id) : ICommand<Guid>;

internal sealed class DeleteAccountHandler(IAppDbContext db) : ICommandHandler<DeleteAccountCommand, Guid>
{
    public async Task<Result<Guid>> Handle(DeleteAccountCommand command, CancellationToken cancellationToken)
    {
        var account = await db.Accounts.FindAsync([command.Id], cancellationToken);
        if (account is null)
            return AccountErrors.NotFound(command.Id);

        if (await AccountUsage.HasTransactionsAsync(db, account.Id, cancellationToken))
        {
            var movements = await AccountBalances.GetMovementsAsync(db, until: null, cancellationToken);
            var balance = account.InitialBalance + movements.GetValueOrDefault(account.Id);

            var result = account.Delete(balance);
            if (result.IsFailure)
                return result.Error!;
        }
        else
        {
            db.Accounts.Remove(account);
        }

        await db.SaveChangesAsync(cancellationToken);
        return account.Id;
    }
}
