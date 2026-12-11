using Razao.Domain.Common;

namespace Razao.Application.Common;

/// <summary>Um mês de referência (extrato, dashboard). Sem ano/mês informados = mês atual.</summary>
internal sealed record MonthPeriod(int Year, int Month)
{
    public DateOnly FirstDay => new(Year, Month, 1);
    public DateOnly LastDay => FirstDay.AddMonths(1).AddDays(-1);

    public static Result<MonthPeriod> Resolve(int? year, int? month, TimeProvider clock)
    {
        var today = clock.Today();
        var y = year ?? today.Year;
        var m = month ?? today.Month;

        if (m is < 1 or > 12 || y is < 2000 or > 2100)
            return PeriodErrors.Invalid;

        return new MonthPeriod(y, m);
    }
}

public static class PeriodErrors
{
    public static readonly Error Invalid = Error.Validation("Period.Invalid", "Período inválido: use mês de 1 a 12 e ano entre 2000 e 2100.");
}
