using Razao.Application.Abstractions;
using Razao.Domain.Accounts;
using Razao.Domain.Common;

namespace Razao.Application.Accounts.Commands;

/// <summary>Arquivar esconde a conta das listas e do formulário, mas mantém o histórico e o saldo.</summary>
public sealed record SetAccountArchivedCommand(Guid Id, bool Archived) : ICommand<Guid>;

internal sealed class SetAccountArchivedHandler(IAppDbContext db) : ICommandHandler<SetAccountArchivedCommand, Guid>
{
    public async Task<Result<Guid>> Handle(SetAccountArchivedCommand command, CancellationToken cancellationToken)
    {
        var account = await db.Accounts.FindAsync([command.Id], cancellationToken);
        if (account is null)
            return AccountErrors.NotFound(command.Id);

        if (command.Archived) account.Archive();
        else account.Unarchive();

        await db.SaveChangesAsync(cancellationToken);
        return account.Id;
    }
}
