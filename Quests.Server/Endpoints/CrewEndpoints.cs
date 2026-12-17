using Quests.Server.Helpers.Extensions;
using Quests.Server.Logic.Quests;
using Quests.Server.Models.Requests;

namespace Quests.Server.Endpoints;

public static class CrewEndpoints
{
    public static void MapCrewEndpoints(this RouteGroupBuilder api)
    {
        var crews = api.MapGroup("/crews").RequireAuthorization();

        crews.MapGet("", async (CrewService service, CancellationToken ct) => ApiResults.Ok(await service.ListAsync(ct)));

        crews.MapPost("", async (CrewRequest request, CrewService service, CancellationToken ct) =>
                ApiResults.Ok(await service.CreateAsync(request, ct)))
            .Validate<CrewRequest>();

        crews.MapPut("/{crewId:guid}", async (Guid crewId, CrewRequest request, CrewService service, CancellationToken ct) =>
                ApiResults.Ok(await service.RenameAsync(crewId, request, ct)))
            .Validate<CrewRequest>();

        crews.MapPut("/{crewId:guid}/look", async (Guid crewId, CrewLookRequest request, CrewService service, CancellationToken ct) =>
                ApiResults.Ok(await service.SetLookAsync(crewId, request, ct)))
            .Validate<CrewLookRequest>();

        crews.MapPut("/{crewId:guid}/hangout", async (Guid crewId, HangoutRequest request, CrewService service, CancellationToken ct) =>
                ApiResults.Ok(await service.SetHangoutAsync(crewId, request, ct)))
            .Validate<HangoutRequest>();

        crews.MapDelete("/{crewId:guid}/hangout", async (Guid crewId, CrewService service, CancellationToken ct) =>
        {
            await service.RemoveHangoutAsync(crewId, ct);
            return TypedResults.NoContent();
        });

        crews.MapDelete("/{crewId:guid}/members/{memberId:guid}", async (Guid crewId, Guid memberId, CrewService service, CancellationToken ct) =>
        {
            await service.RemoveMemberAsync(crewId, memberId, ct);
            return TypedResults.NoContent();
        });

        var invites = api.MapGroup("/crew-invites").RequireRateLimiting(RateLimitPolicies.Invites);

        // Without login: whoever opens the link sees which crew it is before choosing a name.
        invites.MapGet("/{code}", async (string code, CrewService service, CancellationToken ct) =>
            ApiResults.Ok(await service.PreviewAsync(code, ct)));

        invites.MapPost("/{code}/join", async (string code, CrewService service, CancellationToken ct) =>
                ApiResults.Ok(await service.JoinAsync(code, ct)))
            .RequireAuthorization();
    }
}
