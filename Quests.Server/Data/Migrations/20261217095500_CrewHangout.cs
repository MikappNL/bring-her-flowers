using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Quests.Server.Data.Migrations
{
    /// <inheritdoc />
    public partial class CrewHangout : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<double>(
                name: "HangoutLatitude",
                table: "Crews",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "HangoutLongitude",
                table: "Crews",
                type: "double precision",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "HangoutLatitude",
                table: "Crews");

            migrationBuilder.DropColumn(
                name: "HangoutLongitude",
                table: "Crews");
        }
    }
}
