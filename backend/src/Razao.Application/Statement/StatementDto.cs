namespace Razao.Application.Statement;

/// <summary>
/// Income/Expense/TransferIn/TransferOut: linha normal com sinal.
/// Transfer: linha neutra do "Todos" (as duas pernas visíveis viram uma só, como no livro Diário).
/// </summary>
public enum StatementEntryKind { Income, Expense, TransferIn, TransferOut, Transfer }

/// <param name="AccountId">null = "Todos".</param>
/// <param name="OpeningBalance">Saldo no último dia do mês anterior.</param>
/// <param name="ClosingBalance">Saldo no último dia do mês ("Saldo em 31/12").</param>
/// <param name="Days">Só dias com movimento, do mais recente para o mais antigo.</param>
public sealed record StatementDto(
    Guid? AccountId, int Year, int Month,
    decimal OpeningBalance, decimal ClosingBalance,
    IReadOnlyList<StatementDayDto> Days);

/// <param name="Balance">"Saldo do dia": saldo depois de todos os lançamentos do dia.</param>
public sealed record StatementDayDto(DateOnly Date, decimal Balance, IReadOnlyList<StatementEntryDto> Entries);

/// <param name="Amount">Sempre positivo.</param>
/// <param name="SignedAmount">Efeito no saldo (0 na linha neutra de transferência).</param>
/// <param name="CounterpartAccountName">Em transferências: a outra conta (no "Transfer", a conta de destino).</param>
/// <param name="CounterpartDeleted">A outra conta foi excluída → "Poupança antiga (excluída)".</param>
public sealed record StatementEntryDto(
    Guid Id, StatementEntryKind Kind, DateOnly Date, string Description,
    decimal Amount, decimal SignedAmount,
    Guid AccountId, string AccountName,
    Guid? CategoryId, string? CategoryName, string? CategoryIcon, string? CategoryColor,
    Guid? CounterpartAccountId, string? CounterpartAccountName, bool CounterpartDeleted,
    Guid? TransferGroupId);
