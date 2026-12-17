using Quests.Server.Helpers.Extensions;
using Quests.Server.Logic.Friends;
using Quests.Server.Models.Requests;

namespace Quests.Server.Endpoints;

public static class FriendEndpoints
{
    public static void MapFriendEndpoints(this RouteGroupBuilder api)
    {
        var friends = api.MapGroup("/friends").RequireAuthorization();

        friends.MapGet("", async (FriendService service, CancellationToken ct) => ApiResults.Ok(await service.ListAsync(ct)));

        friends.MapDelete("/{friendId:guid}", async (Guid friendId, FriendService service, CancellationToken ct) =>
        {
            await service.RemoveAsync(friendId, ct);
            return TypedResults.NoContent();
        });

        friends.MapPost("/{friendId:guid}/crew", async (Guid friendId, FriendService service, CancellationToken ct) =>
            ApiResults.Ok(await service.CrewForAsync(friendId, ct)));

        friends.MapPost("/requests", async (FriendAskRequest request, FriendService service, CancellationToken ct) =>
            {
                await service.AskAsync(request, ct);
                return TypedResults.NoContent();
            })
            .Validate<FriendAskRequest>();

        friends.MapPost("/requests/{requestId:guid}/accept", async (Guid requestId, FriendService service, CancellationToken ct) =>
            ApiResults.Ok(await service.AcceptAsync(requestId, ct)));

        friends.MapDelete("/requests/{requestId:guid}", async (Guid requestId, FriendService service, CancellationToken ct) =>
        {
            await service.DeclineAsync(requestId, ct);
            return TypedResults.NoContent();
        });

        friends.MapPut("/blocks/{userId:guid}", async (Guid userId, FriendService service, CancellationToken ct) =>
        {
            await service.BlockAsync(userId, ct);
            return TypedResults.NoContent();
        });

        friends.MapDelete("/blocks/{userId:guid}", async (Guid userId, FriendService service, CancellationToken ct) =>
        {
            await service.UnblockAsync(userId, ct);
            return TypedResults.NoContent();
        });

        var links = api.MapGroup("/friend-links").RequireRateLimiting(RateLimitPolicies.Invites);

        links.MapPost("", async (FriendService service, CancellationToken ct) => ApiResults.Ok(await service.CreateLinkAsync(ct)))
            .RequireAuthorization();

        // Without login: whoever opens the link sees who sent it before choosing a name.
        links.MapGet("/{code}", async (string code, FriendService service, CancellationToken ct) =>
            ApiResults.Ok(await service.PreviewLinkAsync(code, ct)));

        links.MapPost("/{code}/accept", async (string code, FriendService service, CancellationToken ct) =>
                ApiResults.Ok(await service.AcceptLinkAsync(code, ct)))
            .RequireAuthorization();
    }
}
