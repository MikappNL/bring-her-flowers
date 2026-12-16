using Quests.Server.Helpers.Extensions;
using Quests.Server.Logic.Admin;

namespace Quests.Server.Endpoints;

public static class AdminEndpoints
{
    public static void MapAdminEndpoints(this RouteGroupBuilder api)
    {
        var admin = api.MapGroup("/admin").RequireAuthorization();

        admin.MapGet("/stats", async (AdminService service, CancellationToken ct) => ApiResults.Ok(await service.StatsAsync(ct)));
    }
}
