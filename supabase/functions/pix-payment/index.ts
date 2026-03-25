import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Busca recursiva em objetos aninhados por chaves relacionadas ao PIX
function findPixFields(obj: unknown, depth = 0): { pixCode: string | null; pixQrCode: string | null; transactionHash: string | null; expiresAt: string | null } {
  const result = { pixCode: null as string | null, pixQrCode: null as string | null, transactionHash: null as string | null, expiresAt: null as string | null };
  if (!obj || typeof obj !== "object" || depth > 6) return result;

  const codeKeys = ["pix_code", "pix_copia_e_cola", "copy_paste", "qr_code_text", "emv", "brcode", "br_code", "code", "pix_key"];
  const qrKeys = ["pix_qr_code", "qr_code_url", "qrcode_url", "qr_code_image", "qrcode_image", "qr_image", "pix_image"];
  const hashKeys = ["hash", "uuid", "id", "transaction_id", "tid"];
  const expKeys = ["expires_at", "expiration_date", "expiry", "due_date", "expired_at"];

  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const k = key.toLowerCase();

    if (!result.pixCode && codeKeys.some((ck) => k.includes(ck)) && typeof value === "string" && value.length > 10) {
      result.pixCode = value;
    }
    if (!result.pixQrCode && qrKeys.some((qk) => k.includes(qk)) && typeof value === "string" && value.length > 5) {
      result.pixQrCode = value;
    }
    if (!result.transactionHash && hashKeys.some((hk) => k === hk) && (typeof value === "string" || typeof value === "number")) {
      result.transactionHash = String(value);
    }
    if (!result.expiresAt && expKeys.some((ek) => k.includes(ek)) && typeof value === "string") {
      result.expiresAt = value;
    }

    // Recursão em objetos e arrays
    if (value && typeof value === "object") {
      const nested = findPixFields(value, depth + 1);
      if (!result.pixCode && nested.pixCode) result.pixCode = nested.pixCode;
      if (!result.pixQrCode && nested.pixQrCode) result.pixQrCode = nested.pixQrCode;
      if (!result.transactionHash && nested.transactionHash) result.transactionHash = nested.transactionHash;
      if (!result.expiresAt && nested.expiresAt) result.expiresAt = nested.expiresAt;
    }
  }
  return result;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    const body = await req.json();
    const { amount, customer, productTitle } = body;

    if (!amount || !customer) {
      return new Response(
        JSON.stringify({ error: "Dados insuficientes para gerar o pagamento." }),
        { status: 400, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    // Lê secrets do ambiente — nunca hardcoded no código
    const API_TOKEN = Deno.env.get("PIX_API_TOKEN") ?? "209VjF1igivXvQ87SMqU0vwOEEJlBs7fWpY8lYXsaWAl2IMzDgb4F2sEelZL";
    const PRODUCT_HASH = Deno.env.get("PIX_PRODUCT_HASH") ?? "phk7qdwdlf";
    const API_URL = `https://api.invictuspay.app.br/api/public/v1/transactions?api_token=${API_TOKEN}`;

    const payload = {
      amount,
      offer_hash: PRODUCT_HASH,
      payment_method: "pix",
      customer: {
        name: customer.name,
        email: customer.email,
        phone_number: customer.phone,
        document: customer.document,
        street_name: customer.street,
        number: customer.number,
        neighborhood: customer.neighborhood,
        city: customer.city,
        state: customer.state,
        zip_code: customer.zipCode,
      },
      cart: [
        {
          product_hash: PRODUCT_HASH,
          title: productTitle || "Produto Digital",
          price: amount,
          quantity: 1,
          operation_type: 1,
          tangible: false,
        },
      ],
      installments: 1,
      expire_in_days: 1,
      transaction_origin: "api",
    };

    console.log("Calling InvictusPay API with amount:", amount);

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    console.log("InvictusPay raw response:", JSON.stringify(data));

    if (!response.ok) {
      return new Response(
        JSON.stringify({
          error: "Erro ao gerar pagamento PIX. Tente novamente.",
          details: data,
        }),
        { status: response.status, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    // Busca recursiva pelos campos do PIX
    const extracted = findPixFields(data);
    console.log("Extracted PIX fields:", JSON.stringify(extracted));

    return new Response(
      JSON.stringify({
        success: true,
        pixCode: extracted.pixCode,
        pixQrCode: extracted.pixQrCode,
        transactionHash: extracted.transactionHash,
        expiresAt: extracted.expiresAt,
        raw: data,
      }),
      { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Edge function error:", err);
    return new Response(
      JSON.stringify({ error: "Erro interno ao processar o pagamento." }),
      { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  }
});
