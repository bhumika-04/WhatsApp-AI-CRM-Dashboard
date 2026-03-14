-- Create EscalationRules table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'EscalationRules')
BEGIN
    CREATE TABLE EscalationRules (
        Id INT PRIMARY KEY IDENTITY(1,1),
        Name NVARCHAR(200) NOT NULL,
        Description NVARCHAR(500) NOT NULL,
        RuleType NVARCHAR(50) NOT NULL, -- 'LowConfidence', 'NegativeSentiment', 'PaymentIntent', 'Custom'
        Priority NVARCHAR(20) NOT NULL DEFAULT 'Normal', -- 'High', 'Normal', 'Low'
        IsActive BIT NOT NULL DEFAULT 1,

        -- Rule conditions
        ConditionThreshold NVARCHAR(50) NULL,
        ConditionKeywords NVARCHAR(500) NULL,

        -- Assignment
        AssigneeTeam NVARCHAR(200) NOT NULL,
        AssigneeUserId INT NULL,

        -- Notification channels
        NotifyDashboard BIT NOT NULL DEFAULT 1,
        NotifyEmail BIT NOT NULL DEFAULT 0,
        NotifySMS BIT NOT NULL DEFAULT 0,

        -- Audit
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),

        FOREIGN KEY (AssigneeUserId) REFERENCES Users(Id) ON DELETE SET NULL
    );

    -- Create index for active rules
    CREATE INDEX IX_EscalationRules_IsActive ON EscalationRules(IsActive);
    CREATE INDEX IX_EscalationRules_Priority ON EscalationRules(Priority);
    CREATE INDEX IX_EscalationRules_RuleType ON EscalationRules(RuleType);

    PRINT 'EscalationRules table created successfully';
END
ELSE
BEGIN
    PRINT 'EscalationRules table already exists';
END
GO

-- Insert default escalation rules
IF NOT EXISTS (SELECT * FROM EscalationRules WHERE RuleType = 'LowConfidence')
BEGIN
    INSERT INTO EscalationRules (Name, Description, RuleType, Priority, IsActive, ConditionThreshold, AssigneeTeam, NotifyDashboard, NotifyEmail)
    VALUES ('Low Confidence Detection', 'Escalate when AI confidence falls below threshold', 'LowConfidence', 'High', 1, '70', 'Senior Support Team', 1, 1);

    PRINT 'Default Low Confidence rule inserted';
END
GO

IF NOT EXISTS (SELECT * FROM EscalationRules WHERE RuleType = 'NegativeSentiment')
BEGIN
    INSERT INTO EscalationRules (Name, Description, RuleType, Priority, IsActive, ConditionThreshold, AssigneeTeam, NotifyDashboard)
    VALUES ('Negative Sentiment Detected', 'Escalate when customer sentiment is negative', 'NegativeSentiment', 'Normal', 1, '-0.5', 'Customer Success Team', 1);

    PRINT 'Default Negative Sentiment rule inserted';
END
GO

IF NOT EXISTS (SELECT * FROM EscalationRules WHERE RuleType = 'PaymentIntent')
BEGIN
    INSERT INTO EscalationRules (Name, Description, RuleType, Priority, IsActive, ConditionKeywords, AssigneeTeam, NotifyDashboard, NotifyEmail, NotifySMS)
    VALUES ('Payment Intent Detected', 'Escalate when customer shows payment or order intent', 'PaymentIntent', 'High', 1, 'payment,order,buy,purchase,price,cost', 'Sales Team', 1, 1, 1);

    PRINT 'Default Payment Intent rule inserted';
END
GO
