# Interview Guide: Employee Management System

This guide explains your project in a way you can confidently discuss in technical interviews.

---

## The 30-Second Pitch

"I built a full-stack Employee Management System during my bootcamp. The backend is a FastAPI REST API that manages employee records with role-based access control—admins can create/edit/delete, regular users can only read. It uses MongoDB for persistence and JWT tokens for authentication. The frontend is a React app with TypeScript that consumes the API. The whole thing is deployed on AWS Lambda with Terraform for infrastructure-as-code."

---

## Architecture Overview

### Three Layers (Why?)

Your app has three clear layers. **Why?** Because separating concerns makes it:
- **Testable** — You can test each layer independently
- **Maintainable** — Change the database later without touching business logic
- **Scalable** — Easy to add features without breaking existing code

```
Routes (FastAPI endpoints)
    ↓
Controllers (Business logic: validation, authorization)
    ↓
Repository (Data access: only place that touches the database)
    ↓
Database (MongoDB)
```

**Interview Answer:** "I separated data access from business logic. The repository is the ONLY file that touches the database. The controller handles validation and authorization. The route just maps HTTP verbs to functions. This means if we switched from MongoDB to PostgreSQL, only the repository changes—the rest of the code is untouched."

---

## Core Concepts to Master

### 1. Pydantic Models (Why 3 Models for Users?)

```python
UserCreate      → Input validation (what the client sends)
UserInDB        → Storage format (what lives in MongoDB)
UserResponse    → Output format (what we send back)
```

**Why separate them?**

- **Security**: `UserResponse` never includes `hashed_password`. This is enforced by the type system.
- **Flexibility**: You can add fields to `UserInDB` (like internal audit logs) without changing the API contract
- **Clarity**: Each model documents exactly what data is valid at that stage

**Interview Answer:** "Each model serves a purpose. `UserCreate` validates incoming requests—if the password is too short, Pydantic rejects it before it reaches the database. `UserInDB` represents what's actually stored—you'll notice it has `hashed_password`, never plaintext. `UserResponse` is the API contract—it explicitly omits sensitive fields. If I add a field to the database later, I only add it to `UserInDB` and `UserResponse`, not `UserCreate`. The schema is self-documenting."

---

### 2. Dependency Injection (FastAPI's `Depends()`)

Look at this route:
```python
@app.post("/employees")
async def create_employee(
    employee: EmployeeCreate,
    controller: EmployeeController = Depends(get_employee_controller),
    current_user: str = Depends(get_current_user),
    role = Depends(require_role("admin"))
):
    return await controller.create(employee)
```

**What's happening?**
- `Depends(get_employee_controller)` → FastAPI calls `get_employee_controller()`, which returns a controller with the database connection already wired up
- `Depends(get_current_user)` → Extracts the JWT token, decodes it, validates it, returns the user's email. If the token is bad, it raises 401
- `Depends(require_role("admin"))` → Checks if the user is an admin. If not, raises 403

**Why is this good?**
- You don't need to manually pass the database or token around
- Dependencies are reusable: `get_current_user` is used by 5 different routes
- Testing is easier: you can mock the dependency

**Interview Answer:** "FastAPI's dependency injection system is really elegant. Instead of manually passing things around, you declare what you need, and FastAPI handles it. Each dependency is a function that returns what's needed. So `Depends(get_employee_controller)` means 'call this function and inject its return value.' If a dependency fails (like a bad token), FastAPI automatically returns the right HTTP error. This keeps the route handler clean and testable."

---

### 3. Async/Await (Motor Driver)

Your database driver is **Motor**, which is async MongoDB:

```python
# Normal (blocking)
user = db.users.find_one({"email": email})

# Async (non-blocking)
user = await db.users.find_one({"email": email})
```

**Why async?**

When the database is slow, blocking code pauses the whole app. Async code lets FastAPI handle other requests while waiting for the database:

```
Without async (bad):
Request 1 hits DB (1 second wait) → blocks Request 2 → slow

With async (good):
Request 1 hits DB (1 second wait)
  ↓ (while waiting, handle Request 2)
  ↓ (while waiting, handle Request 3)
Request 1 finishes → respond
```

**Interview Answer:** "I used async/await throughout because FastAPI is built for it. Motor is the async driver for MongoDB. When code hits `await db.users.find_one()`, it doesn't block—the event loop can handle other requests. If I had used the synchronous driver, 10 concurrent requests would create 10 threads, and that gets expensive. Async lets me handle many concurrent requests with just one thread."

---

### 4. Password Hashing (bcrypt)

```python
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())
```

**Why bcrypt and not just SHA256?**

- SHA256 is **one-way but fast**. Someone could hash 10 billion passwords and compare (brute force)
- bcrypt is **one-way and slow**. Taking 0.1 seconds per guess means 10 guesses takes 1 second. Brute force becomes infeasible

**Interview Answer:** "Passwords are never stored in plaintext. When a user registers, I hash the password with bcrypt before storing it. bcrypt is deliberately slow—it takes ~100ms per hash. This makes brute-force attacks impractical. When the user logs in, I hash their input and compare it to the stored hash. The hashes will match if the password is correct. I never store or transmit the plaintext password."

---

### 5. JWT Tokens (Authentication)

```python
def create_access_token(email: str, role: str, expires_in: int = 3600):
    payload = {
        "email": email,
        "role": role,
        "exp": datetime.utcnow() + timedelta(seconds=expires_in)
    }
    token = jwt.encode(payload, SECRET_KEY, algorithm="HS256")
    return token
```

**How it works:**

1. User logs in → password correct → server creates a JWT
2. JWT contains: email, role, expiry time (all signed with secret key)
3. Client stores JWT in localStorage
4. Client includes JWT in every request: `Authorization: Bearer <token>`
5. Server decodes JWT: verifies signature, checks expiry, extracts email

**Why JWT?**

- **Stateless**: Server doesn't need to store sessions. The JWT IS the proof
- **Scalable**: 100 servers can verify the same JWT without talking to each other
- **Mobile-friendly**: Works great with mobile apps and SPAs

**Why include role in the token?**

Instead of querying the database on every request, the role is in the token. This is fast but means if you change a user's role, they need a new token (usually they log out and back in).

**Interview Answer:** "JWT tokens are self-contained proof of identity. When a user logs in, I create a token that includes their email, role, and an expiry time. I sign it with a secret key so it can't be forged. The client stores this and includes it in every request. When I receive it, I verify the signature and check expiry. This is stateless—I don't need to store sessions on the server. And it's fast—I don't hit the database to check authorization on every request."

---

### 6. Rate Limiting (Sliding Window Algorithm)

```python
# Config
RATE_LIMITS = {
    "login": {"max_requests": 5, "window_seconds": 60},
    "register": {"max_requests": 3, "window_seconds": 60},
}

# Check if rate limited
def is_rate_limited(action: str, identifier: str) -> bool:
    limit = RATE_LIMITS[action]
    window_key = f"{action}:{identifier}"
    requests_in_window = count_requests_in_last_60_seconds(window_key)
    return requests_in_window >= limit["max_requests"]
```

**Why rate limiting?**

- **Prevent brute force**: Max 5 login attempts per minute = 300 attempts/hour. With bcrypt, that's 30 seconds to try them all
- **Prevent spam**: Max 3 registrations per minute limits fake account creation
- **Fair usage**: Prevents one user from taking down the server

**Interview Answer:** "I implemented rate limiting to prevent abuse. Using a sliding window algorithm, I track how many requests each user makes in a time period. If they exceed the limit, I return a 429 (Too Many Requests) with a Retry-After header. For login, it's 5 attempts per minute. For registration, it's 3 per minute. This makes brute-force attacks impractical while allowing legitimate users to work normally."

---

## Key Design Decisions

### Why MongoDB?

- **Flexible schema**: Employee fields can change without migrations
- **Fast for prototyping**: No schema planning upfront
- **Built for async**: Motor driver works well with FastAPI

**BUT**: If you had relational data (orders → items), PostgreSQL would be better.

### Why FastAPI over Flask?

- **Built-in async**: Flask requires extra work
- **Automatic validation**: Pydantic validates and converts types
- **Auto docs**: FastAPI generates Swagger docs for free
- **Better for scale**: Designed for modern async Python

### Why Terraform?

- **Infrastructure as code**: All AWS config in one Git repo
- **Reproducible**: Run `terraform apply` in a new AWS account, get the same setup
- **Easy to destroy**: `terraform destroy` cleans everything up

---

## The Data Flow (End to End)

### Registration

```
1. Frontend sends POST /auth/register with {name, email, password}

2. FastAPI validates with UserRegister schema
   - name: min 2 characters? ✓
   - email: valid email format? ✓
   - password: min 6 characters? ✓

3. Controller checks: is this email already used?
   Repository.find_user_by_email(email)
   - If yes: raise DuplicateEmailError → 409 Conflict

4. Controller hashes password
   hashed = bcrypt.hashpw(password)

5. Controller inserts into database
   Repository.create_user(UserInDB(email, hashed_password))
   - MongoDB throws error if duplicate (shouldn't happen, but safety check)

6. Controller returns UserResponse (no hashed_password!)
   → Frontend sees: {id, name, email, role: "user", activity_logs: []}

7. Frontend saves to localStorage, redirects to login
```

### Login

```
1. Frontend sends POST /auth/login with {email, password}

2. Controller finds user by email
   user = await repository.find_user_by_email(email)
   - If not found: raise HTTPException(401, "Invalid credentials")

3. Controller verifies password
   bcrypt.checkpw(password, user.hashed_password)
   - If false: raise HTTPException(401, "Invalid credentials")

4. Controller creates JWT token
   token = create_access_token(email=user.email, role=user.role)

5. Controller returns LoginResponse
   {access_token: token, token_type: "bearer"}

6. Frontend saves token to localStorage
   - Decodes to extract role
   - Sets Authorization header for future requests
```

### Getting Employees (Authenticated)

```
1. Frontend sends GET /employees with Authorization: Bearer <token>

2. FastAPI middleware extracts Authorization header
   token = request.headers["Authorization"].split(" ")[1]

3. Dependency get_current_user runs:
   - Decodes JWT: decode_access_token(token)
   - Validates: is expiry in the future? Is signature valid?
   - Returns: user's email

4. Route handler receives email from dependency
   @app.get("/employees")
   async def get_employees(current_user: str = Depends(get_current_user)):
       # current_user is already the email, no need to validate again

5. Controller fetches employees
   employees = await repository.get_all_employees()

6. Controller converts to response models (Pydantic serializes)
   responses = [EmployeeResponse(**emp) for emp in employees]

7. FastAPI sends JSON back to frontend
   [
     {employeeID: "EMP0000000001", name: "Jane", email: "jane@...", ...},
     {employeeID: "EMP0000000002", name: "Bob", email: "bob@...", ...},
   ]

8. Frontend renders table
```

---

## How to Explain Each Layer in an Interview

### Repository Layer

"The repository is the data access layer. It's the ONLY place that talks to MongoDB. Methods like `create_user()`, `find_user_by_email()`, `get_all_employees()` encapsulate database operations. This is good because if we switch databases, only this file changes. The repository raises `DuplicateKeyError` if a unique constraint is violated, and the controller catches it and converts it to an HTTP error."

### Controller Layer

"The controller is the business logic layer. It orchestrates everything: check if the user exists, hash the password, call the repository to insert, catch errors. It decides what HTTP error to return. It converts raw database objects to response models. The controller doesn't know or care how the data is stored—it just calls the repository."

### Route Layer

"Routes are just the HTTP interface. They define endpoints and what parameters they accept. They use `Depends()` to inject dependencies like the current user or the controller. The route handler is typically 3-5 lines: accept input, call controller, return response. All the real work is in the controller."

---

## Common Interview Questions

### Q: How do you prevent an admin from deleting their own access?

"Good question. Right now, I don't—that's a gap. In production, I'd add a check: if you're deleting a user and they're an admin, check if this is the last admin. If yes, reject the request with 'Cannot delete last admin.'"

### Q: What happens if the database is down?

"Motor will raise an exception when trying to query. This bubbles up to the controller, which doesn't catch it, so it bubbles to FastAPI's exception handler. FastAPI returns a 500 error. In production, I'd add a health check endpoint and a circuit breaker to fail fast instead of timing out."

### Q: How do you handle concurrent requests?

"FastAPI uses an async event loop. When one request awaits the database, the event loop switches to another request. Motor supports multiple concurrent operations. The database connection pool handles multiple connections. This way, 100 concurrent requests don't require 100 threads—just one thread switching between them."

### Q: How is the frontend protected?

"The frontend is just static files—HTML, CSS, JS. The actual protection is the backend API. Every endpoint that needs authentication uses `Depends(get_current_user)`, which requires a valid JWT. The frontend stores the JWT in localStorage and includes it with every request. If the token is missing or invalid, the backend returns 401. The frontend then redirects to login."

### Q: Why did you use MongoDB instead of PostgreSQL?

"For this bootcamp project, MongoDB was simpler—no schema migrations, no complex joins. Employee records are mostly independent. However, if the system grows (orders, shipments, inventory), PostgreSQL would be better because of relational integrity. For this use case, MongoDB's flexibility and async driver (Motor) made sense."

### Q: How do you test this?

"I use pytest with fixtures. The test database is a separate MongoDB instance (or a fake in-memory one). Tests register users, log in, get tokens, and make requests. Fixtures like `admin_client` already have a valid token. The conftest.py file sets up common fixtures so tests are concise and reusable. The rate limiter has a `reset_rate_limits()` function so tests aren't affected by previous runs."

---

## Words to Use in Interviews

- **Stateless** — No server-side sessions; JWT is proof of identity
- **Async/non-blocking** — Code doesn't pause when I/O happens
- **Encapsulation** — Repository hides database implementation
- **Separation of concerns** — Each layer has one job
- **Dependency injection** — FastAPI injects dependencies instead of hard-coding them
- **Rate limiting** — Prevent abuse by capping requests per user per minute
- **Schema validation** — Pydantic checks types and constraints before business logic

---

## Red Flags to Avoid

❌ "I don't know why I used async"  
✅ "I used async because FastAPI is built for it and Motor is the async MongoDB driver. This lets one thread handle multiple requests efficiently."

❌ "I stored passwords... I think they're hashed"  
✅ "I hash passwords with bcrypt before storing. Bcrypt is deliberately slow to prevent brute-force attacks."

❌ "The JWT is generated... somewhere"  
✅ "The JWT is created after successful login. It contains email, role, and expiry, signed with a secret key. The signature prevents forgery."

❌ "The frontend just... works with the backend"  
✅ "The frontend stores the JWT from login, includes it in the Authorization header on every request, and FastAPI validates it before responding."

---

## Practice Pitch: "Walk Me Through Your Project"

*2-3 minutes, hitting all the key points:*

"I built a full-stack Employee Management System. Here's the architecture:

**Backend**: FastAPI REST API with three layers. The route layer maps HTTP requests to endpoints. The controller layer handles business logic—validation, authorization, data transformation. The repository layer is the ONLY place that touches MongoDB—this keeps concerns separated.

**Authentication**: Users register with email/password. The password is hashed with bcrypt before storing—bcrypt is deliberately slow to prevent brute-force attacks. On login, I verify the password and create a JWT token containing email, role, and expiry. The token is signed so it can't be forged. On subsequent requests, FastAPI extracts the token from the Authorization header, verifies the signature and expiry, and injects the user's email into the route handler.

**Data Models**: I use three Pydantic models for users: UserCreate validates input, UserInDB is what's stored in the database (with hashed password), and UserResponse is what's sent to the client (without the hashed password). This keeps security at the type level.

**Authorization**: Admins can create, edit, delete employees. Regular users can only read. This is enforced with role checks in the controller layer.

**Async**: I used Motor, the async MongoDB driver, and FastAPI's async/await syntax. This lets one thread handle many concurrent requests without blocking.

**Deployment**: Everything is defined as Terraform—the Lambda function, API Gateway, S3 bucket for the frontend, EC2 instance for MongoDB. This means I can reproduce the whole stack in a new AWS account by running `terraform apply`.

The result is a scalable, maintainable system that separates concerns, validates input, hashes passwords, and authorizes based on roles."

---

## Final Tip

When you interview, don't just say what the code does. **Explain why you made that choice.** Why async? Why Pydantic? Why three models? Why rate limiting? The "why" is what separates someone who copied a tutorial from someone who understands the system.

Good luck! 🚀
