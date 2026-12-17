namespace Quests.Server.Data.Entities;

/// <summary>
/// Someone's home, kept here only while at least one friend or crew sees it; a private home stays on the phone.
/// Never an address line: the point is enough, and the owner sees the address on their own phone.
/// </summary>
public sealed class Home : BaseDbContent
{
    public Home(Guid userId) => UserId = userId;

    public Guid UserId { get; private set; }
    public double Latitude { get; private set; }
    public double Longitude { get; private set; }

    /// <summary>The middle of the circle for who sees it roughly: drawn once per place, so looking again tells nothing new.</summary>
    public double RoughLatitude { get; private set; }
    public double RoughLongitude { get; private set; }

    /// <summary>When the owner last looked at who sees it; long after, the app asks once whether that is still right.</summary>
    public DateTime CheckedOn { get; private set; }

    public List<HomeShare> Shares { get; private set; } = [];

    public void MoveTo(double latitude, double longitude, (double Latitude, double Longitude) rough)
    {
        Latitude = latitude;
        Longitude = longitude;
        (RoughLatitude, RoughLongitude) = rough;
        MarkUpdated();
    }

    public void Checked(DateTime now) => CheckedOn = now;
}
