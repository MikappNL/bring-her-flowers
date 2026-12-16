namespace Quests.Server.Data.Entities;

public abstract class BaseDbContent
{
    // Version 7 GUIDs are time-ordered, which keeps primary-key indexes compact on inserts.
    public Guid Id { get; private set; } = Guid.CreateVersion7();
    public DateTime CreatedOn { get; private set; } = DateTime.UtcNow;
    public DateTime LastUpdatedOn { get; private set; } = DateTime.UtcNow;

    public void MarkUpdated() => LastUpdatedOn = DateTime.UtcNow;
}
