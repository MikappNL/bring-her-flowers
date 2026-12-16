using System.Globalization;
using System.Text.Json;
using Quests.Server.Helpers.Localization;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Places;

/// <summary>
/// Address search through Photon (komoot) over OpenStreetMap: free for fair use, without a key. It goes through this
/// server rather than from the browser, so Photon never sees who searches. It is only a help: a pin can always be put
/// by moving the map, so a failure gives nothing rather than an error.
/// </summary>
public sealed class PlaceSearch
{
    public const string BaseAddress = "https://photon.komoot.io";

    private readonly HttpClient _http;
    private readonly ILogger<PlaceSearch> _logger;

    public PlaceSearch(HttpClient http, ILogger<PlaceSearch> logger)
    {
        _http = http;
        _logger = logger;
    }

    public async Task<List<PlaceResult>> SearchAsync(string query, double latitude, double longitude, CancellationToken ct)
    {
        var features = await GetFeaturesAsync(
            $"/api/?q={Uri.EscapeDataString(query)}&lat={Number(latitude)}&lon={Number(longitude)}&limit=5{LanguageParameter()}", ct);
        return features
            .Select(ToPlace)
            .Where(place => place.Label.Length > 0)
            .DistinctBy(place => place.Label)
            .ToList();
    }

    public async Task<PlaceResult?> AtAsync(double latitude, double longitude, CancellationToken ct)
    {
        var features = await GetFeaturesAsync($"/reverse?lat={Number(latitude)}&lon={Number(longitude)}{LanguageParameter()}", ct);
        return features.Select(ToPlace).FirstOrDefault(place => place.Label.Length > 0);
    }

    private async Task<List<JsonElement>> GetFeaturesAsync(string path, CancellationToken ct)
    {
        try
        {
            using var document = JsonDocument.Parse(await _http.GetStringAsync(path, ct));
            return document.RootElement.GetProperty("features").EnumerateArray().Select(f => f.Clone()).ToList();
        }
        catch (Exception exception) when (exception is HttpRequestException or JsonException or TaskCanceledException or KeyNotFoundException)
        {
            if (ct.IsCancellationRequested) throw;
            _logger.LogWarning(exception, "The address search did not answer.");
            return [];
        }
    }

    private static PlaceResult ToPlace(JsonElement feature)
    {
        var coordinates = feature.GetProperty("geometry").GetProperty("coordinates");
        return new PlaceResult(PlaceLabel.From(feature.GetProperty("properties")), coordinates[1].GetDouble(), coordinates[0].GetDouble());
    }

    // Photon speaks English but not Dutch; without a language it gives the local names, which in the Netherlands are Dutch.
    private static string LanguageParameter() => Text.Current == Text.English ? "&lang=en" : "";

    private static string Number(double value) => value.ToString("0.######", CultureInfo.InvariantCulture);
}
