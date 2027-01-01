# Local Setup

Create `server/.env` with placeholder-backed local values and never commit real credentials:

```text
PORT=5000
MASTER_DB_URI=mongodb://<user>:<password>@<host>:27017/tenantos_master?ssl=true&replicaSet=<replica>&authSource=admin
JWT_SECRET=<replace-with-a-long-local-secret>
TENANT_DB_BASE_URI=mongodb://<user>:<password>@<host>:27017
CLIENT_URL=http://localhost:5173
```

On Windows, Atlas `mongodb+srv://` lookups can fail with `querySrv ECONNREFUSED`. Use the standard Atlas `mongodb://` connection string for local Node.js testing, preserving `/tenantos_master`, `ssl=true`, the Atlas `replicaSet`, and `authSource=admin`. Do not hardcode DNS servers in `server.js`.

From `server/`, run the idempotent fixture and verification commands:

```powershell
npm run tenants:seed
npm run roles:seed
npm run workspace:seed
npm run test:isolation
npm run test:rbac
npm start
```

In a second terminal, run `cd client; npm run dev`. Wildcard tenant testing is supported at `http://pw.localhost:5173`, `http://swiggy.localhost:5173`, `http://nykaa.localhost:5173`, and `http://unacademy.localhost:5173`.
