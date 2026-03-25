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
    const { leadId, cartId, total, endereco, paymentMethod } = body;

    if (!total || total <= 0) {
      return new Response(
        JSON.stringify({ error: "total inválido" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Update cart to converted
    if (cartId) {
      await supabase
        .from("carts")
        .update({ status: "converted", updated_at: new Date().toISOString() })
        .eq("id", cartId);
    }

    // Create order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: leadId ?? null,
        cart_id: cartId ?? null,
        total: Number(total),
        status: "pending",
        endereco: endereco ?? null,
        payment_method: paymentMethod ?? "pix",
      })
      .select("id")
      .single();

    if (orderError) throw orderError;

    return new Response(
      JSON.stringify({ success: true, orderId: order.id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("save-order error:", err);
    return new Response(
      JSON.stringify({ error: "Erro interno ao salvar pedido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
