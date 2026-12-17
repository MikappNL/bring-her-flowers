using Quests.Server.Helpers.Extensions;
using Quests.Server.Logic.Homes;
using Quests.Server.Models.Requests;

namespace Quests.Server.Endpoints;

public static class HomeEndpoints
{
    public static void MapHomeEndpoints(this RouteGroupBuilder api)
    {
        var home = api.MapGroup("/home").RequireAuthorization();

        home.MapGet("", async (HomeService service, CancellationToken ct) => ApiResults.Ok(await service.GetAsync(ct)));

        home.MapPut("", async (HomeRequest request, HomeService service, CancellationToken ct) => ApiResults.Ok(await service.SetAsync(request, ct)))
            .Validate<HomeRequest>();

        home.MapDelete("", async (HomeService service, CancellationToken ct) =>
        {
            await service.HideAsync(ct);
            return TypedResults.NoContent();
        });

        home.MapPost("/checked", async (HomeService service, CancellationToken ct) =>
        {
            await service.CheckedAsync(ct);
            return TypedResults.NoContent();
        });

        api.MapGet("/homes", async (HomeService service, CancellationToken ct) => ApiResults.Ok(await service.SeenAsync(ct)))
            .RequireAuthorization();
    }
}
