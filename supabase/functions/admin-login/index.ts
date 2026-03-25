import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function createJWT(payload: Record<string, unknown>, secret: string): Promise<string> {
  const header = { alg: "HS256", typ: "JWT" };
  const encode = (obj: unknown) =>
    btoa(JSON.stringify(obj))
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
  const headerB64 = encode(header);
  const payloadB64 = encode(payload);
  const data = `${headerB64}.${payloadB64}`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return `${data}.${sigB64}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Método não permitido" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return new Response(
        JSON.stringify({ error: "Email e senha são obrigatórios" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use pgcrypto crypt() to verify — works perfectly with pgcrypto-hashed passwords
    const { data: rows, error: sqlError } = await supabase.rpc("verify_admin_login", {
      p_email: email.toLowerCase().trim(),
      p_password: password,
    });

    if (sqlError) {
      console.error("RPC error:", sqlError);
      // Fallback: direct query with crypt
      const { data: admins, error: qErr } = await supabase
        .from("admin_users")
        .select("id, email, password_hash")
        .eq("email", email.toLowerCase().trim())
        .maybeSingle();

      if (qErr || !admins) {
        return new Response(
          JSON.stringify({ error: "Credenciais inválidas" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Verify using raw SQL via rpc fallback
      const { data: verified } = await supabase.rpc("check_password", {
        plain: password,
        hashed: admins.password_hash,
      });

      if (!verified) {
        return new Response(
          JSON.stringify({ error: "Credenciais inválidas" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const jwtSecret = Deno.env.get("ADMIN_JWT_SECRET") ?? "cs-admin-secret-2026-cacaushow";
      const token = await createJWT(
        { sub: admins.id, email: admins.email, role: "admin", exp: Math.floor(Date.now() / 1000) + 86400 },
        jwtSecret
      );
      return new Response(
        JSON.stringify({ success: true, token }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!rows || rows.length === 0 || !rows[0].admin_id) {
      return new Response(
        JSON.stringify({ error: "Credenciais inválidas" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const admin = rows[0];
    const jwtSecret = Deno.env.get("ADMIN_JWT_SECRET") ?? "cs-admin-secret-2026-cacaushow";
    const token = await createJWT(
      { sub: admin.admin_id, email: admin.admin_email, role: "admin", exp: Math.floor(Date.now() / 1000) + 86400 },
      jwtSecret
    );

    return new Response(
      JSON.stringify({ success: true, token }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("admin-login error:", err);
    return new Response(
      JSON.stringify({ error: "Erro interno no servidor" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
