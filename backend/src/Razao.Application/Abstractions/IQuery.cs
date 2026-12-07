namespace Razao.Application.Abstractions;

/// <summary>
/// Marcador de uma operação que apenas LÊ dados, sem efeitos colaterais.
/// <typeparamref name="TResponse"/> normalmente é um DTO pronto para a tela.
/// </summary>
public interface IQuery<TResponse>
{
}
