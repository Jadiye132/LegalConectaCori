-- LegalConecta | SQL Server 2022 | ejecutar completo en SSMS
-- El historial de EF Core permite continuar después con migraciones.
USE [master];
GO
IF DB_ID(N'LegalConecta') IS NULL EXEC(N'CREATE DATABASE [LegalConecta]');
GO
USE [LegalConecta];
GO
IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [AspNetRoles] (
        [Id] int NOT NULL IDENTITY,
        [Name] nvarchar(256) NULL,
        [NormalizedName] nvarchar(256) NULL,
        [ConcurrencyStamp] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetRoles] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [AspNetUsers] (
        [Id] int NOT NULL IDENTITY,
        [Nombre] nvarchar(120) NOT NULL,
        [Ciudad] nvarchar(70) NOT NULL,
        [Activo] bit NOT NULL,
        [Demo] bit NOT NULL,
        [UserName] nvarchar(256) NULL,
        [NormalizedUserName] nvarchar(256) NULL,
        [Email] nvarchar(256) NULL,
        [NormalizedEmail] nvarchar(256) NULL,
        [EmailConfirmed] bit NOT NULL,
        [PasswordHash] nvarchar(max) NULL,
        [SecurityStamp] nvarchar(max) NULL,
        [ConcurrencyStamp] nvarchar(max) NULL,
        [PhoneNumber] nvarchar(max) NULL,
        [PhoneNumberConfirmed] bit NOT NULL,
        [TwoFactorEnabled] bit NOT NULL,
        [LockoutEnd] datetimeoffset NULL,
        [LockoutEnabled] bit NOT NULL,
        [AccessFailedCount] int NOT NULL,
        CONSTRAINT [PK_AspNetUsers] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [Especialidad] (
        [Id] int NOT NULL IDENTITY,
        [Nombre] nvarchar(80) NOT NULL,
        [Activa] bit NOT NULL,
        CONSTRAINT [PK_Especialidad] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [AspNetRoleClaims] (
        [Id] int NOT NULL IDENTITY,
        [RoleId] int NOT NULL,
        [ClaimType] nvarchar(max) NULL,
        [ClaimValue] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetRoleClaims] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AspNetRoleClaims_AspNetRoles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [AspNetRoles] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [AspNetUserClaims] (
        [Id] int NOT NULL IDENTITY,
        [UserId] int NOT NULL,
        [ClaimType] nvarchar(max) NULL,
        [ClaimValue] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetUserClaims] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AspNetUserClaims_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [AspNetUserLogins] (
        [LoginProvider] nvarchar(450) NOT NULL,
        [ProviderKey] nvarchar(450) NOT NULL,
        [ProviderDisplayName] nvarchar(max) NULL,
        [UserId] int NOT NULL,
        CONSTRAINT [PK_AspNetUserLogins] PRIMARY KEY ([LoginProvider], [ProviderKey]),
        CONSTRAINT [FK_AspNetUserLogins_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [AspNetUserRoles] (
        [UserId] int NOT NULL,
        [RoleId] int NOT NULL,
        CONSTRAINT [PK_AspNetUserRoles] PRIMARY KEY ([UserId], [RoleId]),
        CONSTRAINT [FK_AspNetUserRoles_AspNetRoles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [AspNetRoles] ([Id]),
        CONSTRAINT [FK_AspNetUserRoles_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [AspNetUserTokens] (
        [UserId] int NOT NULL,
        [LoginProvider] nvarchar(450) NOT NULL,
        [Name] nvarchar(450) NOT NULL,
        [Value] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetUserTokens] PRIMARY KEY ([UserId], [LoginProvider], [Name]),
        CONSTRAINT [FK_AspNetUserTokens_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [Aviso] (
        [Id] int NOT NULL IDENTITY,
        [PersonaId] int NOT NULL,
        [Texto] nvarchar(1200) NOT NULL,
        [Leido] bit NOT NULL,
        [Fecha] datetime2 NOT NULL,
        CONSTRAINT [PK_Aviso] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Aviso_AspNetUsers_PersonaId] FOREIGN KEY ([PersonaId]) REFERENCES [AspNetUsers] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [Fichas] (
        [Id] int NOT NULL IDENTITY,
        [PersonaId] int NOT NULL,
        [Estado] nvarchar(24) NOT NULL,
        [Publicada] bit NOT NULL,
        [Disponible] bit NOT NULL,
        [Nombre] nvarchar(120) NOT NULL,
        [Telefono] nvarchar(30) NOT NULL,
        [Ciudad] nvarchar(70) NOT NULL,
        [Departamento] nvarchar(70) NOT NULL,
        [Direccion] nvarchar(180) NOT NULL,
        [Matricula] nvarchar(60) NOT NULL,
        [Entidad] nvarchar(120) NOT NULL,
        [Anios] int NOT NULL,
        [Presentacion] nvarchar(1600) NOT NULL,
        [Idiomas] nvarchar(140) NOT NULL,
        [Modalidad] nvarchar(16) NOT NULL,
        [Horarios] nvarchar(180) NOT NULL,
        [Respuestas] nvarchar(max) NOT NULL,
        [Veracidad] bit NOT NULL,
        [Condiciones] bit NOT NULL,
        [Actualizada] datetime2 NOT NULL,
        CONSTRAINT [PK_Fichas] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_Ficha_Estado] CHECK ([Estado] IN (N'Borrador',N'Pendiente',N'Requiere correcciones',N'Aprobada',N'Rechazada') AND ([Publicada]=0 OR [Estado]=N'Aprobada')),
        CONSTRAINT [CK_Ficha_Experiencia] CHECK ([Anios] BETWEEN 0 AND 65),
        CONSTRAINT [FK_Fichas_AspNetUsers_PersonaId] FOREIGN KEY ([PersonaId]) REFERENCES [AspNetUsers] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [Area] (
        [FichaId] int NOT NULL,
        [EspecialidadId] int NOT NULL,
        [Principal] bit NOT NULL,
        CONSTRAINT [PK_Area] PRIMARY KEY ([FichaId], [EspecialidadId]),
        CONSTRAINT [FK_Area_Especialidad_EspecialidadId] FOREIGN KEY ([EspecialidadId]) REFERENCES [Especialidad] ([Id]),
        CONSTRAINT [FK_Area_Fichas_FichaId] FOREIGN KEY ([FichaId]) REFERENCES [Fichas] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [Casos] (
        [Id] int NOT NULL IDENTITY,
        [ClienteId] int NOT NULL,
        [FichaId] int NOT NULL,
        [EspecialidadId] int NOT NULL,
        [Asunto] nvarchar(150) NOT NULL,
        [Descripcion] nvarchar(4000) NOT NULL,
        [Ciudad] nvarchar(70) NOT NULL,
        [Modalidad] nvarchar(20) NOT NULL,
        [Contacto] nvarchar(200) NOT NULL,
        [Estado] nvarchar(16) NOT NULL,
        [NotaPrivada] nvarchar(2000) NOT NULL,
        [Fecha] datetime2 NOT NULL,
        CONSTRAINT [PK_Casos] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_Caso_Estado] CHECK ([Estado] IN (N'Pendiente',N'Aceptado',N'En curso',N'Finalizado',N'Rechazado',N'Cancelado')),
        CONSTRAINT [FK_Casos_AspNetUsers_ClienteId] FOREIGN KEY ([ClienteId]) REFERENCES [AspNetUsers] ([Id]),
        CONSTRAINT [FK_Casos_Especialidad_EspecialidadId] FOREIGN KEY ([EspecialidadId]) REFERENCES [Especialidad] ([Id]),
        CONSTRAINT [FK_Casos_Fichas_FichaId] FOREIGN KEY ([FichaId]) REFERENCES [Fichas] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [Empleos] (
        [Id] int NOT NULL IDENTITY,
        [FichaId] int NOT NULL,
        [Institucion] nvarchar(140) NOT NULL,
        [Cargo] nvarchar(140) NOT NULL,
        [Inicio] date NULL,
        [Fin] date NULL,
        [Actualmente] bit NOT NULL,
        [Funciones] nvarchar(1000) NOT NULL,
        [Areas] nvarchar(240) NOT NULL,
        CONSTRAINT [PK_Empleos] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_Empleo_Fechas] CHECK (([Fin] IS NULL OR [Inicio] IS NULL OR [Fin]>=[Inicio]) AND ([Actualmente]=0 OR [Fin] IS NULL)),
        CONSTRAINT [FK_Empleos_Fichas_FichaId] FOREIGN KEY ([FichaId]) REFERENCES [Fichas] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [Estudios] (
        [Id] int NOT NULL IDENTITY,
        [FichaId] int NOT NULL,
        [Titulo] nvarchar(140) NOT NULL,
        [Universidad] nvarchar(140) NOT NULL,
        [Pais] nvarchar(80) NOT NULL,
        [Inicio] date NULL,
        [Fin] date NULL,
        CONSTRAINT [PK_Estudios] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_Estudio_Fechas] CHECK ([Fin] IS NULL OR [Inicio] IS NULL OR [Fin]>=[Inicio]),
        CONSTRAINT [FK_Estudios_Fichas_FichaId] FOREIGN KEY ([FichaId]) REFERENCES [Fichas] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [Favorito] (
        [PersonaId] int NOT NULL,
        [FichaId] int NOT NULL,
        CONSTRAINT [PK_Favorito] PRIMARY KEY ([PersonaId], [FichaId]),
        CONSTRAINT [FK_Favorito_AspNetUsers_PersonaId] FOREIGN KEY ([PersonaId]) REFERENCES [AspNetUsers] ([Id]),
        CONSTRAINT [FK_Favorito_Fichas_FichaId] FOREIGN KEY ([FichaId]) REFERENCES [Fichas] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [Revision] (
        [Id] int NOT NULL IDENTITY,
        [FichaId] int NOT NULL,
        [ResponsableId] int NOT NULL,
        [Estado] nvarchar(24) NOT NULL,
        [Motivo] nvarchar(1000) NOT NULL,
        [Fecha] datetime2 NOT NULL,
        CONSTRAINT [PK_Revision] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Revision_AspNetUsers_ResponsableId] FOREIGN KEY ([ResponsableId]) REFERENCES [AspNetUsers] ([Id]),
        CONSTRAINT [FK_Revision_Fichas_FichaId] FOREIGN KEY ([FichaId]) REFERENCES [Fichas] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [Cambio] (
        [Id] int NOT NULL IDENTITY,
        [CasoId] int NOT NULL,
        [AutorId] int NOT NULL,
        [Estado] nvarchar(16) NOT NULL,
        [Texto] nvarchar(1500) NOT NULL,
        [Fecha] datetime2 NOT NULL,
        CONSTRAINT [PK_Cambio] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Cambio_AspNetUsers_AutorId] FOREIGN KEY ([AutorId]) REFERENCES [AspNetUsers] ([Id]),
        CONSTRAINT [FK_Cambio_Casos_CasoId] FOREIGN KEY ([CasoId]) REFERENCES [Casos] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [Documentos] (
        [Id] int NOT NULL IDENTITY,
        [PropietarioId] int NOT NULL,
        [CasoId] int NULL,
        [FichaId] int NULL,
        [Tipo] nvarchar(40) NOT NULL,
        [Nombre] nvarchar(150) NOT NULL,
        [Mime] nvarchar(60) NOT NULL,
        [Datos] varbinary(max) NOT NULL,
        CONSTRAINT [PK_Documentos] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_Documento_Destino] CHECK (([Tipo]=N'Adjunto' AND [FichaId] IS NULL) OR ([Tipo]<>N'Adjunto' AND [FichaId] IS NOT NULL AND [CasoId] IS NULL)),
        CONSTRAINT [FK_Documentos_AspNetUsers_PropietarioId] FOREIGN KEY ([PropietarioId]) REFERENCES [AspNetUsers] ([Id]),
        CONSTRAINT [FK_Documentos_Casos_CasoId] FOREIGN KEY ([CasoId]) REFERENCES [Casos] ([Id]),
        CONSTRAINT [FK_Documentos_Fichas_FichaId] FOREIGN KEY ([FichaId]) REFERENCES [Fichas] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [Mensaje] (
        [Id] int NOT NULL IDENTITY,
        [CasoId] int NOT NULL,
        [AutorId] int NOT NULL,
        [Texto] nvarchar(2000) NOT NULL,
        [Fecha] datetime2 NOT NULL,
        CONSTRAINT [PK_Mensaje] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Mensaje_AspNetUsers_AutorId] FOREIGN KEY ([AutorId]) REFERENCES [AspNetUsers] ([Id]),
        CONSTRAINT [FK_Mensaje_Casos_CasoId] FOREIGN KEY ([CasoId]) REFERENCES [Casos] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE TABLE [Resenas] (
        [Id] int NOT NULL IDENTITY,
        [CasoId] int NOT NULL,
        [Puntos] int NOT NULL,
        [Texto] nvarchar(1400) NOT NULL,
        [Respuesta] nvarchar(1000) NOT NULL,
        [Reportada] bit NOT NULL,
        [Oculta] bit NOT NULL,
        [Motivo] nvarchar(500) NOT NULL,
        [Fecha] datetime2 NOT NULL,
        CONSTRAINT [PK_Resenas] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_Resena_Puntos] CHECK ([Puntos] BETWEEN 1 AND 5),
        CONSTRAINT [FK_Resenas_Casos_CasoId] FOREIGN KEY ([CasoId]) REFERENCES [Casos] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Area_EspecialidadId] ON [Area] ([EspecialidadId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_AspNetRoleClaims_RoleId] ON [AspNetRoleClaims] ([RoleId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [RoleNameIndex] ON [AspNetRoles] ([NormalizedName]) WHERE [NormalizedName] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_AspNetUserClaims_UserId] ON [AspNetUserClaims] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_AspNetUserLogins_UserId] ON [AspNetUserLogins] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_AspNetUserRoles_RoleId] ON [AspNetUserRoles] ([RoleId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [EmailIndex] ON [AspNetUsers] ([NormalizedEmail]) WHERE [NormalizedEmail] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [UserNameIndex] ON [AspNetUsers] ([NormalizedUserName]) WHERE [NormalizedUserName] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Aviso_PersonaId_Leido_Fecha] ON [Aviso] ([PersonaId], [Leido], [Fecha]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Cambio_AutorId] ON [Cambio] ([AutorId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Cambio_CasoId] ON [Cambio] ([CasoId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Casos_ClienteId_Estado] ON [Casos] ([ClienteId], [Estado]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Casos_EspecialidadId] ON [Casos] ([EspecialidadId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Casos_FichaId_Estado] ON [Casos] ([FichaId], [Estado]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Documentos_CasoId] ON [Documentos] ([CasoId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_Documentos_FichaId_Tipo] ON [Documentos] ([FichaId], [Tipo]) WHERE [FichaId] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Documentos_PropietarioId] ON [Documentos] ([PropietarioId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Empleos_FichaId] ON [Empleos] ([FichaId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Especialidad_Nombre] ON [Especialidad] ([Nombre]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Estudios_FichaId] ON [Estudios] ([FichaId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Favorito_FichaId] ON [Favorito] ([FichaId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Fichas_Estado_Publicada_Ciudad] ON [Fichas] ([Estado], [Publicada], [Ciudad]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_Fichas_Matricula] ON [Fichas] ([Matricula]) WHERE [Matricula] <> N'''' AND [Estado] = N''Aprobada''');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Fichas_PersonaId] ON [Fichas] ([PersonaId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Mensaje_AutorId] ON [Mensaje] ([AutorId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Mensaje_CasoId] ON [Mensaje] ([CasoId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Resenas_CasoId] ON [Resenas] ([CasoId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Revision_FichaId] ON [Revision] ([FichaId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    CREATE INDEX [IX_Revision_ResponsableId] ON [Revision] ([ResponsableId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204132732_Inicial'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261204132732_Inicial', N'10.0.16');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204133756_RespaldosAcademicos'
)
BEGIN
    ALTER TABLE [Estudios] ADD [RespaldoId] int NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204133756_RespaldosAcademicos'
)
BEGIN
    EXEC(N'UPDATE e SET RespaldoId = d.Id
        FROM Estudios AS e
        JOIN Documentos AS d ON d.FichaId = e.FichaId AND d.Tipo = N''Titulo''
        WHERE e.Id = (SELECT MIN(e2.Id) FROM Estudios AS e2 WHERE e2.FichaId = e.FichaId)')
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204133756_RespaldosAcademicos'
)
BEGIN
    CREATE INDEX [IX_Estudios_RespaldoId] ON [Estudios] ([RespaldoId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204133756_RespaldosAcademicos'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_Area_FichaId] ON [Area] ([FichaId]) WHERE [Principal] = 1');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204133756_RespaldosAcademicos'
)
BEGIN
    ALTER TABLE [Estudios] ADD CONSTRAINT [FK_Estudios_Documentos_RespaldoId] FOREIGN KEY ([RespaldoId]) REFERENCES [Documentos] ([Id]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204133756_RespaldosAcademicos'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261204133756_RespaldosAcademicos', N'10.0.16');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210040932_ChatYPagos'
)
BEGIN
    DROP INDEX [IX_Mensaje_CasoId] ON [Mensaje];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210040932_ChatYPagos'
)
BEGIN
    ALTER TABLE [Mensaje] ADD [ArchivoId] int NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210040932_ChatYPagos'
)
BEGIN
    CREATE TABLE [ArchivoSala] (
        [Id] int NOT NULL IDENTITY,
        [CasoId] int NOT NULL,
        [Nombre] nvarchar(150) NOT NULL,
        [Mime] nvarchar(60) NOT NULL,
        [Datos] varbinary(max) NOT NULL,
        CONSTRAINT [PK_ArchivoSala] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ArchivoSala_Casos_CasoId] FOREIGN KEY ([CasoId]) REFERENCES [Casos] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210040932_ChatYPagos'
)
BEGIN
    CREATE TABLE [Cuotas] (
        [Id] int NOT NULL IDENTITY,
        [CasoId] int NOT NULL,
        [Orden] int NOT NULL,
        [Concepto] nvarchar(90) NOT NULL,
        [Importe] decimal(12,2) NOT NULL,
        [QrId] int NOT NULL,
        [ReciboId] int NULL,
        [Enviada] datetime2 NULL,
        [Confirmada] datetime2 NULL,
        [Observacion] nvarchar(250) NOT NULL,
        CONSTRAINT [PK_Cuotas] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_Cuota_Importe] CHECK ([Importe] > 0 AND [Orden] BETWEEN 1 AND 12),
        CONSTRAINT [CK_Cuota_Recibo] CHECK (([Enviada] IS NULL AND [ReciboId] IS NULL AND [Confirmada] IS NULL) OR ([Enviada] IS NOT NULL AND [ReciboId] IS NOT NULL)),
        CONSTRAINT [FK_Cuotas_ArchivoSala_QrId] FOREIGN KEY ([QrId]) REFERENCES [ArchivoSala] ([Id]),
        CONSTRAINT [FK_Cuotas_ArchivoSala_ReciboId] FOREIGN KEY ([ReciboId]) REFERENCES [ArchivoSala] ([Id]),
        CONSTRAINT [FK_Cuotas_Casos_CasoId] FOREIGN KEY ([CasoId]) REFERENCES [Casos] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210040932_ChatYPagos'
)
BEGIN
    CREATE INDEX [IX_Mensaje_ArchivoId] ON [Mensaje] ([ArchivoId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210040932_ChatYPagos'
)
BEGIN
    CREATE INDEX [IX_Mensaje_CasoId_Id] ON [Mensaje] ([CasoId], [Id]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210040932_ChatYPagos'
)
BEGIN
    CREATE INDEX [IX_ArchivoSala_CasoId] ON [ArchivoSala] ([CasoId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210040932_ChatYPagos'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Cuotas_CasoId_Orden] ON [Cuotas] ([CasoId], [Orden]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210040932_ChatYPagos'
)
BEGIN
    CREATE INDEX [IX_Cuotas_QrId] ON [Cuotas] ([QrId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210040932_ChatYPagos'
)
BEGIN
    CREATE INDEX [IX_Cuotas_ReciboId] ON [Cuotas] ([ReciboId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210040932_ChatYPagos'
)
BEGIN
    ALTER TABLE [Mensaje] ADD CONSTRAINT [FK_Mensaje_ArchivoSala_ArchivoId] FOREIGN KEY ([ArchivoId]) REFERENCES [ArchivoSala] ([Id]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210040932_ChatYPagos'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261210040932_ChatYPagos', N'10.0.16');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213225552_Conversaciones'
)
BEGIN
    ALTER TABLE [Mensaje] ADD [Segundos] int NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213225552_Conversaciones'
)
BEGIN
    ALTER TABLE [Mensaje] ADD [VideoLlamada] bit NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213225552_Conversaciones'
)
BEGIN
    ALTER TABLE [Casos] ADD [AbogadoLeido] int NOT NULL DEFAULT 0;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213225552_Conversaciones'
)
BEGIN
    ALTER TABLE [Casos] ADD [ClienteLeido] int NOT NULL DEFAULT 0;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213225552_Conversaciones'
)
BEGIN
    EXEC(N'UPDATE c SET ClienteLeido = COALESCE(m.ultimo, 0), AbogadoLeido = COALESCE(m.ultimo, 0)
    FROM Casos c OUTER APPLY (SELECT MAX(Id) AS ultimo FROM Mensaje WHERE CasoId = c.Id) m');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213225552_Conversaciones'
)
BEGIN
    CREATE TABLE [LlamadaActiva] (
        [Id] uniqueidentifier NOT NULL,
        [CasoId] int NOT NULL,
        [Origen] int NOT NULL,
        [Destino] int NOT NULL,
        [Video] bit NOT NULL,
        [Oferta] nvarchar(max) NOT NULL,
        [Respuesta] nvarchar(max) NULL,
        [Contestada] datetime2 NULL,
        [OrigenHasta] datetime2 NOT NULL,
        [DestinoHasta] datetime2 NOT NULL,
        CONSTRAINT [PK_LlamadaActiva] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_LlamadaActiva_AspNetUsers_Destino] FOREIGN KEY ([Destino]) REFERENCES [AspNetUsers] ([Id]),
        CONSTRAINT [FK_LlamadaActiva_AspNetUsers_Origen] FOREIGN KEY ([Origen]) REFERENCES [AspNetUsers] ([Id]),
        CONSTRAINT [FK_LlamadaActiva_Casos_CasoId] FOREIGN KEY ([CasoId]) REFERENCES [Casos] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213225552_Conversaciones'
)
BEGIN
    CREATE UNIQUE INDEX [IX_LlamadaActiva_CasoId] ON [LlamadaActiva] ([CasoId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213225552_Conversaciones'
)
BEGIN
    CREATE INDEX [IX_LlamadaActiva_Destino] ON [LlamadaActiva] ([Destino]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213225552_Conversaciones'
)
BEGIN
    CREATE INDEX [IX_LlamadaActiva_Origen] ON [LlamadaActiva] ([Origen]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213225552_Conversaciones'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261213225552_Conversaciones', N'10.0.16');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261214170613_ActividadAdministrativa'
)
BEGIN
    CREATE TABLE [ActividadAdministrativa] (
        [Id] bigint NOT NULL IDENTITY,
        [Fecha] datetime2 NOT NULL,
        [ResponsableId] int NOT NULL,
        [Modulo] nvarchar(32) NOT NULL,
        [RegistroId] int NOT NULL,
        [Referencia] nvarchar(160) NOT NULL,
        [Accion] nvarchar(64) NOT NULL,
        [Motivo] nvarchar(1000) NOT NULL,
        CONSTRAINT [PK_ActividadAdministrativa] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_Actividad_Motivo] CHECK ([Accion] NOT IN (N'Bloqueo',N'Rechazada',N'Requiere correcciones') OR LEN(LTRIM(RTRIM([Motivo]))) > 0),
        CONSTRAINT [FK_ActividadAdministrativa_AspNetUsers_ResponsableId] FOREIGN KEY ([ResponsableId]) REFERENCES [AspNetUsers] ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261214170613_ActividadAdministrativa'
)
BEGIN
    CREATE INDEX [IX_ActividadAdministrativa_Fecha] ON [ActividadAdministrativa] ([Fecha]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261214170613_ActividadAdministrativa'
)
BEGIN
    CREATE INDEX [IX_ActividadAdministrativa_Modulo_RegistroId_Id] ON [ActividadAdministrativa] ([Modulo], [RegistroId], [Id]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261214170613_ActividadAdministrativa'
)
BEGIN
    CREATE INDEX [IX_ActividadAdministrativa_ResponsableId] ON [ActividadAdministrativa] ([ResponsableId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261214170613_ActividadAdministrativa'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261214170613_ActividadAdministrativa', N'10.0.16');
END;

COMMIT;
GO

