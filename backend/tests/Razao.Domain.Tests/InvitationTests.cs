using Razao.Domain.Users;

namespace Razao.Domain.Tests;

public class InvitationTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 21, 15, 0, 0, TimeSpan.Zero);

    private static Invitation NewInvitation() => Invitation.Create(" Pai@Exemplo.com ", "hash", Now);

    [Fact]
    public void Create_NormalizesEmail_AndExpiresIn7Days()
    {
        var invitation = NewInvitation();

        Assert.Equal("pai@exemplo.com", invitation.Email);
        Assert.Equal(Now.AddDays(7), invitation.ExpiresAt);
        Assert.Null(invitation.AcceptedAt);
    }

    [Fact]
    public void Accept_WhenValid_MarksAsUsed()
    {
        var invitation = NewInvitation();

        Assert.True(invitation.Accept(Now.AddDays(1)).IsSuccess);
        Assert.Equal(Now.AddDays(1), invitation.AcceptedAt);
    }

    [Fact]
    public void Accept_Twice_Fails_AndKeepsFirstDate()
    {
        var invitation = NewInvitation();
        invitation.Accept(Now.AddDays(1));

        var result = invitation.Accept(Now.AddDays(2));

        Assert.Equal(InvitationErrors.AlreadyUsed, result.Error);
        Assert.Equal(Now.AddDays(1), invitation.AcceptedAt);
    }

    [Fact]
    public void Accept_AfterExpiration_Fails_AndIsNotUsed()
    {
        var invitation = NewInvitation();

        var result = invitation.Accept(Now.AddDays(8));

        Assert.Equal(InvitationErrors.Expired, result.Error);
        Assert.Null(invitation.AcceptedAt);
    }

    [Fact]
    public void Accept_UsedAndExpired_SaysAlreadyUsed()
    {
        var invitation = NewInvitation();
        invitation.Accept(Now.AddDays(1));

        Assert.Equal(InvitationErrors.AlreadyUsed, invitation.Accept(Now.AddDays(30)).Error);
    }
}
