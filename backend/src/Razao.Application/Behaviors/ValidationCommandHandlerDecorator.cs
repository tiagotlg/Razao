using FluentValidation;
using Razao.Application.Abstractions;
using Razao.Domain.Common;

namespace Razao.Application.Behaviors;

/// <summary>
/// Envolve qualquer command handler: roda os validadores do command antes do handler real.
/// Se algum falhar, devolve um Error de validação sem nem chamar o handler.
/// </summary>
internal sealed class ValidationCommandHandlerDecorator<TCommand, TResponse>(
    ICommandHandler<TCommand, TResponse> inner,
    IEnumerable<IValidator<TCommand>> validators)
    : ICommandHandler<TCommand, TResponse>
    where TCommand : ICommand<TResponse>
{
    public async Task<Result<TResponse>> Handle(TCommand command, CancellationToken cancellationToken)
    {
        foreach (var validator in validators)
        {
            var result = await validator.ValidateAsync(command, cancellationToken);
            if (!result.IsValid)
            {
                var failure = result.Errors[0];
                return Error.Validation($"Validation.{failure.PropertyName}", failure.ErrorMessage);
            }
        }

        return await inner.Handle(command, cancellationToken);
    }
}
