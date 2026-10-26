import * as oidc from "openid-client";

let googleConfig;

const getGoogleConfig = async () => {
  if (googleConfig) {
    return googleConfig;
  }

  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;

  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    throw new Error("Google OAuth environment variables are missing");
  }

  googleConfig = await oidc.discovery(
    new URL("https://accounts.google.com"),
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
  );

  return googleConfig;
};

export default getGoogleConfig;
