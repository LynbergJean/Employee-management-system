# Employee Management System (EMS)

A full-stack employee management application built with **FastAPI** (Python) and **React** (TypeScript).

## Tech Stack

### Backend
- **FastAPI** — Python async web framework
- **MongoDB** — NoSQL database
- **Motor** — Async MongoDB driver
- **Pydantic** — Data validation
- **JWT (python-jose)** — Token-based authentication
- **bcrypt** — Password hashing
- **pytest** — Testing framework

### Frontend
- **React 19** — UI library
- **TypeScript** — Type-safe JavaScript
- **Vite** — Build tool & dev server
- **react-router-dom** — Client-side routing
- **Axios** — HTTP client
- **Chart.js** — Data visualization
- **Vitest** — Testing framework

## Features

- **Authentication** — Register, login, JWT tokens, role-based access
- **Role-Based Access Control** — Admin (full CRUD) vs User (read-only)
- **Employee CRUD** — Create, Read, Update, Delete employees
- **Dashboard** — Stats overview (total, active, inactive, by department)
- **Reports** — Pie chart of employees by department
- **My Profile** — View account info and activity logs
- **Rate Limiting** — Brute-force protection on login (5/min) and register (3/min)
- **Client-Side Filtering** — Filter employees by name or department
- **Input Validation** — Pydantic models with regex patterns, min lengths, email validation
- **Database Indexes** — Unique constraints on employeeID and email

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
| POST | /auth/register | Public | Register new user |
| POST | /auth/login | Public | Login, get JWT token |
| GET | /auth/me | Authenticated | Get current user profile |
| GET | /health | Public | Health check |
| GET | /employees | Authenticated | List all employees |
| GET | /employees/{id} | Authenticated | Get employee by ID |
| POST | /employees | Admin only | Create employee |
| PUT | /employees/{id} | Admin only | Update employee |
| DELETE | /employees/{id} | Admin only | Delete employee |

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
│   ├── api/           # Axios instance + interceptors
│   ├── components/    # Navbar, ProtectedRoutes
│   ├── context/       # AuthContext (global state)
│   ├── pages/         # Login, Register, Employees, Dashboard, Profile, Reports
│   ├── tests/
│   ├── App.tsx        # Root component + routing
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

## Deploying to AWS

The `terraform/` folder deploys the backend to Lambda, with MongoDB on EC2.

```bash
make lambda                     # builds terraform/lambda.zip from the current code
cd terraform
terraform apply \
  -var "jwt_secret_key=$(python -c 'import secrets; print(secrets.token_urlsafe(48))')" \
  -var "mongo_password=$(python -c 'import secrets; print(secrets.token_urlsafe(32))')"
```

Use two different values: one signs login tokens, the other is the database password.
Terraform keeps them in its state file, so keep `terraform.tfstate` private.
