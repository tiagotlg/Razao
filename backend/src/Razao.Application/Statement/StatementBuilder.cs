namespace Razao.Application.Statement;

/// <summary>
/// Lógica pura do extrato (sem banco): o handler busca os dados, aqui só tem conta.
/// Por isso é testada em Razao.Application.Tests sem Postgres.
/// </summary>
internal static class StatementBuilder
{
    /// <summary>
    /// Visão "Todos": quando as DUAS pernas de uma transferência estão na lista (as duas contas visíveis),
    /// elas viram uma linha neutra só (Kind = Transfer, SignedAmount = 0), a partir da perna de saída.
    /// Se só uma perna está na lista (a outra conta foi excluída), ela continua como lançamento normal.
    /// </summary>
    public static IReadOnlyList<StatementEntryDto> MergeTransfers(IReadOnlyList<StatementEntryDto> entries)
    {
        var legsByGroup = entries
            .Where(e => e.TransferGroupId is not null)
            .GroupBy(e => e.TransferGroupId!.Value)
            .ToDictionary(g => g.Key, g => g.ToList());

        var merged = new List<StatementEntryDto>(entries.Count);
        var done = new HashSet<Guid>();

        foreach (var entry in entries)
        {
            if (entry.TransferGroupId is not Guid group || legsByGroup[group].Count < 2)
            {
                merged.Add(entry);
                continue;
            }

            if (!done.Add(group))
                continue; // segunda perna: o par já virou uma linha neutra

            var outLeg = legsByGroup[group].Single(l => l.Kind == StatementEntryKind.TransferOut);
            merged.Add(outLeg with { Kind = StatementEntryKind.Transfer, SignedAmount = 0 });
        }

        return merged;
    }

    /// <summary>
    /// Agrupa os lançamentos por dia e calcula o "saldo do dia" (saldo corrente).
    /// </summary>
    /// <param name="openingBalance">Saldo antes do primeiro dia do mês.</param>
    /// <param name="entries">Lançamentos do mês, já ordenados por data e hora de criação.</param>
    /// <returns>Um item por dia com movimento, do mais recente para o mais antigo.</returns>
    public static IReadOnlyList<StatementDayDto> BuildDays(decimal openingBalance, IReadOnlyList<StatementEntryDto> entries)
    {
        var balance = openingBalance;
        var days = new List<StatementDayDto>();

        foreach(var day in entries.GroupBy(e => e.Date))
        {
            balance += day.Sum(e =>e.SignedAmount);
            days.Add(new StatementDayDto(day.Key, balance, day.ToList()));
        }

        days.Reverse();
        return days;
    }
}
