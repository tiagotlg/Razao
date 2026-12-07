using FluentValidation;
using Razao.Application.Abstractions;
using Razao.Domain.Accounts;
using Razao.Domain.Common;

namespace Razao.Application.Accounts.Commands;

public sealed record CreateAccountCommand(
    string Name, AccountType Type, string? Institution, decimal InitialBalance, string? Color)
    : ICommand<Guid>;

internal sealed class CreateAccountValidator : AbstractValidator<CreateAccountCommand>
{
    public CreateAccountValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(AccountValidationRules.NameMaxLength);
        RuleFor(x => x.Type).IsInEnum();
        RuleFor(x => x.Institution).MaximumLength(AccountValidationRules.InstitutionMaxLength);
        RuleFor(x => x.Color).HexColor().When(x => x.Color is not null);
    }
}

internal sealed class CreateAccountHandler(IAppDbContext db) : ICommandHandler<CreateAccountCommand, Guid>
{
    public async Task<Result<Guid>> Handle(CreateAccountCommand command, CancellationToken cancellationToken)
    {
        var result = Account.Create(command.Name, command.Type, command.Institution, command.InitialBalance, command.Color);
        if (result.IsFailure)
            return result.Error!;

        db.Accounts.Add(result.Value);
        await db.SaveChangesAsync(cancellationToken);
        return result.Value.Id;
    }
}
