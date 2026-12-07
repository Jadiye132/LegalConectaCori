using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LegalConecta.Migraciones
{
    /// <inheritdoc />
    public partial class RespaldosAcademicos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "RespaldoId",
                table: "Estudios",
                type: "int",
                nullable: true);

            // Vincula el título de los postulantes creados con la primera migración.
            migrationBuilder.Sql("""
                EXEC(N'UPDATE e SET RespaldoId = d.Id
                    FROM Estudios AS e
                    JOIN Documentos AS d ON d.FichaId = e.FichaId AND d.Tipo = N''Titulo''
                    WHERE e.Id = (SELECT MIN(e2.Id) FROM Estudios AS e2 WHERE e2.FichaId = e.FichaId)')
                """);

            migrationBuilder.CreateIndex(
                name: "IX_Estudios_RespaldoId",
                table: "Estudios",
                column: "RespaldoId");

            migrationBuilder.CreateIndex(
                name: "IX_Area_FichaId",
                table: "Area",
                column: "FichaId",
                unique: true,
                filter: "[Principal] = 1");

            migrationBuilder.AddForeignKey(
                name: "FK_Estudios_Documentos_RespaldoId",
                table: "Estudios",
                column: "RespaldoId",
                principalTable: "Documentos",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Estudios_Documentos_RespaldoId",
                table: "Estudios");

            migrationBuilder.DropIndex(
                name: "IX_Estudios_RespaldoId",
                table: "Estudios");

            migrationBuilder.DropIndex(
                name: "IX_Area_FichaId",
                table: "Area");

            migrationBuilder.DropColumn(
                name: "RespaldoId",
                table: "Estudios");
        }
    }
}
