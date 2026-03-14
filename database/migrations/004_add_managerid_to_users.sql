-- Migration: Add ManagerId column to Users table for org hierarchy
-- Date: 2026-01-17

USE WhatsApp CRM;
GO

-- Add ManagerId column (self-referential foreign key)
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Users]') AND name = 'ManagerId')
BEGIN
    ALTER TABLE Users
    ADD ManagerId INT NULL;

    -- Add foreign key constraint (self-referential)
    ALTER TABLE Users
    ADD CONSTRAINT FK_Users_Manager_ManagerId
    FOREIGN KEY (ManagerId) REFERENCES Users(Id);
END
GO

PRINT 'Migration completed successfully: Added ManagerId to Users table';
GO
