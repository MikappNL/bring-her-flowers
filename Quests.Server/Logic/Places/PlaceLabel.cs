using System.Text.Json;

namespace Quests.Server.Logic.Places;

public static class PlaceLabel
{
    /// <summary>One line people recognise: the place's own name or its street and number, then the town.</summary>
    public static string From(JsonElement properties)
    {
        string? Get(string name) =>
            properties.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;

        var street = Get("street") is { } streetName ? string.Join(' ', new[] { streetName, Get("housenumber") }.Where(p => p is not null)) : null;
        var first = Get("name") ?? street;
        var town = Get("city") ?? Get("town") ?? Get("village") ?? Get("county");
        return string.Join(", ", new[] { first, town == first ? null : town }.Where(p => !string.IsNullOrWhiteSpace(p)));
    }
}
