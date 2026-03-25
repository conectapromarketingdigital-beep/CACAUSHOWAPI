import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const body = await req.json();
    const { nome, email, telefone, cpf, cartItems } = body;

    if (!email && !telefone) {
      return new Response(
        JSON.stringify({ error: "email ou telefone é obrigatório" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Sanitize inputs
    const sanitize = (v: string | undefined) => v?.trim().slice(0, 500) ?? null;

    // Upsert lead by email
    let leadId: string | null = null;

    if (email) {
      const { data: existing } = await supabase
        .from("users_leads")
        .select("id")
        .eq("email", sanitize(email)!)
        .maybeSingle();

      if (existing) {
        leadId = existing.id;
        await supabase
          .from("users_leads")
          .update({
            nome: sanitize(nome) ?? undefined,
            telefone: sanitize(telefone) ?? undefined,
            cpf: sanitize(cpf) ?? undefined,
            updated_at: new Date().toISOString(),
          })
          .eq("id", leadId);
      }
    }

    if (!leadId) {
      const { data: newLead, error: insertError } = await supabase
        .from("users_leads")
        .insert({
          nome: sanitize(nome),
          email: sanitize(email),
          telefone: sanitize(telefone),
          cpf: sanitize(cpf),
        })
        .select("id")
        .single();

      if (insertError) throw insertError;
      leadId = newLead.id;
    }

    // Create cart
    const { data: cart, error: cartError } = await supabase
      .from("carts")
      .insert({ user_id: leadId, status: "active" })
      .select("id")
      .single();

    if (cartError) throw cartError;

    // Insert cart items
    if (cartItems && Array.isArray(cartItems) && cartItems.length > 0) {
      const items = cartItems.map((item: { id: number; name: string; price: number; quantity: number; image?: string }) => ({
        cart_id: cart.id,
        product_id: item.id,
        nome_produto: String(item.name).slice(0, 500),
        quantidade: Number(item.quantity) || 1,
        preco_unitario: Number(item.price) || 0,
        image_url: item.image ?? null,
      }));

      const { error: itemsError } = await supabase.from("cart_items").insert(items);
      if (itemsError) throw itemsError;
    }

    return new Response(
      JSON.stringify({ success: true, leadId, cartId: cart.id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("save-lead error:", err);
    return new Response(
      JSON.stringify({ error: "Erro interno ao salvar lead" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
