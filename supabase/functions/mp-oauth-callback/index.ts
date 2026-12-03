import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const mpClientId = Deno.env.get("MP_CLIENT_ID")!;
  const mpClientSecret = Deno.env.get("MP_CLIENT_SECRET")!;
  const mpRedirectUri = Deno.env.get("MP_REDIRECT_URI")!;
  const defaultReturnUrl = Deno.env.get("APP_RETURN_URL") || "";

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

  try {
    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const stateRaw = url.searchParams.get("state");
    const oauthError = url.searchParams.get("error");

    if (oauthError) {
      return new Response(
        JSON.stringify({ error: `Mercado Pago rechazó la autorización: ${oauthError}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!code || !stateRaw) {
      return new Response(
        JSON.stringify({ error: "Faltan parámetros 'code' o 'state' en el callback." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let professionalId = "";
    let returnUrl = defaultReturnUrl;

    try {
      const parsedState = JSON.parse(decodeURIComponent(stateRaw));
      professionalId = parsedState.professional_id || "";
      if (parsedState.return_url) returnUrl = parsedState.return_url;
    } catch {
      professionalId = stateRaw;
    }

    if (!professionalId) {
      return new Response(
        JSON.stringify({ error: "No se pudo identificar al profesional en 'state'." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const tokenRes = await fetch("https://api.mercadopago.com/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: mpClientId,
        client_secret: mpClientSecret,
        code,
        redirect_uri: mpRedirectUri,
      }),
    });

    const tokenData = await tokenRes.json();

    if (!tokenRes.ok || !tokenData.access_token) {
      console.error("Error OAuth Mercado Pago:", tokenData);
      return new Response(
        JSON.stringify({
          error: "No se pudo intercambiar el código de autorización con Mercado Pago.",
          details: tokenData,
        }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const expiresAt = tokenData.expires_in
      ? new Date(Date.now() + Number(tokenData.expires_in) * 1000).toISOString()
      : null;

    const mpUserId = String(tokenData.user_id ?? "");

    const { error: upsertMpError } = await supabaseAdmin
      .from("professional_mp_accounts")
      .upsert(
        {
          professional_id: professionalId,
          mp_user_id: mpUserId,
          access_token: tokenData.access_token,
          refresh_token: tokenData.refresh_token || null,
          expires_at: expiresAt,
          public_key: tokenData.public_key || null,
          live_mode: Boolean(tokenData.live_mode ?? true),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "professional_id" }
      );

    if (upsertMpError) {
      console.error("Error guardando professional_mp_accounts:", upsertMpError);
      return new Response(
        JSON.stringify({ error: "Error al guardar las credenciales de Mercado Pago." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { error: updateProfileError } = await supabaseAdmin
      .from("profiles")
      .update({
        mp_connected: true,
        mp_connected_at: new Date().toISOString(),
        mp_user_id: mpUserId || null,
      })
      .eq("id", professionalId);

    if (updateProfileError) {
      console.error("Error actualizando profiles:", updateProfileError);
    }

    if (returnUrl) {
      const redirectTarget = new URL(returnUrl);
      redirectTarget.searchParams.set("mp_status", "connected");
      redirectTarget.searchParams.set("professional_id", professionalId);
      return Response.redirect(redirectTarget.toString(), 302);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        message: "Cuenta de Mercado Pago vinculada correctamente.",
        professional_id: professionalId,
        mp_user_id: mpUserId,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Error inesperado en mp-oauth-callback:", err);
    return new Response(
      JSON.stringify({ error: "Error interno del servidor en OAuth." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});