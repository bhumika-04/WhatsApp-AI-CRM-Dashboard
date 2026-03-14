-- Migration: Add conversation view tracking for dashboard unread count
-- This tracks when an agent last viewed a conversation in the dashboard

-- Create table to track user's last view time per conversation
CREATE TABLE ConversationViews (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    ConversationId INT NOT NULL,
    UserId INT NOT NULL,
    LastViewedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT FK_ConversationViews_Conversation FOREIGN KEY (ConversationId) REFERENCES Conversations(Id) ON DELETE CASCADE,
    CONSTRAINT FK_ConversationViews_User FOREIGN KEY (UserId) REFERENCES Users(Id) ON DELETE CASCADE,
    CONSTRAINT UQ_ConversationViews_ConvUser UNIQUE (ConversationId, UserId)
);

-- Create index for faster lookups
CREATE INDEX IX_ConversationViews_UserId ON ConversationViews(UserId);
CREATE INDEX IX_ConversationViews_ConversationId ON ConversationViews(ConversationId);

-- Create Notifications table for dashboard notifications
CREATE TABLE Notifications (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL,
    Type NVARCHAR(50) NOT NULL, -- 'new_message', 'escalation', 'assignment', 'system'
    Title NVARCHAR(200) NOT NULL,
    Message NVARCHAR(500) NOT NULL,
    ConversationId INT NULL,
    EscalationId INT NULL,
    Priority NVARCHAR(20) NOT NULL DEFAULT 'Normal',
    IsRead BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    ReadAt DATETIME2 NULL,
    CONSTRAINT FK_Notifications_User FOREIGN KEY (UserId) REFERENCES Users(Id) ON DELETE CASCADE,
    CONSTRAINT FK_Notifications_Conversation FOREIGN KEY (ConversationId) REFERENCES Conversations(Id) ON DELETE SET NULL,
    CONSTRAINT FK_Notifications_Escalation FOREIGN KEY (EscalationId) REFERENCES Escalations(Id) ON DELETE SET NULL
);

-- Create index for faster lookups
CREATE INDEX IX_Notifications_UserId ON Notifications(UserId);
CREATE INDEX IX_Notifications_IsRead ON Notifications(UserId, IsRead);
CREATE INDEX IX_Notifications_CreatedAt ON Notifications(CreatedAt DESC);

-- Add index to Messages table for unread count calculation
CREATE INDEX IX_Messages_ConversationId_CreatedAt ON Messages(ConversationId, CreatedAt);
