-- Migration: Restore Team-Centric Member Management Architecture
-- Description: Create TeamMembers table and remove TeamId/ManagerId from Users

-- Step 0: Clean up if migration was partially run
IF OBJECT_ID('TeamMembers', 'U') IS NOT NULL
    DROP TABLE TeamMembers;

GO

-- Step 1: Create TeamMembers table
CREATE TABLE TeamMembers (
    Id INT PRIMARY KEY IDENTITY(1,1),
    TeamId INT NOT NULL,
    UserId INT NOT NULL,
    ManagerId INT NULL, -- Points to UserId within SAME team
    RoleInTeam NVARCHAR(50) NOT NULL, -- CRR | Manager | HOD | Admin
    IsActive BIT NOT NULL DEFAULT 1,
    JoinedAt DATETIME NOT NULL DEFAULT GETUTCDATE(),

    -- Foreign keys
    CONSTRAINT FK_TeamMembers_Team FOREIGN KEY (TeamId) REFERENCES Teams(Id) ON DELETE CASCADE,
    CONSTRAINT FK_TeamMembers_User FOREIGN KEY (UserId) REFERENCES Users(Id) ON DELETE CASCADE,
    CONSTRAINT FK_TeamMembers_Manager FOREIGN KEY (ManagerId) REFERENCES Users(Id),

    -- Unique constraint: A user can only be in a team once
    CONSTRAINT UQ_TeamMembers_TeamUser UNIQUE (TeamId, UserId)
);

-- Step 2: Create indexes for performance
CREATE INDEX IX_TeamMembers_TeamId ON TeamMembers(TeamId);
CREATE INDEX IX_TeamMembers_UserId ON TeamMembers(UserId);
CREATE INDEX IX_TeamMembers_ManagerId ON TeamMembers(ManagerId);

GO

-- Step 3: Migrate existing data from Users.TeamId to TeamMembers
-- (If there's existing data in Users.TeamId, migrate it)
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'TeamId')
BEGIN
    INSERT INTO TeamMembers (TeamId, UserId, RoleInTeam, IsActive, JoinedAt)
    SELECT
        u.TeamId,
        u.Id,
        u.Role,
        u.IsActive,
        u.CreatedAt
    FROM Users u
    WHERE u.TeamId IS NOT NULL;

    PRINT 'Migrated ' + CAST(@@ROWCOUNT AS VARCHAR) + ' users to TeamMembers table';
END

GO

-- Step 4: Remove TeamId and ManagerId columns from Users table

-- Drop any foreign key constraints
DECLARE @ConstraintName NVARCHAR(200);

-- Drop FK_Users_Team constraint if exists
SELECT @ConstraintName = name
FROM sys.foreign_keys
WHERE parent_object_id = OBJECT_ID('Users')
AND referenced_object_id = OBJECT_ID('Teams');

IF @ConstraintName IS NOT NULL
BEGIN
    EXEC('ALTER TABLE Users DROP CONSTRAINT ' + @ConstraintName);
    PRINT 'Dropped constraint: ' + @ConstraintName;
END

-- Drop FK_Users_Manager constraint if exists (self-referencing)
SELECT @ConstraintName = name
FROM sys.foreign_keys
WHERE parent_object_id = OBJECT_ID('Users')
AND referenced_object_id = OBJECT_ID('Users')
AND name LIKE '%Manager%';

IF @ConstraintName IS NOT NULL
BEGIN
    EXEC('ALTER TABLE Users DROP CONSTRAINT ' + @ConstraintName);
    PRINT 'Dropped constraint: ' + @ConstraintName;
END

-- Drop index on TeamId if exists
IF EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID('Users') AND name = 'IX_Users_TeamId')
BEGIN
    DROP INDEX IX_Users_TeamId ON Users;
    PRINT 'Dropped index: IX_Users_TeamId';
END

-- Drop index on ManagerId if exists
IF EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID('Users') AND name = 'IX_Users_ManagerId')
BEGIN
    DROP INDEX IX_Users_ManagerId ON Users;
    PRINT 'Dropped index: IX_Users_ManagerId';
END

-- Drop TeamId column
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'TeamId')
BEGIN
    ALTER TABLE Users DROP COLUMN TeamId;
    PRINT 'Dropped column: TeamId';
END

-- Drop ManagerId column
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'ManagerId')
BEGIN
    ALTER TABLE Users DROP COLUMN ManagerId;
    PRINT 'Dropped column: ManagerId';
END

GO

-- Verify migration
SELECT 'TeamMembers table created' AS Status, COUNT(*) AS RecordCount FROM TeamMembers;
SELECT 'Migration completed successfully' AS Status;
