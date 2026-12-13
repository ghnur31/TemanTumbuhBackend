// Secret wajib untuk menandatangani token. Server menolak start bila secret kosong,
// terlalu pendek, atau masih nilai contoh, supaya tidak pernah diam-diam memakai
// secret yang bisa ditebak (Gap N5).
const MIN_LENGTH = 32;

// Nilai bawaan lama di kode dan placeholder di .env.example.
const KNOWN_WEAK = new Set(["default_secret", "oauth_state_secret", "Rahasia@2026", "rahasiaWeLah"]);

function requireSecret(name) {
    const value = process.env[name];
    let problem = null;
    if (!value) problem = "belum diisi";
    else if (KNOWN_WEAK.has(value)) problem = "masih memakai nilai contoh";
    else if (value.length < MIN_LENGTH) problem = `kurang dari ${MIN_LENGTH} karakter`;

    if (problem) {
        console.error(
            `${name} ${problem}. Isi dengan string acak, mis. hasil: ` +
                `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
        );
        process.exit(1);
    }
    return value;
}

export const JWT_SECRET = requireSecret("JWT_SECRET");
export const OAUTH_STATE_SECRET = requireSecret("OAUTH_STATE_SECRET");
