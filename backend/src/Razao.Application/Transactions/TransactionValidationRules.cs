using FluentValidation;
using Razao.Application.Common;

namespace Razao.Application.Transactions;

internal static class TransactionValidationRules
{
    public const int DescriptionMaxLength = 200;
    public const int NotesMaxLength = 1000;

    /// <summary>
    /// Receita e despesa precisam de categoria (ela identifica o lançamento nas listas e no Dashboard).
    /// O domínio e o banco ainda aceitam sem categoria: são os lançamentos antigos, de antes desta regra.
    /// </summary>
    public static IRuleBuilderOptions<T, Guid?> RequiredCategory<T>(this IRuleBuilder<T, Guid?> rule) =>
        rule.NotEmpty().WithMessage("Escolha a categoria.");

    public static IRuleBuilderOptions<T, decimal> ValidAmount<T>(this IRuleBuilder<T, decimal> rule) =>
        rule.GreaterThan(0).WithMessage("O valor deve ser maior que zero.")
            .PrecisionScale(18, 2, ignoreTrailingZeros: true).WithMessage("Use no máximo 2 casas decimais.");

    /// <summary>
    /// Enquanto a aba "Futuros" não existe, lançamentos não podem ter data futura
    /// (protege contra erro de digitação e mantém o saldo do extrato/dashboard real).
    /// </summary>
    public static IRuleBuilderOptions<T, DateOnly> NotInFuture<T>(this IRuleBuilder<T, DateOnly> rule, TimeProvider clock) =>
        rule.Must(date => date <= clock.Today()).WithMessage("A data não pode ser futura.");
}
