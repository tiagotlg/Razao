using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Common;
using Razao.Domain.Users;
using Razao.Infrastructure.Persistence;

namespace Razao.Infrastructure.Identity;

internal sealed class IdentityUserAccounts(UserManager<AppUser> users, AppDbContext db) : IUserAccounts
{
    public async Task<IReadOnlyList<UserAccount>> ListAsync(CancellationToken cancellationToken) =>
        await users.Users.OrderBy(u => u.Email).Select(u => new UserAccount(u.Id, u.Email!)).ToListAsync(cancellationToken);

    public async Task<bool> ExistsAsync(string email) => await users.FindByEmailAsync(email) is not null;

    public async Task<Result> CreateAsync(string email, string password)
    {
        // E-mail já confirmado: o convite foi entregue para esta pessoa.
        var user = new AppUser { UserName = email, Email = email, EmailConfirmed = true };
        DefaultCategories.AddFor(db, user.Id);

        // O UserManager usa este mesmo DbContext: o SaveChanges dele grava tudo na mesma transação.
        return ToResult(await users.CreateAsync(user, password));
    }

    public async Task<Result<string>> CreatePasswordResetCodeAsync(string userId)
    {
        var user = await users.FindByIdAsync(userId);
        if (user is null)
            return UserErrors.NotFound(userId);

        var token = await users.GeneratePasswordResetTokenAsync(user);
        return $"{user.Id}.{WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token))}"; // seguro para ir numa URL
    }

    public async Task<Result> ResetPasswordAsync(string code, string newPassword)
    {
        if (!TryParse(code, out var userId, out var token) || await users.FindByIdAsync(userId) is not { } user)
            return UserErrors.InvalidResetCode;

        var result = ToResult(await users.ResetPasswordAsync(user, token, newPassword));
        if (result.IsSuccess)
            await users.SetLockoutEndDateAsync(user, null); // quem errou a senha várias vezes já pode entrar

        return result;
    }

    private static bool TryParse(string code, out string userId, out string token)
    {
        (userId, token) = ("", "");
        if (code.Split('.', 2) is not [var id, var encoded])
            return false;

        try
        {
            (userId, token) = (id, Encoding.UTF8.GetString(WebEncoders.Base64UrlDecode(encoded)));
            return true;
        }
        catch (FormatException)
        {
            return false;
        }
    }

    private static Result ToResult(IdentityResult result)
    {
        if (result.Succeeded)
            return Result.Success();
        if (result.Errors.Any(e => e.Code == nameof(IdentityErrorDescriber.InvalidToken)))
            return UserErrors.InvalidResetCode;
        if (result.Errors.Any(e => e.Code is nameof(IdentityErrorDescriber.DuplicateEmail) or nameof(IdentityErrorDescriber.DuplicateUserName)))
            return UserErrors.AlreadyRegistered;

        return UserErrors.InvalidPassword(string.Join(" ", result.Errors.Select(e => e.Description)));
    }
}
