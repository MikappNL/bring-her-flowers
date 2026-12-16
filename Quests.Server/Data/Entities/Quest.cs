using Quests.Server.Logic.Quests;
using Quests.Server.Models.Enums;

namespace Quests.Server.Data.Entities;

/// <summary>Something to do at a place on the map, made by one person for the people they invite.</summary>
public sealed class Quest : BaseDbContent
{
    public const int TitleMaxLength = 60;
    public const int DescriptionMaxLength = 300;
    public const int AddressMaxLength = 150;

    // For EF Core, which cannot bind the details record.
    private Quest()
    {
        Title = null!;
        ShareCode = null!;
    }

    public Quest(Guid makerId, QuestDetails details)
    {
        MakerId = makerId;
        Title = details.Title;
        Kind = details.Kind;
        Description = details.Description;
        Latitude = details.Latitude;
        Longitude = details.Longitude;
        Address = details.Address;
        Points = details.Points;
        ShareCode = ShareCodes.New();
    }

    public Guid MakerId { get; private set; }
    public User? Maker { get; private set; }
    public string Title { get; private set; }
    public QuestKind Kind { get; private set; }
    public string? Description { get; private set; }
    public double Latitude { get; private set; }
    public double Longitude { get; private set; }

    /// <summary>A line people recognise ("Hudson Street"), from the address search or typed; the pin is the place.</summary>
    public string? Address { get; private set; }

    public int Points { get; private set; }

    /// <summary>The secret in the quest's link: whoever opens it may join (see <c>InviteService</c>).</summary>
    public string ShareCode { get; private set; }

    public List<QuestInvitee> Invitees { get; private set; } = [];

    public void Update(QuestDetails details)
    {
        Title = details.Title;
        Kind = details.Kind;
        Description = details.Description;
        Latitude = details.Latitude;
        Longitude = details.Longitude;
        Address = details.Address;
        Points = details.Points;
        MarkUpdated();
    }
}

/// <summary>What the maker fills in, already cleaned (see <c>QuestRules.Clean</c>).</summary>
public sealed record QuestDetails(
    string Title,
    QuestKind Kind,
    string? Description,
    double Latitude,
    double Longitude,
    string? Address,
    int Points);
