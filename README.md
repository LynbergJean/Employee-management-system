# Employee Management System (EMS)

An employee directory where every sign-up gets its own private workspace. The person who signs up can do everything. They create logins for their team and choose what each person is allowed to do. The backend is FastAPI and MongoDB, and the frontend is React with TypeScript.

It's live at https://ems.13-219-149-188.sslip.io.

## Tech Stack

### Backend
- **FastAPI** for the web framework
- **MongoDB** for the database, through the async **Motor** driver
- **Pydantic** for validating requests and responses
- **python-jose** for JWT login tokens
- **bcrypt** for password hashing
- **pytest** for tests

### Frontend
- **React 19** with **TypeScript**
- **Vite** to build it and run the dev server
- **Tailwind CSS** for styling
- **TanStack Query** for fetching and caching, and **TanStack Table** for the people table
- **react-router-dom** for pages and links
- **Axios** for API calls
- **Recharts** for the charts
- **Vitest** for tests

## Features

- **Sign-in:** register, log in and get a JWT that lasts 30 minutes.
- **Workspaces:** each sign-up gets a private workspace. Nobody outside it can see or change its people or logins.
- **Logins and permissions:** admins create logins with an email and password, then switch five permissions on or off for each person: View, Add, Edit, Delete and Manage logins. Changes apply on the next request, even to someone already signed in.
- **Guard rails:** nobody can change their own permissions, touch the workspace owner, or give out a permission they don't have.
- **Employees:** add, view, edit and delete records.
- **Overview:** totals, active and inactive counts, and a breakdown by department.
- **Reports:** charts of employees by department.
- **Profile:** your account details, your permissions and an activity log.
- **Rate limits:** 5 login attempts and 3 sign-ups per minute from each IP address.
- **Search and filters:** find people by name or department, right in the browser.
- **Validation:** Pydantic checks ID formats, email addresses and minimum lengths.
- **No duplicates:** employee IDs are unique within a workspace, and login emails are unique everywhere.

## Prerequisites

- Python 3.11+
- Node.js 18+
- MongoDB (running locally on port 27017)
- Make

## Setup

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### Frontend

```bash
cd frontend
npm install
```

## Running

From the project root:

```bash
# Start backend (port 8000)
make run

# Start frontend (port 5173)
make fe-run
```

Or individually:

```bash
# Backend
cd backend
uvicorn app.main:app --reload

# Frontend
cd frontend
npm run dev
```

## Testing

```bash
# Backend tests
make test

# Backend tests with coverage
make test-cov

# Frontend tests
make fe-test

# Frontend tests with coverage
make fe-test-cov
```

## API Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | /auth/register | Public | Sign up and get a new workspace with every permission |
| POST | /auth/login | Public | Log in and get a JWT |
| GET | /auth/me | Signed in | Your profile, permissions and workspace |
| GET | /health | Public | Health check |
| GET | /employees | View | List the people in your workspace |
| GET | /employees/{id} | View | Get one person |
| POST | /employees | Add | Add a person |
| PUT | /employees/{id} | Edit | Update a person |
| DELETE | /employees/{id} | Delete | Remove a person |
| GET | /users | Manage logins | List the logins in your workspace |
| POST | /users | Manage logins | Create a login with a password and permissions |
| PUT | /users/{email}/permissions | Manage logins | Replace someone's permissions |
| DELETE | /users/{email} | Manage logins | Remove a login |

Records made before workspaces existed are moved into one "Shared workspace" the first time the API starts. Old admins get every permission there, and old users get View.

## Architecture

```
backend/
├── app/
│   ├── auth/          # Password hashing, JWT utils
│   ├── controller/    # Business logic
│   ├── core/          # Settings, rate limiter, exceptions
│   ├── db/            # MongoDB connection
│   ├── models/        # Pydantic schemas (request/response)
│   ├── repository/    # Database operations
│   ├── routes/        # HTTP endpoint definitions
│   ├── dependencies.py
│   └── main.py
└── tests/

frontend/
├── src/
│   ├── components/    # Layout, UI pieces, the people table, charts
│   ├── context/       # Auth and theme state
│   ├── hooks/         # Small shared hooks
│   ├── lib/           # Axios client, queries, session handling, types
│   ├── pages/         # Login, Register, Overview, People, Team, Profile, Reports
│   ├── tests/
│   ├── App.tsx        # Routes
│   └── main.tsx       # Entry point
```

## Environment Variables

### Backend (.env)

Copy `backend/.env.example` to `backend/.env`, then set `JWT_SECRET_KEY` to your own random value:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

```
APP_ENV=development
APP_NAME=Employee Management System
MONGO_URL=mongodb://localhost:27017
DB_NAME=ems_db
MONGO_TEST_DB_NAME=ems_test_db
JWT_SECRET_KEY=<your own random value, at least 32 characters>
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
BCRYPT_ROUNDS=12
```

`JWT_SECRET_KEY` signs every login token, so anyone who knows it can sign in as any user.
The backend won't start without one, or with a placeholder or a key under 32 characters.
Never commit it, and use a different value for every deployment.

### Frontend (.env)
```
VITE_API_BASE_URL=http://localhost:8000
```

## Deploying

The live copy runs in Docker on an ARM server that also hosts another project. There are three containers: MongoDB, the API and an nginx that serves the frontend. nginx also passes anything under `/api/` to the API, so the browser only ever talks to one address. Caddy, which belongs to the other project, handles HTTPS in front of it all.

The files are in `deploy/server/`:

- `compose.yml` defines the three containers, each with a memory cap.
- `nginx.conf` serves the frontend and forwards API calls.
- `make_env.sh` writes a `.env` with a fresh database password and JWT key. It never prints them and won't overwrite an existing file.

### First time on a server

```bash
ssh <server> 'mkdir -p ~/ems'
scp deploy/server/* <server>:ems/
ssh <server> 'cd ~/ems && ./make_env.sh <your hostname>'
```

Then build and ship the code as described below, and run `docker compose up -d` in `~/ems`.

### Shipping a new version

Build the API image on your own machine. The server is ARM, so build for `linux/arm64`:

```bash
docker build --platform linux/arm64 -t ems-api:latest backend
docker save ems-api:latest | gzip | ssh <server> 'docker load'
```

Build the frontend with the API under `/api` and copy it over:

```bash
cd frontend
VITE_API_BASE_URL=/api npm run build
tar -cz dist | ssh <server> 'tar -xz -C ~/ems && chmod -R a+rX ~/ems/dist'
```

Then restart on the server:

```bash
ssh <server> 'cd ~/ems && docker compose up -d'
```

### Things to know

- Only the nginx container joins the other project's Docker network. Don't name a service `web`, `backend`, `mongo` or `db`, or it will clash with that project's names on the shared network.
- The Caddy site block for EMS lives only on the server, in the other project's Caddyfile. If that project rebuilds its web container from its own repo, EMS goes offline until the block is added back.
- Never run `docker compose down -v` or `docker system prune --volumes` on that server. Either one deletes data.

### The old AWS setup

The `terraform/` folder holds the first deployment: the API on Lambda behind API Gateway, the frontend on CloudFront and S3, and MongoDB on EC2. It was shut down in December 2026, and the code stays here for reference. To bring it back, run `make lambda`, then `terraform apply` in `terraform/` with a `jwt_secret_key` and a separate `mongo_password`. Terraform keeps both in its state file, so keep that file private.
