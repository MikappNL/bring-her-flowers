using Quests.Server.Helpers.Extensions;
using Quests.Server.Logic.Quests;
using Quests.Server.Models.Requests;

namespace Quests.Server.Endpoints;

public static class QuestEndpoints
{
    public static void MapQuestEndpoints(this RouteGroupBuilder api)
    {
        var quests = api.MapGroup("/quests").RequireAuthorization();

        quests.MapGet("", async (QuestService service, CancellationToken ct) => ApiResults.Ok(await service.ListAsync(ct)));

        quests.MapPost("", async (QuestRequest request, QuestService service, CancellationToken ct) =>
                ApiResults.Ok(await service.CreateAsync(request, ct)))
            .Validate<QuestRequest>();

        quests.MapPut("/{questId:guid}", async (Guid questId, QuestRequest request, QuestService service, CancellationToken ct) =>
                ApiResults.Ok(await service.UpdateAsync(questId, request, ct)))
            .Validate<QuestRequest>();

        quests.MapPost("/{questId:guid}/complete", async (Guid questId, QuestService service, CancellationToken ct) =>
            ApiResults.Ok(await service.CompleteAsync(questId, ct)));

        quests.MapPut("/{questId:guid}/going", async (Guid questId, QuestService service, CancellationToken ct) =>
            ApiResults.Ok(await service.GoAsync(questId, ct)));

        quests.MapDelete("/{questId:guid}/going", async (Guid questId, QuestService service, CancellationToken ct) =>
            ApiResults.Ok(await service.NotGoingAsync(questId, ct)));

        quests.MapPost("/{questId:guid}/reopen", async (Guid questId, QuestService service, CancellationToken ct) =>
            ApiResults.Ok(await service.ReopenAsync(questId, ct)));

        quests.MapDelete("/{questId:guid}", async (Guid questId, QuestService service, CancellationToken ct) =>
        {
            await service.DeleteAsync(questId, ct);
            return TypedResults.NoContent();
        });
    }
}
