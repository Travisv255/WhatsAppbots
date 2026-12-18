import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const env = (k: string) => Deno.env.get(k)!;
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
const xml = (m = "") => new Response(`<Response>${m && `<Message>${m.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</Message>`}</Response>`, { headers: { "Content-Type": "text/xml" } });
const MENU = "Welcome to Tasty Restaurant! 🍽️\n\n1. 🍔 Order Food\n2. 📦 Track My Order\n3. 💬 Talk to Support\n\nReply with 1, 2 or 3.";

async function valid(req: Request, p: URLSearchParams) {
  const data = `${env("SUPABASE_URL")}/functions/v1/whatsapp-webhook` + [...p.keys()].sort().map((k) => k + p.get(k)).join("");
  const key = await crypto.subtle.importKey("raw", enc.encode(env("TWILIO_AUTH_TOKEN")), { name: "HMAC", hash: "SHA-1" }, false, ["verify"]);
  try {
    const sig = Uint8Array.from(atob(req.headers.get("x-twilio-signature") ?? ""), (c) => c.charCodeAt(0));
    return await crypto.subtle.verify("HMAC", key, sig, enc.encode(data));
  } catch { return false; }
}

Deno.serve(async (req) => {
  const p = new URLSearchParams(await req.text());
  if (!(await valid(req, p))) return new Response("Forbidden", { status: 403 });
  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
  const phone = p.get("From")!, text = (p.get("Body") ?? "").trim(), low = text.toLowerCase();
  const { error: dup } = await db.from("processed_messages").insert({ sid: p.get("MessageSid") });
  if (dup) return xml();
  const setState = (state: string) => db.from("chat_state").upsert({ wa_phone: phone, state });
  const { data: st } = await db.from("chat_state").select("state").eq("wa_phone", phone).maybeSingle();

  if (["hi", "hello", "menu"].includes(low)) { await setState("menu"); return xml(MENU); }
  if (st?.state === "support") {
    await db.from("support_requests").insert({ wa_phone: phone, message: text.slice(0, 1000) });
    return xml("Your message has been saved for our support team. No agent has joined yet. Reply MENU to return.");
  }
  if (low === "1") {
    const token = hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
    const { error } = await db.from("sessions").insert({ token_hash: hex(await crypto.subtle.digest("SHA-256", enc.encode(token))), wa_phone: phone, expires_at: new Date(Date.now() + 30 * 60000).toISOString() });
    if (error) return xml("We could not create your link. Please reply 1 again.");
    return xml(`Great choice! 😍\n\nOrder here (valid for 30 minutes):\n${env("APP_BASE_URL")}/?session=${token}`);
  }
  if (low === "2") { await setState("track"); return xml("Please enter your order number.\n\nExample: TR-10025"); }
  if (low === "3") { await setState("support"); return xml("Thank you for contacting Tasty Restaurant.\n\nPlease describe how we can help you."); }
  if (st?.state === "track") {
    // The sender's WhatsApp number is the ownership check
    const { data: o } = await db.from("orders").select("*, order_items(product_name,quantity)").eq("order_number", text.toUpperCase()).eq("wa_phone", phone).maybeSingle();
    if (!o) return xml("No order with that number for this WhatsApp. Check it, or reply MENU.");
    return xml(`${o.order_number} (${o.created_at.slice(0, 10)})\n${o.order_items.map((i: any) => `${i.quantity} x ${i.product_name}`).join("\n")}\nTotal: TZS ${o.total}\nPayment: DEMO CONFIRMED\nStatus: ${o.order_status}`);
  }
  return xml(MENU);
});
