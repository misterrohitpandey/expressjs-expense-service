# Express Expense Service - Google OAuth 2.0 / OpenID Connect (OIDC)

An Express API for user authentication and expense management. It uses MongoDB for persistence, JWTs to protect API routes, and Google OAuth 2.0 / OpenID Connect (OIDC) for Google sign-in. Docker Compose can run the API and MongoDB together.

## Requirements

- Node.js 22 or later and npm
- MongoDB, or Docker Compose with Docker installed
- A Google Cloud project and OAuth client for Google sign-in

## Configure Google OAuth

1. In the [Google Cloud Console](https://console.cloud.google.com/), select or create a project and configure the OAuth consent screen. If the app is in testing mode, add the Google accounts that will test it.
2. Create an OAuth client ID with application type **Web application**.
3. Add the following **Authorized redirect URI** for local development:

   ```text
   http://localhost:3000/auth/google/callback
   ```

   For a deployed service, register the exact HTTPS callback URL for that environment, such as `https://api.example.com/auth/google/callback`, and set `GOOGLE_CALLBACK_URL` to the same value. Google requires an exact match.

4. Save the OAuth client ID and client secret. Keep the client secret private; do not commit it to GitHub.

The application requests the `openid`, `profile`, and `email` scopes. It uses Google's OIDC discovery and the Authorization Code flow with state, nonce, and PKCE.

## Environment variables

Create a `.env` file in the project root. `.env` is ignored by Git; do not commit credentials or real secret values.

```dotenv
MONGODB_URI=mongodb://localhost:27017/expenseDBExpress
JWT_SECRET=<a-long-random-secret-for-signing-app-jwts>
SESSION_SECRET=<a-different-long-random-secret-for-session-cookies>
GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
GOOGLE_CLIENT_SECRET=<your-google-oauth-client-secret>
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
```

`JWT_SECRET` signs the application's one-hour JWTs. `SESSION_SECRET` signs the short-lived server-side session cookie used to preserve OAuth state and PKCE data during the redirect. These must be different strong, private values.

When using Docker Compose, the MongoDB URI is set to the Compose service address (`mongodb://mongo:27017/expenseDBExpress`). Compose requires `JWT_SECRET`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL` to be set in the environment or `.env` file.

## Run locally

Ensure MongoDB is running and `MONGODB_URI` points to it, then run:

```sh
npm install
npm start
```

The API listens on port `3000` by default. Override this with `PORT` if needed.

## Run with Docker Compose

After setting the required variables above, start the API and MongoDB:

```sh
docker compose up --build
```

The API is available at `http://localhost:3000`. To stop the containers, press Ctrl+C; run `docker compose down` to stop and remove the containers. The named MongoDB volume persists until explicitly removed.

## Google sign-in flow

1. Open `GET /auth/google` in a browser. The API creates state, nonce, and PKCE values in a session, then redirects to Google.
2. Google returns the browser to `GET /auth/google/callback` with an authorization response.
3. The API checks the OAuth response, exchanges the authorization code, and validates the OIDC identity. An email must be present and Google-verified.
4. The API finds the local account by its Google subject ID (`googleId`), or creates a Google-only account. If the email already belongs to an account without that Google identity, sign-in returns `409`; accounts are not automatically linked.
5. On success, the callback responds with JSON containing an application JWT, user information, and `expiresIn: 3600`. This is the service's JWT—not Google's ID or access token.

Example:

```sh
curl -i http://localhost:3000/auth/google
```

OAuth requires a browser to follow the redirect and retain the session cookie through the callback. A command-line HTTP client can inspect the initial redirect, but it does not by itself complete an interactive sign-in.

## Authentication and API routes

- `POST /auth/register` — create an account with name, email, and password.
- `POST /auth/login` — authenticate with email and password; returns an application JWT.
- `GET /auth/google` — begin Google sign-in.
- `GET /auth/google/callback` — handle Google's callback and return an application JWT.
- `/expenses` routes require `Authorization: Bearer <application-jwt>`. Creating, updating, and deleting expenses have `admin`/`manager` role checks; the admin listing requires `admin`. The current user schema permits `user` and `admin` roles.

Use the JWT returned from either login method as a Bearer token when calling protected expense routes.

## Deployment notes

Register the production HTTPS callback URI with Google and set the matching `GOOGLE_CALLBACK_URL`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` in the deployment's secret manager. Never commit `.env` or paste secrets into GitHub issues, pull requests, or source files.

The current session configuration uses an in-memory session store and a cookie configuration intended for local HTTP development. Before deploying, use a persistent production session store and HTTPS-secure cookie settings; configure proxy handling as appropriate for the hosting platform.
