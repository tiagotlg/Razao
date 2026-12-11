namespace Razao.Domain.Accounts;

/// <summary>O app não controla dinheiro físico: saque é lançado como despesa (categoria "Saque").</summary>
public enum AccountType
{
    Checking,   // Conta corrente
    Savings,    // Poupança
    Digital     // Conta de pagamento (ex.: PicPay, Mercado Pago)
}
