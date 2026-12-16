namespace Quests.Server.Models.Shared;

/// <summary>The one response envelope the web app knows how to parse: <c>{ data, isSuccess, errors[] }</c>.</summary>
public sealed class ApiResponse<T>
{
    private ApiResponse(bool isSuccess, T? data, string[] errors)
    {
        IsSuccess = isSuccess;
        Data = data;
        Errors = errors;
    }

    public T? Data { get; }
    public bool IsSuccess { get; }
    public string[] Errors { get; }

    public static ApiResponse<T> Success(T data) => new(true, data, []);

    public static ApiResponse<T> Fail(params string[] errors) => new(false, default, errors);
}
