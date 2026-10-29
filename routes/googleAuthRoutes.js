import express from "express";
import * as oidc from "openid-client";
import getGoogleConfig from "../config/googleOAuth.js";
import User from "../models/usermodel.js";
import generateToken from "../utils/generateToken.js";

const router = express.Router();

// Start Google OAuth login
router.get("/google", async (req, res, next) => {
  try {
    const config = await getGoogleConfig();

    // Generate the values needed to protect the OAuth flow
    const state = oidc.randomState();
    const nonce = oidc.randomNonce();
    const codeVerifier = oidc.randomPKCECodeVerifier();

    const codeChallenge = await oidc.calculatePKCECodeChallenge(codeVerifier);

    // Store temporary values in the user's session
    req.session.googleOAuth = {
      state,
      nonce,
      codeVerifier,
    };

    // Build Google's authorization URL
    const authorizationUrl = oidc.buildAuthorizationUrl(config, {
      redirect_uri: process.env.GOOGLE_CALLBACK_URL,
      scope: "openid profile email",
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
    });

    res.redirect(authorizationUrl.href);
  } catch (error) {
    next(error);
  }
});

// Handle Google's callback
router.get("/google/callback", async (req, res, next) => {
  try {
    const config = await getGoogleConfig();

    const oauthSession = req.session.googleOAuth;

    if (!oauthSession) {
      return res.status(400).json({
        message: "Google login session expired or missing. Please try again.",
      });
    }

    const currentUrl = new URL(
      req.originalUrl,
      `${req.protocol}://${req.get("host")}`,
    );

    // Exchange the authorization code and validate the OIDC response
    const tokens = await oidc.authorizationCodeGrant(config, currentUrl, {
      pkceCodeVerifier: oauthSession.codeVerifier,
      expectedState: oauthSession.state,
      expectedNonce: oauthSession.nonce,
    });

    // ---------- User lookup/creation and app JWT issuance come next. ---------- //
    // Read claims from the validated ID token
    const claims = tokens.claims();

    if (!claims.sub || !claims.email || claims.email_verified !== true) {
      return res
        .status(401)
        .json({ message: "Google account identity could not be verified." });
    }

    // Find an existing user by Google's unique subject ID
    const user = await User.findOne({ googleId: claims.sub });

    if (!User) {
      // Check whether this email belongs to an existing account
      user = await User.findOne({ email: claims.email.toLowerCase() });

      if (user) {
        return res.status(409).json({
          message:
            "An account with this email already exists. Sign in using your existing login method before linking Google.",
        });
      }

      // Create a new Google-only user
      user = await User.create({
        name: claims.name || claims.email,
        email: claims.email.toLowerCase(),
        googleId: claims.sub,
        role: "user",
      });
    }

    // Remove temporary OAuth values after successful validation
    delete req.session.googleOAuth;

    // Issue our application's JWT
    const appToken = generateToken(user);

    return res.status(200).json({
      message: "Google login successful",
      token: appToken,
      tokenType: "Bearer",
      expiresIn: 3600,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

    /* res.status(200).json({
      message:
        "Google authentication succeeded. User/JWT integration is the next step.",
      authenticated: true,
      hasIdToken: Boolean(tokens.id_token),
    }); */
  } catch (error) {
    next(error);
  }
});

export default router;
