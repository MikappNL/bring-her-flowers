using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Quests.Server.Data.Migrations
{
    /// <inheritdoc />
    public partial class Crews : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // CrewMembers (the one crew per person of before) stays for now: the app that runs during the deploy still
            // reads it. DropOldCrewMembers drops it later.
            migrationBuilder.AddColumn<Guid>(
                name: "CrewId",
                table: "Quests",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<bool>(
                name: "ForWholeCrew",
                table: "Quests",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "Crews",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    CaptainId = table.Column<Guid>(type: "uuid", nullable: false),
                    JoinCode = table.Column<string>(type: "character varying(12)", maxLength: 12, nullable: false),
                    CreatedOn = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    LastUpdatedOn = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Crews", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Crews_Users_CaptainId",
                        column: x => x.CaptainId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "CrewMemberships",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    CrewId = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    Points = table.Column<int>(type: "integer", nullable: false),
                    CreatedOn = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    LastUpdatedOn = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CrewMemberships", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CrewMemberships_Crews_CrewId",
                        column: x => x.CrewId,
                        principalTable: "Crews",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_CrewMemberships_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            // Every crew of before becomes a crew with a name: one per person who made a quest, holding them and
            // everyone in their crew, with their quests. A pair in nobody's crew like that (both makers' quests were
            // removed) gets a crew of its own. Points earned on a crew's quests become points in that crew.
            migrationBuilder.Sql("""
                CREATE TEMP TABLE new_crews (crew_id uuid, captain_id uuid, created_on timestamptz) ON COMMIT DROP;

                INSERT INTO new_crews
                SELECT gen_random_uuid(), q."MakerId", MIN(q."CreatedOn") FROM "Quests" q GROUP BY q."MakerId";

                INSERT INTO new_crews
                SELECT gen_random_uuid(), cm."UserId", MIN(cm."CreatedOn")
                FROM "CrewMembers" cm
                WHERE cm."UserId" < cm."MemberId"
                  AND NOT EXISTS (SELECT 1 FROM "Quests" q WHERE q."MakerId" IN (cm."UserId", cm."MemberId"))
                GROUP BY cm."UserId";

                INSERT INTO "Crews" ("Id", "Name", "CaptainId", "JoinCode", "CreatedOn", "LastUpdatedOn")
                SELECT n.crew_id,
                       rtrim(left(CASE WHEN u."Language" = 'Nl' THEN 'Crew van ' || u."Name" ELSE u."Name" || '''s crew' END, 30)),
                       n.captain_id,
                       translate(left(encode(uuid_send(gen_random_uuid()), 'base64'), 12), '+/', '-_'),
                       n.created_on,
                       n.created_on
                FROM new_crews n JOIN "Users" u ON u."Id" = n.captain_id;

                INSERT INTO "CrewMemberships" ("Id", "CrewId", "UserId", "Points", "CreatedOn", "LastUpdatedOn")
                SELECT gen_random_uuid(), n.crew_id, n.captain_id, 0, n.created_on, n.created_on FROM new_crews n;

                INSERT INTO "CrewMemberships" ("Id", "CrewId", "UserId", "Points", "CreatedOn", "LastUpdatedOn")
                SELECT gen_random_uuid(), n.crew_id, cm."MemberId", 0, cm."CreatedOn", cm."CreatedOn"
                FROM new_crews n JOIN "CrewMembers" cm ON cm."UserId" = n.captain_id
                WHERE EXISTS (SELECT 1 FROM "Quests" q WHERE q."MakerId" = n.captain_id)
                   OR (cm."MemberId" > n.captain_id AND NOT EXISTS (SELECT 1 FROM "Quests" q WHERE q."MakerId" = cm."MemberId"));

                UPDATE "Quests" q SET "CrewId" = n.crew_id FROM new_crews n WHERE n.captain_id = q."MakerId";

                DELETE FROM "QuestInvitees" i
                WHERE NOT EXISTS (
                    SELECT 1 FROM "Quests" q JOIN "CrewMemberships" m ON m."CrewId" = q."CrewId"
                    WHERE q."Id" = i."QuestId" AND m."UserId" = i."UserId");

                UPDATE "CrewMemberships" m SET "Points" = earned.points
                FROM (
                    SELECT q."CrewId", q."CompletedById", SUM(q."AwardedPoints") AS points
                    FROM "Quests" q WHERE q."CompletedById" IS NOT NULL
                    GROUP BY q."CrewId", q."CompletedById"
                ) earned
                WHERE m."CrewId" = earned."CrewId" AND m."UserId" = earned."CompletedById";
                """);

            migrationBuilder.CreateIndex(
                name: "IX_Quests_CrewId",
                table: "Quests",
                column: "CrewId");

            migrationBuilder.CreateIndex(
                name: "IX_CrewMemberships_CrewId_UserId",
                table: "CrewMemberships",
                columns: new[] { "CrewId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CrewMemberships_UserId",
                table: "CrewMemberships",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_Crews_CaptainId",
                table: "Crews",
                column: "CaptainId");

            migrationBuilder.CreateIndex(
                name: "IX_Crews_JoinCode",
                table: "Crews",
                column: "JoinCode",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Quests_Crews_CrewId",
                table: "Quests",
                column: "CrewId",
                principalTable: "Crews",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Quests_Crews_CrewId",
                table: "Quests");

            migrationBuilder.DropTable(
                name: "CrewMemberships");

            migrationBuilder.DropTable(
                name: "Crews");

            migrationBuilder.DropIndex(
                name: "IX_Quests_CrewId",
                table: "Quests");

            migrationBuilder.DropColumn(
                name: "CrewId",
                table: "Quests");

            migrationBuilder.DropColumn(
                name: "ForWholeCrew",
                table: "Quests");
        }
    }
}
