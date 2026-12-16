using Quests.Server.Helpers.Extensions;
using Quests.Server.Logic.Accounts;
using Quests.Server.Logic.Authenticator;
using Quests.Server.Logic.Passkeys;
using Quests.Server.Logic.Push;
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

        me.MapPost("/authenticator", async (AuthenticatorService service, CancellationToken ct) =>
            ApiResults.Ok(await service.StartAsync(ct)));

        me.MapPost("/authenticator/confirm", async (AuthenticatorCodeRequest request, AuthenticatorService service, CancellationToken ct) =>
                ApiResults.Ok(await service.ConfirmAsync(request.Code, ct)))
            .Validate<AuthenticatorCodeRequest>()
            .RequireRateLimiting(RateLimitPolicies.Codes);

        me.MapDelete("/authenticator", async (AuthenticatorService service, CancellationToken ct) =>
            ApiResults.Ok(await service.DisableAsync(ct)));

        me.MapGet("/passkeys", async (PasskeyService service, CancellationToken ct) => ApiResults.Ok(await service.GetAsync(ct)));

        me.MapPost("/passkeys/options", async (PasskeyService service, HttpContext http, CancellationToken ct) =>
            ApiResults.Ok(await service.StartAddingAsync(http, ct)));

        me.MapPost("/passkeys", async (AddPasskeyRequest request, PasskeyService service, HttpContext http, CancellationToken ct) =>
                ApiResults.Ok(await service.AddAsync(request, http, ct)))
            .Validate<AddPasskeyRequest>();

        me.MapDelete("/passkeys/{id:guid}", async (Guid id, PasskeyService service, CancellationToken ct) =>
        {
            await service.RemoveAsync(id, ct);
            return TypedResults.NoContent();
        });

        // The app on a phone says where its notifications go; it belongs to this session, so signing out ends it.
        me.MapPut("/push-token", async (PushTokenRequest request, PushDevices devices, CancellationToken ct) =>
            {
                await devices.RegisterAsync(request.Token.Trim(), ct);
                return TypedResults.NoContent();
            })
            .Validate<PushTokenRequest>();
    }
}
