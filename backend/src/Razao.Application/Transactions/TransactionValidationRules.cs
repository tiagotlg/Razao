using FluentValidation;

namespace Razao.Application.Transactions;

internal static class TransactionValidationRules
{
    public const int DescriptionMaxLength = 200;
    public const int NotesMaxLength = 1000;

    public static IRuleBuilderOptions<T, decimal> ValidAmount<T>(this IRuleBuilder<T, decimal> rule) =>
        rule.GreaterThan(0).WithMessage("O valor deve ser maior que zero.")
            .PrecisionScale(18, 2, ignoreTrailingZeros: true).WithMessage("Use no máximo 2 casas decimais.");
}
