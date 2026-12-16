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

        me.MapDelete("", async (MeService service, CancellationToken ct) =>
        {
            await service.DeleteAsync(ct);
            return TypedResults.NoContent();
        });

        me.MapPost("/email", async (EmailRequest request, EmailCodeService service, CancellationToken ct) =>
            {
                await service.SendAddressCodeAsync(request.Email, ct);
                return TypedResults.NoContent();
            })
            .Validate<EmailRequest>()
            .RequireRateLimiting(RateLimitPolicies.Codes);

        me.MapPost("/email/confirm", async (EmailCodeRequest request, EmailCodeService service, CancellationToken ct) =>
                ApiResults.Ok(await service.ConfirmAddressAsync(request.Email, request.Code, ct)))
            .Validate<EmailCodeRequest>()
            .RequireRateLimiting(RateLimitPolicies.Codes);
    }
}
