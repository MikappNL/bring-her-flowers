using Microsoft.AspNetCore.Http.HttpResults;
using Quests.Server.Models.Shared;

namespace Quests.Server.Helpers.Extensions;

public static class ApiResults
{
    public static Ok<ApiResponse<T>> Ok<T>(T data) => TypedResults.Ok(ApiResponse<T>.Success(data));
}
