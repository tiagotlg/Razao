namespace Razao.Application.Abstractions;

/// <summary>
/// Nomes dos filtros globais do EF (named query filters, EF Core 10).
/// Ficam na Application porque é aqui que as queries decidem quando ignorar um filtro
/// (ex.: mostrar "Conta X (excluída)" no extrato da outra conta).
/// </summary>
public static class QueryFilters
{
    public const string SoftDelete = "SoftDelete";
}
