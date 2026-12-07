using FluentValidation;
using Razao.Application.Abstractions;
using Razao.Domain.Accounts;
using Razao.Domain.Common;

namespace Razao.Application.Accounts.Commands;

public sealed record UpdateAccountCommand(
    Guid Id, string Name, AccountType Type, string? Institution, decimal InitialBalance, string? Color)
    : ICommand<Guid>;

internal sealed class UpdateAccountValidator : AbstractValidator<UpdateAccountCommand>
{
    public UpdateAccountValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(AccountValidationRules.NameMaxLength);
        RuleFor(x => x.Type).IsInEnum();
        RuleFor(x => x.Institution).MaximumLength(AccountValidationRules.InstitutionMaxLength);
        RuleFor(x => x.Color).HexColor().When(x => x.Color is not null);
    }
}

internal sealed class UpdateAccountHandler(IAppDbContext db) : ICommandHandler<UpdateAccountCommand, Guid>
{
    public async Task<Result<Guid>> Handle(UpdateAccountCommand command, CancellationToken cancellationToken)
    {
        var account = await db.Accounts.FindAsync([command.Id], cancellationToken);
        if (account is null)
            return AccountErrors.NotFound(command.Id);

        var result = account.Update(command.Name, command.Type, command.Institution, command.InitialBalance, command.Color);
        if (result.IsFailure)
            return result.Error!;

        await db.SaveChangesAsync(cancellationToken);
        return account.Id;
    }
}
