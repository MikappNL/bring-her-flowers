using System.Security.Claims;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Interfaces;

namespace Quests.Server.Logic.Accounts;

public sealed class CurrentUser : ICurrentUser
{
    private readonly IHttpContextAccessor _http;

    public CurrentUser(IHttpContextAccessor http)
    {
        _http = http;
    }

    public Guid RequireUserId() =>
        Guid.TryParse(_http.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
            ? id
            : throw new UnauthorizedAccessException(Messages.SignedOut);

    public Guid? SessionId =>
        Guid.TryParse(_http.HttpContext?.User.FindFirstValue(SessionAuthentication.SessionClaim), out var id) ? id : null;
}
