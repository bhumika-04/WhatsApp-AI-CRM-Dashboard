-- Migration: Add Phone and TeamId columns to Users table
-- Date: 2026-01-17

USE WhatsApp CRM;
GO

-- Add Phone column
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Users]') AND name = 'Phone')
BEGIN
    ALTER TABLE Users
    ADD Phone NVARCHAR(50) NOT NULL DEFAULT '';
END
GO

-- Add TeamId column
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Users]') AND name = 'TeamId')
BEGIN
    ALTER TABLE Users
    ADD TeamId INT NULL;

    -- Add foreign key constraint
    ALTER TABLE Users
    ADD CONSTRAINT FK_Users_Teams_TeamId
    FOREIGN KEY (TeamId) REFERENCES Teams(Id);
END
GO

PRINT 'Migration completed successfully: Added Phone and TeamId to Users table';
GO
