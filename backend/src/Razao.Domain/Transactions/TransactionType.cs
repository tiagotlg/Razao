namespace Razao.Domain.Transactions;

public enum TransactionType
{
    Income,       // Receita  (+)
    Expense,      // Despesa  (-)
    TransferIn,   // Entrada de transferência entre contas (+)
    TransferOut   // Saída de transferência entre contas   (-)
}
