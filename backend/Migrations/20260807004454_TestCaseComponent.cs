using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Snag.Api.Migrations
{
    /// <inheritdoc />
    public partial class TestCaseComponent : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ComponentId",
                table: "TestCases",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_TestCases_ComponentId",
                table: "TestCases",
                column: "ComponentId");

            migrationBuilder.AddForeignKey(
                name: "FK_TestCases_Components_ComponentId",
                table: "TestCases",
                column: "ComponentId",
                principalTable: "Components",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_TestCases_Components_ComponentId",
                table: "TestCases");

            migrationBuilder.DropIndex(
                name: "IX_TestCases_ComponentId",
                table: "TestCases");

            migrationBuilder.DropColumn(
                name: "ComponentId",
                table: "TestCases");
        }
    }
}
