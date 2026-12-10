namespace Razao.Application.Common;

internal static class ClockExtensions
{
    /// <summary>
    /// "Hoje" no fuso local do servidor. Usar TimeProvider (em vez de DateTime.Today)
    /// permite congelar a data nos testes.
    /// </summary>
    public static DateOnly Today(this TimeProvider clock) => DateOnly.FromDateTime(clock.GetLocalNow().DateTime);
}
