namespace Razao.Application.Abstractions;

/// <summary>
/// Marcador de uma operação que ALTERA o estado do sistema (criar, editar, excluir).
/// <typeparamref name="TResponse"/> é o que ela devolve em caso de sucesso (ex.: o Id criado).
/// </summary>
public interface ICommand<TResponse>
{
}
