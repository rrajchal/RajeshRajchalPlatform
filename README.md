# RajeshRajchalPlatform

## Windows development

Use a Java 21 toolchain and Node.js 22.24 or 24. The Gradle wrapper and npm lockfile pin the build inputs.

### Backend

In Windows PowerShell from the project root, use a private development database with the current schema.
Replace the example path with an existing absolute file path. Keep both original databases intact until
their data has been backed up and reconciled.

```powershell
Set-Location backend
$env:DATABASE_PATH = 'D:\development-data\platform-dev.db'
.\gradlew.bat bootRun
```

`bootRun` starts Spring Boot on 127.0.0.1 using port 8080 by default. A missing or relative
database path stops startup. SQLite opens the file in read/write mode without creating it.
Automatic schema updates are disabled. Do not override Hibernate schema settings against real data.

GET `/api/health` reports application liveness. It does not test database readiness.
The contact API is disabled by default. For isolated local testing only, set
`$env:PEOPLE_API_ENABLED = 'true'` before startup. The person table must contain
id, first_name, last_name, email and phone_number. Startup checks those columns without reading rows.
Anyone who can reach the enabled routes can read and modify records, including through a reverse proxy.
Keep this setting off for public deployments.

### Frontend

In a second Windows PowerShell terminal from the project root, use the existing installation.
For a fresh checkout, run `npm.cmd ci` inside frontend to install locked dependencies first.

```powershell
Set-Location frontend
npm.cmd run dev
```

Open the URL printed by Vite and select **Check API connection**. Expect **API connected.**
Vite forwards /api requests to http://127.0.0.1:8080. If you change the backend PORT,
set API_PROXY_TARGET to the corresponding origin in the frontend terminal before starting Vite.
A static production build needs a same-origin /api reverse proxy. The Worker assets configuration
alone does not provide one.

## Verification

- From backend, `.\gradlew.bat test bootJar` runs tests using temporary databases and builds the executable JAR.
- From frontend, `npm.cmd test` checks API response handling and `npm.cmd run build` produces dist.

