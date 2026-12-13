// Konfigurasi realtime untuk browser. Yang dikirim HARUS key publik Supabase
// (anon / publishable), bukan DATABASE_KEY milik server: DATABASE_KEY umumnya
// service_role yang melewati RLS dan memberi akses penuh ke database (Gap G6).

// Role sebuah key Supabase: "anon" / "service_role" untuk key JWT lama,
// "publishable" / "secret" untuk format sb_publishable_… / sb_secret_….
function keyRole(key) {
    if (key.startsWith("sb_publishable_")) return "publishable";
    if (key.startsWith("sb_secret_")) return "secret";
    try {
        const payload = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString("utf8"));
        return payload.role ?? null;
    } catch {
        return null;
    }
}

const PUBLIC_ROLES = new Set(["anon", "publishable"]);

function resolvePublicKey() {
    const key = process.env.SUPABASE_ANON_KEY;
    if (!key) {
        console.warn("SUPABASE_ANON_KEY belum diisi: realtime dimatikan untuk client.");
        return null;
    }
    const role = keyRole(key);
    if (!PUBLIC_ROLES.has(role)) {
        console.error(`SUPABASE_ANON_KEY bukan key publik (role: ${role ?? "tidak dikenal"}). Realtime dimatikan.`);
        return null;
    }
    return key;
}

const PUBLIC_KEY = resolvePublicKey();
const PUBLIC_URL = process.env.SUPABASE_PUBLIC_URL || process.env.DATABASE_URL;

const RealtimeService = {
    getChannelConfig() {
        return {
            enabled: PUBLIC_KEY !== null,
            supabaseUrl: PUBLIC_KEY ? PUBLIC_URL : null,
            supabaseKey: PUBLIC_KEY,
            channels: {
                likes: {
                    table: "likes",
                    events: ["INSERT", "DELETE"],
                    broadcast: true,
                },
                comments: {
                    table: "comments",
                    events: ["INSERT", "DELETE"],
                    broadcast: true,
                },
            },
        };
    },
};

export { keyRole };
export default RealtimeService;
