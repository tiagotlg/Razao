using Razao.Domain.Common;

namespace Razao.Api.Extensions;

/// <summary>
/// Converte o Result da Application em respostas HTTP.
/// Erros viram ProblemDetails (RFC 9457): { status, title, detail, code } — formato padrão que o Angular vai ler.
/// </summary>
public static class ResultExtensions
{
    public static IResult Match<T>(this Result<T> result, Func<T, IResult> onSuccess) =>
        result.IsSuccess ? onSuccess(result.Value) : result.Error!.ToProblem();

    public static IResult ToProblem(this Error error) =>
        Results.Problem(
            statusCode: ToStatusCode(error.Type),
            title: error.Type.ToString(),
            detail: error.Description,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });

    private static int ToStatusCode(ErrorType type) => type switch 
    {
        ErrorType.Validation => StatusCodes.Status400BadRequest,
        ErrorType.NotFound => StatusCodes.Status404NotFound,
        ErrorType.Conflict => StatusCodes.Status409Conflict,
        _ => StatusCodes.Status500InternalServerError
    };
    
}
