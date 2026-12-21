namespace Razao.Application.Users;

public sealed record UsersOverviewDto(IReadOnlyList<UserDto> Users, IReadOnlyList<InvitationDto> PendingInvitations);
public sealed record UserDto(string Id, string Email);
public sealed record InvitationDto(Guid Id, string Email, DateTimeOffset ExpiresAt, bool IsExpired);

/// <summary>O código aparece só nesta resposta: depois dela, nem o banco sabe qual é.</summary>
public sealed record InvitationCreatedDto(string Email, string Token, DateTimeOffset ExpiresAt);
public sealed record PasswordResetCodeDto(string Code);
