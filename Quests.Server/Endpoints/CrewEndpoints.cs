using Quests.Server.Helpers.Extensions;
using Quests.Server.Logic.Quests;

namespace Quests.Server.Endpoints;

public static class CrewEndpoints
{
    public static void MapCrewEndpoints(this RouteGroupBuilder api)
    {
        var crew = api.MapGroup("/crew").RequireAuthorization();

        crew.MapGet("", async (CrewService service, CancellationToken ct) => ApiResults.Ok(await service.ListAsync(ct)));

        crew.MapDelete("/{memberId:guid}", async (Guid memberId, CrewService service, CancellationToken ct) =>
        {
            await service.RemoveAsync(memberId, ct);
            return TypedResults.NoContent();
        });
    }
}
