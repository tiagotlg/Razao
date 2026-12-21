using Microsoft.AspNetCore.Identity;

namespace Razao.Infrastructure.Identity;

/// <summary>Mensagens das regras de senha em português (o padrão do Identity é inglês).</summary>
internal sealed class PortugueseIdentityErrors : IdentityErrorDescriber
{
    public override IdentityError PasswordTooShort(int length) =>
        Error(nameof(PasswordTooShort), $"A senha precisa ter pelo menos {length} caracteres.");
    public override IdentityError PasswordRequiresDigit() => Error(nameof(PasswordRequiresDigit), "A senha precisa ter um número.");
    public override IdentityError PasswordRequiresLower() => Error(nameof(PasswordRequiresLower), "A senha precisa ter uma letra minúscula.");
    public override IdentityError PasswordRequiresUpper() => Error(nameof(PasswordRequiresUpper), "A senha precisa ter uma letra maiúscula.");
    public override IdentityError PasswordRequiresNonAlphanumeric() =>
        Error(nameof(PasswordRequiresNonAlphanumeric), "A senha precisa ter um símbolo (ex.: @, #, !).");

    private static IdentityError Error(string code, string description) => new() { Code = code, Description = description };
}
