using Quests.Server.Helpers.Extensions;
using Quests.Server.Logic.Accounts;
using Quests.Server.Models.Requests;

namespace Quests.Server.Endpoints;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this RouteGroupBuilder api)
    {
        var auth = api.MapGroup("/auth");

        auth.MapPost("/guest", async (StartAsGuestRequest request, AccountService accounts, CancellationToken ct) =>
                ApiResults.Ok(await accounts.StartAsGuestAsync(request, ct)))
            .Validate<StartAsGuestRequest>()
            .RequireRateLimiting(RateLimitPolicies.Guests);

        auth.MapPost("/sign-out", async (AccountService accounts, CancellationToken ct) =>
            {
                await accounts.SignOutAsync(ct);
                return TypedResults.NoContent();
            })
            .RequireAuthorization();
    }
}
