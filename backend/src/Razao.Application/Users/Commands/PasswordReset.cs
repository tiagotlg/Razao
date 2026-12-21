using FluentValidation;
using Razao.Application.Abstractions;
using Razao.Domain.Common;

namespace Razao.Application.Users.Commands;

public sealed record CreatePasswordResetCodeCommand(string UserId) : ICommand<PasswordResetCodeDto>;

internal sealed class CreatePasswordResetCodeHandler(IUserAccounts users)
    : ICommandHandler<CreatePasswordResetCodeCommand, PasswordResetCodeDto>
{
    public async Task<Result<PasswordResetCodeDto>> Handle(CreatePasswordResetCodeCommand command, CancellationToken cancellationToken)
    {
        var code = await users.CreatePasswordResetCodeAsync(command.UserId);
        return code.IsSuccess ? new PasswordResetCodeDto(code.Value) : code.Error!;
    }
}

public sealed record ResetPasswordCommand(string Code, string NewPassword) : ICommand<bool>;

internal sealed class ResetPasswordValidator : AbstractValidator<ResetPasswordCommand>
{
    public ResetPasswordValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(2000);
        RuleFor(x => x.NewPassword).NotEmpty().MaximumLength(128);
    }
}

internal sealed class ResetPasswordHandler(IUserAccounts users) : ICommandHandler<ResetPasswordCommand, bool>
{
    public async Task<Result<bool>> Handle(ResetPasswordCommand command, CancellationToken cancellationToken)
    {
        var result = await users.ResetPasswordAsync(command.Code, command.NewPassword);
        return result.IsSuccess ? true : result.Error!;
    }
}
