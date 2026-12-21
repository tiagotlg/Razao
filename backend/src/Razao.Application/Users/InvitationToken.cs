using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;

namespace Razao.Application.Users;

/// <summary>Código secreto que vai no link do convite. No banco fica só o hash.</summary>
internal static class InvitationToken
{
    public static string Generate() => Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(32));

    /// <summary>SHA-256 basta aqui (sem o hash lento das senhas), porque o código é aleatório e impossível de adivinhar.</summary>
    public static string Hash(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
