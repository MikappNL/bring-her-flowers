using System.Security.Cryptography;

namespace Quests.Server.Logic.Homes;

public static class HomeRules
{
    /// <summary>The circle someone sees for a home shared roughly.</summary>
    public const int RoughRadiusMetres = 400;

    /// <summary>How far the circle's middle may lie from the home, so the middle is never the front door.</summary>
    public const int RoughOffsetMetres = 200;

    /// <summary>Sharing a home is easy to forget, so after this the app asks once whether it is still right.</summary>
    public static readonly TimeSpan AskAgainAfter = TimeSpan.FromDays(90);

    private const double MetresPerDegree = 111_195;

    /// <summary>A random point up to <see cref="RoughOffsetMetres"/> from the home, evenly spread over that disc.</summary>
    public static (double Latitude, double Longitude) RoughPoint(double latitude, double longitude)
    {
        // A cryptographic source, so nobody can work the home out from how the points fall.
        var distance = RoughOffsetMetres * Math.Sqrt(RandomNumberGenerator.GetInt32(1, 1_000_001) / 1_000_000d);
        var bearing = RandomNumberGenerator.GetInt32(0, 360_000) / 360_000d * 2 * Math.PI;
        return (
            latitude + distance * Math.Cos(bearing) / MetresPerDegree,
            longitude + distance * Math.Sin(bearing) / (MetresPerDegree * Math.Cos(latitude * Math.PI / 180)));
    }
}
