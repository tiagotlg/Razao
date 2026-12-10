using Razao.Domain.Common;

namespace Razao.Application.Statement;

public static class StatementErrors
{
    public static readonly Error InvalidPeriod = Error.Validation("Statement.InvalidPeriod", "Período inválido: use mês de 1 a 12 e ano entre 2000 e 2100.");
}
