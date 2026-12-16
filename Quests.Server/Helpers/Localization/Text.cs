namespace Quests.Server.Helpers.Localization;

/// <summary>
/// A sentence a person reads, in both of the app's languages. The constructor takes both, so a missing translation
/// cannot compile. English is the app's first language and the fallback for every other one.
/// </summary>
public sealed record Text(string En, string Nl)
{
    public const string English = "en";
    public const string Dutch = "nl";

    // Not CultureInfo: the server runs without ICU (InvariantGlobalization), which knows no other culture.
    private static readonly AsyncLocal<string?> RequestLanguage = new();

    /// <summary>The language of the request being handled, set by <see cref="LanguageMiddleware"/>.</summary>
    public static string Current
    {
        get => RequestLanguage.Value ?? English;
        set => RequestLanguage.Value = value;
    }

    public override string ToString() => In(Current);

    public string In(string language) => language == Dutch ? Nl : En;

    public static implicit operator string(Text text) => text.ToString();

    /// <summary>
    /// The first of the app's languages in an Accept-Language header, by preference; the web app sends the one the
    /// person chose. Anything else is English.
    /// </summary>
    public static string FromAcceptLanguage(string? header)
    {
        if (string.IsNullOrWhiteSpace(header)) return English;

        var preferred = header
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select((part, index) =>
            {
                var pieces = part.Split(';', StringSplitOptions.TrimEntries);
                var quality = pieces.Skip(1)
                    .Select(p => p.StartsWith("q=", StringComparison.OrdinalIgnoreCase)
                                 && double.TryParse(p[2..], System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var q) ? q : (double?)null)
                    .FirstOrDefault(q => q is not null) ?? 1.0;
                var language = pieces[0].Split('-')[0].ToLowerInvariant();
                return (language, quality, index);
            })
            .Where(entry => entry.quality > 0 && entry.language is English or Dutch)
            .OrderByDescending(entry => entry.quality)
            .ThenBy(entry => entry.index)
            .Select(entry => entry.language)
            .FirstOrDefault();

        return preferred ?? English;
    }
}
