using System.Globalization;
using System.Text.Json;
using Quests.Server.Helpers.Localization;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Places;

/// <summary>
/// Address search through this server, so the services behind it never see who searches. Photon (komoot, over
/// OpenStreetMap) comes first: it knows places worldwide, shops and parks included. PDOK's Locatieserver (the Dutch
/// government's address register, free and without a key) answers when Photon gives nothing, which happens when
/// Photon's free server refuses ours. It is only a help: a pin can always be put by moving the map, so a failure gives
/// nothing rather than an error.
/// </summary>
public sealed class PlaceSearch
{
    public const string PhotonAddress = "https://photon.komoot.io";
    public const string PdokAddress = "https://api.pdok.nl/bzk/locatieserver/search/v3_1";

    // Addresses, streets, towns and postcodes: PDOK's other kinds (parcels, water boards) are no place to meet.
    private const string PdokKinds = "&fq=type:(adres%20OR%20weg%20OR%20woonplaats%20OR%20postcode)&fl=weergavenaam%20centroide_ll";

    private readonly HttpClient _http;
    private readonly ILogger<PlaceSearch> _logger;

    public PlaceSearch(HttpClient http, ILogger<PlaceSearch> logger)
    {
        _http = http;
        _logger = logger;
    }

    public async Task<List<PlaceResult>> SearchAsync(string query, double latitude, double longitude, CancellationToken ct)
    {
        var near = $"lat={Number(latitude)}&lon={Number(longitude)}";
        var places = await PhotonAsync($"/api/?q={Uri.EscapeDataString(query)}&{near}&limit=5{LanguageParameter()}", ct);
        if (places.Count == 0)
            places = await PdokAsync($"/free?q={Uri.EscapeDataString(query)}&{near}&rows=5{PdokKinds}", ct);
        return places.DistinctBy(place => place.Label).ToList();
    }

    public async Task<PlaceResult?> AtAsync(double latitude, double longitude, CancellationToken ct)
    {
        var near = $"lat={Number(latitude)}&lon={Number(longitude)}";
        var places = await PhotonAsync($"/reverse?{near}{LanguageParameter()}", ct);
        if (places.Count == 0)
            places = await PdokAsync($"/reverse?{near}&rows=1&type=adres&fl=weergavenaam%20centroide_ll", ct);
        return places.FirstOrDefault();
    }

    private async Task<List<PlaceResult>> PhotonAsync(string path, CancellationToken ct)
    {
        using var document = await GetAsync(PhotonAddress + path, ct);
        if (document is null || !document.RootElement.TryGetProperty("features", out var features)) return [];
        return features.EnumerateArray()
            .Select(feature =>
            {
                var coordinates = feature.GetProperty("geometry").GetProperty("coordinates");
                return new PlaceResult(PlaceLabel.From(feature.GetProperty("properties")), coordinates[1].GetDouble(), coordinates[0].GetDouble());
            })
            .Where(place => place.Label.Length > 0)
            .ToList();
    }

    private async Task<List<PlaceResult>> PdokAsync(string path, CancellationToken ct)
    {
        using var document = await GetAsync(PdokAddress + path, ct);
        if (document is null || !document.RootElement.TryGetProperty("response", out var response)) return [];
        return response.GetProperty("docs").EnumerateArray()
            .Select(doc => (Label: doc.GetProperty("weergavenaam").GetString() ?? "", Point: PdokPoint(doc.GetProperty("centroide_ll").GetString())))
            .Where(found => found.Label.Length > 0 && found.Point is not null)
            .Select(found => new PlaceResult(found.Label, found.Point!.Value.Latitude, found.Point.Value.Longitude))
            .ToList();
    }

    private async Task<JsonDocument?> GetAsync(string url, CancellationToken ct)
    {
        try
        {
            using var response = await _http.GetAsync(url, ct);
            if (!response.IsSuccessStatusCode)
            {
                // The status says why (a refusal, a limit or an outage), which the log needs to tell them apart.
                _logger.LogWarning("The address search at {Host} answered {Status}.", new Uri(url).Host, (int)response.StatusCode);
                return null;
            }
            return JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
        }
        catch (Exception exception) when (exception is HttpRequestException or JsonException or TaskCanceledException)
        {
            if (ct.IsCancellationRequested) throw;
            _logger.LogWarning(exception, "The address search at {Host} did not answer.", new Uri(url).Host);
            return null;
        }
    }

    // PDOK gives its position as "POINT(longitude latitude)".
    private static (double Latitude, double Longitude)? PdokPoint(string? point)
    {
        var parts = point?.Replace("POINT(", "").TrimEnd(')').Split(' ');
        return parts is [var lon, var lat]
            && double.TryParse(lon, NumberStyles.Float, CultureInfo.InvariantCulture, out var longitude)
            && double.TryParse(lat, NumberStyles.Float, CultureInfo.InvariantCulture, out var latitude)
            ? (latitude, longitude)
            : null;
    }

    // Photon speaks English but not Dutch; without a language it gives the local names, which in the Netherlands are Dutch.
    private static string LanguageParameter() => Text.Current == Text.English ? "&lang=en" : "";

    private static string Number(double value) => value.ToString("0.######", CultureInfo.InvariantCulture);
}
