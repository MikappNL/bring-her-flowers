using Quests.Server.Helpers.Extensions;
using Quests.Server.Logic.Accounts;
using Quests.Server.Models.Requests;

namespace Quests.Server.Endpoints;

public static class MeEndpoints
{
    public static void MapMeEndpoints(this RouteGroupBuilder api)
    {
        var me = api.MapGroup("/me").RequireAuthorization();

        me.MapGet("", async (MeService service, CancellationToken ct) => ApiResults.Ok(await service.GetAsync(ct)));

        me.MapPatch("", async (UpdateMeRequest request, MeService service, CancellationToken ct) =>
                ApiResults.Ok(await service.UpdateAsync(request, ct)))
            .Validate<UpdateMeRequest>();
    }
}
