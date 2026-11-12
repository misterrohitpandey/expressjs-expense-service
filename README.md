# Google OAuth – Learning and Integration Notes

This section covers Google sign-in concepts and the separate Google OAuth work associated with the Expense API.

Google sign-in commonly uses **OpenID Connect (OIDC)** on top of OAuth 2.0. OAuth 2.0 is an authorization framework; OIDC adds an identity layer for authenticating users.

## Typical server-side flow

1. Redirect the user to Google.
2. User authenticates and consents.
3. Google redirects to the registered callback with an authorization code.
4. The application validates the response state.
5. The server exchanges the code for tokens.
6. The application validates the ID token and maps the external identity to a local account.
7. The application establishes its own session or issues its own credential, depending on its design.

## Key concepts

- Google Cloud project and OAuth client.
- Authorized redirect URI.
- Authorization Code flow.
- Client ID and client secret.
- Authorization code exchange.
- ID token versus access token.
- OIDC identity claims.
- State and CSRF protection.
- PKCE.
- Local application session and authorization.

## Important distinction

- ID token: communicates authenticated identity to the OIDC client and must be validated.
- Access token: authorizes access to a resource/API within granted scopes.
- Application JWT: optional credential issued by your own backend; it is not Google's ID token.

## Project-specific verification

Google OAuth was implemented on a separate branch, but the exact package, routes, callback URL, scopes, environment-variable names and token/session strategy were not available for verification here. Check the branch source before documenting those details as facts. Never commit real client secrets or tokens.
