namespace Razao.Domain.Common;

/// <summary>
/// Dado que pertence a um usuário. O domínio não preenche o dono: quem faz isso é o AppDbContext, ao salvar,
/// e é ele também que filtra todas as consultas pelo usuário logado.
/// </summary>
public interface IOwned
{
    string UserId { get; }
}
