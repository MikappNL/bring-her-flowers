using Quests.Server.Helpers.Extensions;
using Quests.Server.Logic.Places;

namespace Quests.Server.Endpoints;

public static class PlaceEndpoints
{
    public static void MapPlaceEndpoints(this RouteGroupBuilder api)
    {
        var places = api.MapGroup("/places").RequireAuthorization().RequireRateLimiting(RateLimitPolicies.Places);

        places.MapGet("", async (string query, double latitude, double longitude, PlaceSearch search, CancellationToken ct) =>
            ApiResults.Ok(query.Trim().Length < 3 || query.Length > 200 ? [] : await search.SearchAsync(query.Trim(), latitude, longitude, ct)));

        places.MapGet("/at", async (double latitude, double longitude, PlaceSearch search, CancellationToken ct) =>
            ApiResults.Ok(await search.AtAsync(latitude, longitude, ct)));
    }
}
