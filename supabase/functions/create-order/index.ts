import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const env = (k: string) => Deno.env.get(k)!;
const cors = { "Access-Control-Allow-Origin": env("APP_BASE_URL"), "Access-Control-Allow-Headers": "authorization, apikey, content-type" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
const hash = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const b = await req.json();
    const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
    const { data: o, error } = await db.rpc("create_order", { p_hash: await hash(String(b.session)), p_name: b.name, p_contact: b.contact, p_type: b.type, p_address: b.address, p_notes: b.notes, p_items: b.items });
    if (error) return reply({ error: error.code === "P0001" ? error.message : "The order was not saved. Try again." }, 400);
    const sid = env("TWILIO_ACCOUNT_SID");
    const sent = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: { Authorization: "Basic " + btoa(`${sid}:${env("TWILIO_AUTH_TOKEN")}`) },
      body: new URLSearchParams({ From: env("TWILIO_WHATSAPP_NUMBER"), To: o.wa_phone,
        Body: `Thank you for ordering from Tasty Restaurant! ❤️\n\nOrder Number: ${o.order_number}\nTotal: TZS ${Number(o.total).toLocaleString("en-US")}\nPayment: DEMO CONFIRMED\nStatus: Confirmed` }),
    }).then((r) => r.ok).catch(() => false);
    if (!sent) console.error("WhatsApp send failed", o.order_number);
    return reply({ order_number: o.order_number, total: o.total, whatsapp_sent: sent });
  } catch { return reply({ error: "Invalid request" }, 400); }
});
