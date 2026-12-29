# RajeshRajchalPlatform

## Private configuration

On each development machine run `git config --local core.hooksPath .githooks`.
Run `node check-private.mjs` to check the Git index before committing. This is a
heuristic check. Review the staged diff as well, including binary files and metadata.
Never put credentials in client code, VITE_ variables, public assets or build inputs.

For deployment create a Host entry named `portfolio-deploy` in your personal
`~/.ssh/config`. Set HostName and User there. Use the SSH password prompt or an
SSH agent. The Linux helper resolves the staging directory from the sudo caller
and inherits the backend group from the last installed JAR.

The optional local file `frontend/src/resume/Resume_Rajesh-Rajchal.pdf` is ignored
by Git but **public when built and deployed**. Use a copy approved for publication.
Without it the PDF link is omitted. Back up local databases and documents outside
the checkout before switching branches or pulling changes that untrack these files.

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
In production Nginx serves the built frontend and proxies only /api/health to Spring Boot.

## Verification

- From backend, `.\gradlew.bat test bootJar` runs tests using temporary databases and builds the executable JAR.
- From frontend, `npm.cmd test` checks API response handling and `npm.cmd run build` produces dist.

## Release from Windows Git Bash

Use the project root on Windows. Run `(cd frontend && npm ci)` after a fresh checkout or a lockfile
change to synchronize installed dependencies. Git Bash needs Java 21 available to Gradle, Node,
npm, ssh and tar. The deployment uses the local working tree, including uncommitted source edits.
Review `git status --short`, both scripts and frontend public assets before publishing.

```bash
./deploy.sh --check
```

`--check` runs the backend tests and bootJar task, then frontend tests and the Vite build.
It verifies SHA-256 hashes under an ignored build/release-* directory and exits before SSH.
Expect a verified package path. Each run creates a fresh
package. Never put secrets or development data into frontend/public or Vite client variables.

For a live deployment run `./deploy.sh`. It repeats the local checks and asks you to type
`deploy` before connecting to the private SSH alias `portfolio-deploy`. SSH and sudo may prompt
separately. Use the server's usual verified SSH host key. No passwords belong in the scripts.

1. The script streams the JAR, frontend and manifest through SSH using tar. Ubuntu extracts them
   into a new private ~/stage-release-* directory and verifies the hashes. If transfer fails,
   activation is skipped. Rerun ./deploy.sh to use a fresh directory. Partial uploads stay in staging.
2. SSH runs the local release.sh helper via sudo on Ubuntu. It uses flock to serialize activation,
   records the current release and verifies the installed files under /opt/rajeshrajchal/releases.
3. It switches /opt/rajeshrajchal/current atomically and restarts rajeshrajchal-backend. Expect
   brief API downtime. Nginx continues serving the frontend through current.
4. It checks the homepage against the installed HTML and queries /api/health through local Nginx
   with the www host header. If restart or verification fails, it attempts to restore the previous
   link, restart the old backend and recheck it. Power loss or an interrupted SSH session can
   require manual recovery. Keep the printed previous release path.

The server must already have the release layout, service account, Nginx and systemd units.
Cloudflare Tunnel connects to Nginx on 127.0.0.1:80. Spring Boot listens on 127.0.0.1:8080.
The service reads /etc/rajeshrajchal/application.env. Keep that file owned by root with mode 600
when systemd loads it via EnvironmentFile. Set DATABASE_PATH there to the existing absolute database
path outside the web root. Keep PEOPLE_API_ENABLED=false. Keep SERVER_ADDRESS on loopback and
PORT consistent with Nginx. Store future credentials outside the repository and frontend.
Deployment does not migrate or back up data. Keep schema changes compatible with the fallback release.
Local packages, remote staging copies and installed releases are retained. Monitor disk use.

After activation verify public routing from Windows Git Bash with
`curl -fsSL https://rajeshrajchal.com/api/health`. Expect `{"status":"ok"}`.
Open https://www.rajeshrajchal.com and test the API button. These checks cover the public tunnel
and browser, which the server's local health checks do not exercise.

### Manual recovery on Ubuntu

After SSH login, use `readlink -e /opt/rajeshrajchal/current` and
`sudo journalctl -u rajeshrajchal-backend -n 50 --no-pager` to inspect the active release and logs.
When no deployment is running, set previous to the verified working release printed by deploy.sh.
Replace the placeholder before running the block. A pre-existing restore link stops the operation.

```bash
previous=/opt/rajeshrajchal/releases/REPLACE_WITH_PREVIOUS_RELEASE
test -s "$previous/backend/app.jar" &&
test -s "$previous/frontend/index.html" &&
sudo ln -sT "$previous" /opt/rajeshrajchal/.restore &&
sudo mv -Tf /opt/rajeshrajchal/.restore /opt/rajeshrajchal/current &&
sudo systemctl restart rajeshrajchal-backend
```

After Spring Boot starts, repeat the public checks. This switches application files only.

