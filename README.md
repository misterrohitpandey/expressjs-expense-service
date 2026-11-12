# Expense API — Express.js & JWT Authentication

A Node.js Expense API built with Express.js and MongoDB. The application uses JWT (JSON Web Tokens) to authenticate users and protect expense endpoints.

This README combines the Express.js API and JWT authentication documentation. It focuses on the application flow, API structure, authentication middleware, authorization, and local setup.

## Overview

- Node.js backend using Express.js.
- MongoDB database with Mongoose.
- REST API for managing expenses.
- User login that returns a JWT.
- JWT middleware to validate access tokens.
- Protected expense routes.
- Role-based authorization for selected operations.

## Technology stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Token (`jsonwebtoken`)
- `bcryptjs` for password-hashing functionality in the project
- Postman for API testing

## Prerequisites

- Node.js and npm
- MongoDB running locally or through the project's configured database environment
- Postman or another HTTP client

## Getting started

Install dependencies:

```bash
npm install
```

Start the application using the npm script configured in `package.json`. For example, if the project uses a watch-mode script:

```bash
npm run dev
```

The API used during development listens on port `3000`:

```text
http://localhost:3000
```

The exact start script and database connection URI should be checked in the current branch's `package.json` and environment configuration.

## Express.js application

The original Node.js service used the built-in `http` module for handling requests. It was later converted to Express.js to organize the application around Express routes and middleware.

Express.js provides:

- Route definitions for HTTP methods and URL paths.
- Middleware execution before route handlers.
- Centralized request and response handling.
- A cleaner separation between application setup, routes, middleware, and controllers.

A typical request flow in this application is:

```text
Client / Postman
      |
      v
Express application
      |
      v
Authentication middleware (for protected routes)
      |
      v
Authorization middleware (where required)
      |
      v
Route handler / controller
      |
      v
Mongoose model
      |
      v
MongoDB
```

The exact source-file names and route paths should be taken from the current branch.

## API capabilities

The Expense API supports expense operations. The implementation uses authenticated user context when accessing protected expense data.

| Operation | Purpose |
|---|---|
| Login | Authenticate a user and return a JWT |
| Get expenses | Retrieve expenses for the authenticated user |
| Create expense | Create an expense using the authenticated user's identity |
| Update expense | Update an expense through a protected endpoint |
| Delete expense | Delete an expense through a protected endpoint |

Check the Express route definitions in the current branch for the exact HTTP methods and URL paths.

## JWT authentication

JWT is used to authenticate API requests without sending the user's credentials on every request.

### Login flow

1. The client sends login credentials to the login endpoint.
2. The server validates the credentials.
3. After successful authentication, the server signs and returns a JWT.
4. The client stores the token according to its application security requirements.
5. The client sends the token when calling protected API endpoints.

### Authorization header

Protected requests include the token in the HTTP `Authorization` header:

```http
Authorization: Bearer <JWT_TOKEN>
```

A request without a token is rejected by the authentication middleware. A request with a valid token can continue to the protected route.

### Authentication middleware

The JWT authentication middleware is responsible for:

1. Reading the token from the request's authorization header.
2. Checking that a token is present.
3. Verifying the token with the configured secret.
4. Rejecting missing or invalid tokens.
5. Making the verified user information available to downstream middleware and controllers through the request object.

The expense controller uses the authenticated user's ID from the request context (`req.user.userId`) when working with user-owned expense records.

### Role-based authorization

Authentication confirms who the user is. Authorization determines whether that user is allowed to perform a particular operation.

The project includes role-based authorization through an `authorizeRole(...)` middleware. The expense creation route was configured to allow the `admin` and `manager` roles.

The route flow for an operation with both checks is:

```text
Incoming request
      |
      v
JWT authentication
      |
      v
Role authorization
      |
      v
Expense controller
```

A valid token alone does not grant access when the user's role is not permitted by the route's authorization rule.

## Password handling

The project includes the `bcryptjs` package for password-hashing functionality.

Passwords should be stored as hashes rather than as plain text. During login, the supplied password is checked against the stored hash. Verify the current user model and login controller for the exact hashing and comparison implementation used in this branch.

## Example request flow

### 1. Login

Send the user's credentials to the login endpoint configured by the application.

The response contains a JWT when authentication succeeds. Use the actual login URL and request-body fields defined in the current route/controller implementation.

### 2. Call a protected expense endpoint

Include the returned token:

```http
GET /expenses
Authorization: Bearer <JWT_TOKEN>
```

The authentication middleware verifies the token before the request reaches the expense handler.

### 3. Test without a token

Send the same protected request without the `Authorization` header. The middleware rejects the request because the token is missing.

### 4. Test with a token

Send the request with a valid bearer token. The request can proceed, subject to any route-level authorization checks.

## Environment configuration and secrets

JWT signing and verification use a secret configured through the application's environment.

- Keep the JWT secret outside source control.
- Use the same configured secret for signing and verifying tokens in the same environment.
- Do not expose the secret in API responses or client-side code.
- Configure environment variables separately for local and containerized execution.
- Do not commit real `.env` files containing secrets.

The exact environment-variable name, token expiry, signing options, and payload fields are implementation-specific; confirm them in the current branch's JWT utility/login code and environment example.

## Testing with Postman

The implementation was tested with the following scenarios:

- Login and receive a token.
- Call a protected endpoint without a token and confirm it is rejected.
- Call a protected endpoint with the returned token and confirm it is accepted.
- Check that expense access uses the authenticated user's identity.
- Check role-restricted routes with permitted and non-permitted roles.

Use the actual endpoint paths and user accounts configured in the project.

## Key concepts covered

### Express.js

- Express application setup.
- Routes and HTTP methods.
- Middleware and request lifecycle.
- Separation of route handlers/controllers.
- Passing authenticated user context through the request.

### JWT and authorization

- JWT-based authentication.
- Signing and verifying tokens.
- Bearer-token authorization header.
- Authentication middleware.
- Protected API routes.
- Role-based authorization.
- Keeping signing secrets in environment configuration.

### MongoDB integration

- Mongoose models and database access.
- Associating expense operations with the authenticated user.
- Using the user ID from verified JWT context in controllers.

## Security and implementation notes

- A JWT is signed, not encrypted by default. Do not put passwords or other secrets in its payload.
- Protect the signing secret and use HTTPS outside local development.
- Set an appropriate token expiry in the implementation.
- Validate request bodies and resource ownership on the server.
- Authentication and authorization checks should be applied consistently to every protected route.
- Avoid logging access tokens or secrets.

These are security practices to apply when reviewing the implementation; verify the actual configuration in the current source before treating each item as already implemented.

## Project-specific details to verify

The conversation confirms the Express conversion, JWT login/token response, protected expense endpoints, `req.user.userId`, and role authorization for `admin` and `manager`. The following exact implementation details were not available in the supplied project context and should be checked against the current branch:

- Exact login endpoint and request/response schema.
- Exact route paths and HTTP methods.
- Exact JWT secret environment-variable name.
- Token expiry and signing algorithm/options.
- Exact JWT payload claims.
- Exact file names and folder structure.
- Exact password hashing and comparison calls.

## Scope

This README documents Express.js, JWT authentication/authorization, and the Expense API's MongoDB integration. It does not cover Google OAuth or other authentication providers.
