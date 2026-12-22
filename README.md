# BAM AI Helpdesk Automation System (BAM 3)

Production-oriented AI-powered Helpdesk Automation System designed to automatically detect, classify, approve, and execute Helpdesk Tickets from **BAM 3**.

---

## 1. Architectural Principles

AI is restricted to **intent classification**, **entity extraction**, and **explanation generation**. It **NEVER** has direct write/SQL access to BAM 3 databases or arbitrary REST APIs.

```
Ticket
  ↓
Context Builder (Loads Trip & Part data from BAM PostgreSQL Read Repository)
  ↓
AI Intent Classification (Gemini 3.6 Flash / Structured JSON)
  ↓
Structured AI Decision
  ↓
Validation Engine (Trip status & inventory checks)
  ↓
Automation Rules Engine (Deterministic confidence & policy evaluation)
  ↓
Approval Engine (Auto-Approve vs. Human Review)
  ↓
Action Resolver (Maps intent to IBamActionHandler)
  ↓
BAM 3 API Handler (REST API mutation with Idempotency Key)
  ↓
Verification & Ticket Resolution
  ↓
Immutable Audit Log
```

---

## 2. Project Directory Structure

```
.
├── BamAiAutomation.sln               # C# .NET 10 Enterprise Solution
├── src/
│   ├── BamAi.Domain/                 # Entities, Enums, Value Objects
│   │   ├── Entities.cs
│   │   └── Enums.cs
│   ├── BamAi.Application/            # Rules Engine, Interfaces, Action Handlers
│   │   ├── Interfaces.cs
│   │   └── Services.cs
│   ├── BamAi.Infrastructure/         # EF Core PostgreSQL DbContext, Mock BAM Repos, Gemini SDK
│   │   ├── AutomationDbContext.cs
│   │   ├── MockBamServices.cs
│   │   └── GeminiTicketAnalyzer.cs
│   ├── BamAi.Contracts/              # Strongly typed DTOs & Contracts
│   │   └── Dtos.cs
│   ├── BamAi.Api/                    # ASP.NET Core REST API
│   │   └── Program.cs
│   └── BamAi.Worker/                 # .NET BackgroundService Workers
│       └── BackgroundServices.cs
├── tests/
│   ├── BamAi.UnitTests/              # xUnit tests for Rules Engine & Confidence Thresholds
│   │   └── RulesEngineTests.cs
│   └── BamAi.IntegrationTests/       # Pipeline integration tests
│       └── PipelineIntegrationTests.cs
├── frontend/
│   └── bam-ai-admin/                 # Angular 18 Standalone Enterprise Frontend
│       ├── angular.json
│       ├── package.json
│       └── src/app/app.component.ts
├── server.ts                         # Express Full-Stack Host & Gemini API proxy
└── src/                              # Enterprise React Dashboard (Live Cloud Run Host)
    ├── App.tsx
    ├── types.ts
    └── components/
```

---

## 3. How to Run

### Live Interactive Cloud Run Application (Node.js/Express)
1. Environment is pre-configured on Port `3000`.
2. Run development server:
   ```bash
   npm run dev
   ```
3. Open the preview URL to access the interactive **BAM 3 AI Automation Operations Dashboard**.

### C# .NET 10 Solution (`BamAiAutomation.sln`)
To build and test the .NET 10 backend projects:
```bash
# Build C# solution
dotnet build BamAiAutomation.sln

# Run xUnit Unit & Pipeline Integration Tests
dotnet test tests/BamAi.UnitTests/BamAi.UnitTests.csproj
dotnet test tests/BamAi.IntegrationTests/BamAi.IntegrationTests.csproj

# Run ASP.NET Core API
dotnet run --project src/BamAi.Api/BamAi.Api.csproj

# Run .NET Background Worker
dotnet run --project src/BamAi.Worker/BamAi.Worker.csproj
```

### PostgreSQL Database Schema Setup (EF Core)
```bash
# Apply EF Core migrations to PostgreSQL
dotnet ef database update --project src/BamAi.Infrastructure/BamAi.Infrastructure.csproj --startup-project src/BamAi.Api/BamAi.Api.csproj
```

### Angular Frontend (`bam-ai-admin`)
```bash
cd frontend/bam-ai-admin
npm install
npm run start
```

---

## 4. Key Automation Modes

- **OFF**: All ticket processing paused.
- **DRY_RUN** (Default): System classifies tickets, evaluates rules, checks inventory, and logs hypothetical actions (`WOULD_EXECUTE_INSTALL_PART`) without mutating BAM 3 databases or executing live REST APIs.
- **LIVE**: System auto-approves valid tickets, executes idempotent BAM REST API calls, updates part inventory status to `INSTALLED`, and closes tickets.
