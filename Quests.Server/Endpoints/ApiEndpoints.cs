namespace Quests.Server.Endpoints;

public static class ApiEndpoints
{
    public static void MapApiEndpoints(this WebApplication app)
    {
        var api = app.MapGroup("/api/v1");
        api.MapAuthEndpoints();
        api.MapMeEndpoints();
        api.MapQuestEndpoints();
        api.MapPlaceEndpoints();
        api.MapInviteEndpoints();
        api.MapCrewEndpoints();
        api.MapFriendEndpoints();
        api.MapHomeEndpoints();
        api.MapAdminEndpoints();
    }
}
