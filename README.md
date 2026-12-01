# Internship Tracker API

A RESTful backend for managing internship application tasks, built with Node.js, Express, PostgreSQL, and Prisma.

## Features

- User registration and authentication
- JWT-based authentication with token expiration
- Password hashing using bcrypt
- User-specific task management
- CRUD operations
- Pagination, sorting, and completion filtering
- Request validation and error handling
- Configurable CORS allowlist
- Automated unit and integration testing
- Automatic test data cleanup

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Runtime |
| Express.js | REST API framework |
| PostgreSQL | Relational database |
| Prisma | ORM and database migrations |
| JWT | Authentication |
| bcrypt | Password hashing |
| Node Test Runner | Automated testing |

## Architecture

```mermaid
flowchart LR
    Client --> Express
    Express --> Middleware
    Middleware --> Routes
    Routes --> Prisma
    Prisma --> PostgreSQL
```

## Project Structure

```text
internship-tracker-backend/
├── middleware/
│   └── authMiddleware.js
├── prisma/
├── routes/
│   ├── auth.js
│   └── task.js
├── tests/
│   ├── auth.test.js
│   └── api.test.js
├── .env.example
├── index.js
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 24
- npm
- PostgreSQL
- Git

### Installation

```bash
git clone https://github.com/urCSguy/internship-tracker-backend.git
cd internship-tracker-backend
npm ci
```

Copy `.env.example` to `.env` and configure your database credentials and JWT secret.

Generate a secure JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Initialize the database:

```bash
npx prisma generate
npx prisma migrate deploy
npm start
```

The API runs at `http://localhost:5000` by default.

## API Endpoints

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| GET | /test | No | Health check |
| POST | /auth/register | No | Register user |
| POST | /auth/login | No | Authenticate user |
| GET | /dashboard | Yes | Protected dashboard |
| POST | /tasks | Yes | Create task |
| GET | /tasks | Yes | List tasks |
| PUT | /tasks/:id | Yes | Update task |
| DELETE | /tasks/:id | Yes | Delete task |

### Authentication

Protected endpoints require the following header:

```text
Authorization: Bearer YOUR_TOKEN
```

### Register or Login

```json
{
  "email": "user@example.com",
  "password": "your-password"
}
```

### Create Task

```json
{
  "title": "Apply for Software Engineer Internship"
}
```

### Update Task

```json
{
  "completed": true
}
```

### Pagination and Filtering

```text
GET /tasks?page=1&limit=5&sort=desc&completed=false
```

| Parameter | Default | Accepted Values |
|---|---|---|
| page | 1 | 1-100000 |
| limit | 5 | 1-100 |
| sort | desc | asc, desc |
| completed | All | true, false |

## Testing

Run unit tests:

```bash
npm run test:unit
```

Start the API using `npm start` in a separate terminal before running integration tests.

```bash
npm run test:integration
npm test
```

Integration tests require a local development database. They create temporary users and tasks and clean up registered test data afterward.

### Verified Results

- 8 authentication unit tests passed
- 6 API integration tests passed
- 14 total automated tests passed
- 0 known dependency vulnerabilities at the latest audit

## Security

- Password hashing with bcrypt
- HS256 JWT verification
- One-hour token expiration
- User-level task ownership enforcement
- Environment-based secret management
- Task input validation
- Configurable CORS origins

## Future Improvements

- Dedicated integration test database
- Continuous integration with GitHub Actions
- OpenAPI documentation
- Internship-specific application tracking fields

## Author

Adharsha Maharjan

Computer Science student at Minnesota State University, Mankato.

- GitHub: https://github.com/urCSguy
- LinkedIn: https://www.linkedin.com/in/adharsham/

## Deployment Security

- Authentication rate limiting: 20 requests per IP every 15 minutes.
- Email format and password validation.
- Password length: minimum 8 characters, maximum 72 UTF-8 bytes.
- Required environment variable validation at startup.
- JWT secret minimum length: 32 bytes.
- Automated testing: 14 tests passing.
- Manual rate-limiting and startup validation checks passed.

Render reverse proxy configuration is implemented. Live rate-limit enforcement and forwarded-header spoofing tests passed. Separate-client isolation remains unverified.

## Live Deployment

- API: https://internship-tracker-backend-1ex6.onrender.com
- Health check: https://internship-tracker-backend-1ex6.onrender.com/test
- Hosting: Render
- Cloud database: Neon PostgreSQL
- Deployment: GitHub automatic deployment

### Verified Cloud Operations

- User registration and login
- Authenticated CRUD operations
- Unauthorized access rejection (HTTP 401)
- Rate-limit enforcement (HTTP 429)
- Forwarded-header spoofing resistance in manual testing

### Known Limitations

- Free hosting may experience cold starts.
- In-memory rate limits reset on server restart.
- Dedicated integration test database and CI pipeline are planned.
- A temporary cloud test account remains.
