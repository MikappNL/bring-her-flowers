using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Quests.Server.Data.Migrations
{
    /// <inheritdoc />
    public partial class CrewLook : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Colour",
                table: "Crews",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Teal");

            migrationBuilder.AddColumn<string>(
                name: "Emblem",
                table: "Crews",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Star");

            // Existing crews take turns through the colours and emblems in the order they were made, so someone's
            // crews mostly differ from the start; an empty value would not read back as an enum.
            migrationBuilder.Sql("""
                UPDATE "Crews" AS c
                SET "Colour" = (ARRAY['Teal','Yellow','Violet','Orange','Blue','Green','Coral'])[1 + (r.n - 1) % 7],
                    "Emblem" = (ARRAY['Star','Flame','Bolt','Anchor','Heart','Crown','Leaf','Paw','Rocket','Music','Trophy','Gem'])[1 + (r.n - 1) % 12]
                FROM (SELECT "Id", row_number() OVER (ORDER BY "CreatedOn") AS n FROM "Crews") AS r
                WHERE c."Id" = r."Id";
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Colour",
                table: "Crews");

            migrationBuilder.DropColumn(
                name: "Emblem",
                table: "Crews");
        }
    }
}
