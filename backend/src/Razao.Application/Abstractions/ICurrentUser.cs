namespace Razao.Application.Abstractions;

/// <summary>Quem está fazendo a requisição. A implementação real lê o token e fica na Api.</summary>
public interface ICurrentUser
{
    /// <summary>null = ninguém logado (ex.: tela de login, ferramentas do EF).</summary>
    string? Id { get; }
}
