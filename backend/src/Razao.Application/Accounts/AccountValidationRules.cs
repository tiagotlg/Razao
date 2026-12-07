using FluentValidation;

namespace Razao.Application.Accounts;

internal static class AccountValidationRules
{
    public const int NameMaxLength = 100;
    public const int InstitutionMaxLength = 100;

    public static IRuleBuilderOptions<T, string?> HexColor<T>(this IRuleBuilder<T, string?> rule) =>
        rule.Matches("^#[0-9a-fA-F]{6}$").WithMessage("Cor deve estar no formato #RRGGBB.");
}
