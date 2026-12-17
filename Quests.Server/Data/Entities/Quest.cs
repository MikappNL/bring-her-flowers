using Quests.Server.Logic.Quests;
using Quests.Server.Models.Enums;

namespace Quests.Server.Data.Entities;

/// <summary>Something to do at a place on the map, made by one person for their whole crew or some people in it.</summary>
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

    public Quest(Guid makerId, Guid crewId, bool forWholeCrew, QuestDetails details, bool everyoneCompletes = false, bool isPublic = false, bool onlyAtSpot = false)
    {
        MakerId = makerId;
        OnlyAtSpot = onlyAtSpot;
        IsPublic = isPublic;
        // A poster cannot say who may do it, so everyone does it on their own, the maker's crew included.
        EveryoneCompletes = everyoneCompletes || isPublic;
        CrewId = crewId;
        ForWholeCrew = forWholeCrew || isPublic;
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

    /// <summary>The crew it belongs to: only people in it can be invited, and joining by its link joins the crew.</summary>
    public Guid CrewId { get; private set; }
    public Crew? Crew { get; private set; }

    /// <summary>Everyone in the crew sees it, also who joins later; otherwise only <see cref="Invitees"/> do.</summary>
    public bool ForWholeCrew { get; private set; }
    public string Title { get; private set; }

    /// <summary>
    /// Everyone who sees it does it on their own and earns the points (<see cref="Completions"/>), like a ride on a roller
    /// coaster; otherwise the first one does it for all, like the shopping. Fixed once made.
    /// </summary>
    public bool EveryoneCompletes { get; private set; }

    /// <summary>
    /// Behind a QR code: whoever opens its link may do it without joining the crew, and is kept as an invitee so it
    /// stays on their map. Strangers never see each other's names. Fixed once made.
    /// </summary>
    public bool IsPublic { get; private set; }

    /// <summary>
    /// Ticked off only near the pin (150 m, in the web app's <c>lib/atSpot.ts</c>). The phone of whoever does it checks
    /// that, so their location never reaches us; the maker may switch it at any time.
    /// </summary>
    public bool OnlyAtSpot { get; private set; }

    /// <summary>From when it can be done (UTC); before it, it shows but cannot be ticked off. Null: from the start.</summary>
    public DateTime? StartsOn { get; private set; }

    /// <summary>
    /// Until when it can be done (UTC); after it, it leaves the map of everyone who did not do it, and the maker keeps
    /// it to change or remove. Null: it never ends.
    /// </summary>
    public DateTime? EndsOn { get; private set; }

    public bool HasStarted(DateTime now) => StartsOn is not { } start || start <= now;
    public bool HasEnded(DateTime now) => EndsOn is { } end && end <= now;

    public List<QuestCompletion> Completions { get; private set; } = [];

    /// <summary>Who said they are coming; only an event has them (<see cref="IsEvent"/>).</summary>
    public List<QuestAttendee> Attendees { get; private set; } = [];

    /// <summary>A moment more people are at: it has a start and everyone does it on their own. A poster's is not.</summary>
    public bool IsEvent => StartsOn is not null && EveryoneCompletes && !IsPublic;

    public QuestKind Kind { get; private set; }
    public string? Description { get; private set; }
    public double Latitude { get; private set; }
    public double Longitude { get; private set; }

    /// <summary>A line people recognise ("Hudson Street"), from the address search or typed; the pin is the place.</summary>
    public string? Address { get; private set; }

    public int Points { get; private set; }

    /// <summary>The secret in the quest's link: whoever opens it may join (see <c>InviteService</c>).</summary>
    public string ShareCode { get; private set; }

    /// <summary>Who did it first; the database refuses a second one (a concurrency token), so only one earns it.</summary>
    public Guid? CompletedById { get; private set; }
    public User? CompletedBy { get; private set; }
    public DateTime? CompletedOn { get; private set; }

    /// <summary>The reward when it was done, so a later change of reward never changes what was earned.</summary>
    public int? AwardedPoints { get; private set; }

    public bool IsCompleted => CompletedById is not null;

    public List<QuestInvitee> Invitees { get; private set; } = [];

    /// <summary>
    /// The friend whose home this quest is at: its pin is that home and follows it, and it is only for people who see
    /// the home exactly (see <c>HomeQuests</c>). Fixed once made.
    /// </summary>
    public Guid? AtHomeOfId { get; private set; }
    public User? AtHomeOf { get; private set; }

    public void PutAtHome(Guid ownerId, double latitude, double longitude)
    {
        AtHomeOfId = ownerId;
        MoveTo(latitude, longitude);
    }

    public void MoveTo(double latitude, double longitude)
    {
        Latitude = latitude;
        Longitude = longitude;
        MarkUpdated();
    }

    public void Complete(Guid userId, DateTime now)
    {
        CompletedById = userId;
        CompletedOn = now;
        AwardedPoints = Points;
        MarkUpdated();
    }

    public void Reopen()
    {
        CompletedById = null;
        CompletedOn = null;
        AwardedPoints = null;
        MarkUpdated();
    }

    public void SetForWholeCrew(bool forWholeCrew)
    {
        ForWholeCrew = forWholeCrew;
        MarkUpdated();
    }

    public void SetTimes(DateTime? startsOn, DateTime? endsOn)
    {
        StartsOn = startsOn;
        EndsOn = endsOn;
        MarkUpdated();
    }

    public void SetOnlyAtSpot(bool onlyAtSpot)
    {
        OnlyAtSpot = onlyAtSpot;
        MarkUpdated();
    }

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
