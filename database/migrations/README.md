# Database Migrations

This folder contains SQL migration scripts for the WhatsApp CRM WhatsApp AI Automation Platform.

## How to Run Migrations

### Option 1: SQL Server Management Studio (SSMS)
1. Open SSMS and connect to your SQL Server
2. Open the migration file
3. Execute the script

### Option 2: Command Line (sqlcmd)
```bash
sqlcmd -S YOUR_SERVER_NAME -d WhatsApp CRM -i 008_AddWebhookSecretToSessions.sql
```

### Option 3: Using dotnet CLI
```bash
# From the backend directory
cd backend
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "YOUR_CONNECTION_STRING"
```

## Migration History

| # | File | Description | Date |
|---|------|-------------|------|
| 003 | add_phone_teamid_to_users.sql | Added phone and team ID to users | - |
| 004 | add_managerid_to_users.sql | Added manager ID to users | - |
| 005 | restore_team_members_architecture.sql | Restored team members architecture | - |
| 006 | CreateEscalationRulesTable.sql | Created escalation rules table | - |
| 007 | AddConversationViewTracking.sql | Added conversation view tracking | - |
| **008** | **AddWebhookSecretToSessions.sql** | **Added webhook secret to sessions** | **2026-01-20** |

## Latest Migration (008)

**Purpose**: Add `InteraktWebhookSecret` column to `WhatsAppSessions` table for secure webhook validation.

**Changes**:
- Adds nullable `NVARCHAR(500)` column `InteraktWebhookSecret`
- Enables per-session webhook secret storage
- Supports secure webhook validation from Interakt

**To Apply**:
```sql
sqlcmd -S YOUR_SERVER -d WhatsApp CRM -i database/migrations/008_AddWebhookSecretToSessions.sql
```

**Rollback** (if needed):
```sql
ALTER TABLE WhatsAppSessions DROP COLUMN InteraktWebhookSecret;
```
