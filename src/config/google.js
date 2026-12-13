import { OAuth2Client } from "google-auth-library";

// Login Google opsional: tanpa env-nya server tetap jalan, endpoint Google membalas 503.
const configured = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CALLBACK_URL
);

if (!configured) {
    console.warn("GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET/GOOGLE_CALLBACK_URL belum diisi: login Google dimatikan.");
}

const googleOAuthClient = configured
    ? new OAuth2Client(
          process.env.GOOGLE_CLIENT_ID,
          process.env.GOOGLE_CLIENT_SECRET,
          process.env.GOOGLE_CALLBACK_URL
      )
    : null;

export default googleOAuthClient;
