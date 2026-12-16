using Quests.Server.Helpers.Extensions;
using Quests.Server.Logic.Quests;

namespace Quests.Server.Endpoints;

public static class InviteEndpoints
{
    public static void MapInviteEndpoints(this RouteGroupBuilder api)
    {
        var invites = api.MapGroup("/invites").RequireRateLimiting(RateLimitPolicies.Invites);

        // Without login: whoever opens the link sees what the quest is before choosing a name.
        invites.MapGet("/{code}", async (string code, InviteService service, CancellationToken ct) =>
            ApiResults.Ok(await service.PreviewAsync(code, ct)));

        invites.MapPost("/{code}/join", async (string code, InviteService service, CancellationToken ct) =>
                ApiResults.Ok(await service.JoinAsync(code, ct)))
            .RequireAuthorization();
    }
}
