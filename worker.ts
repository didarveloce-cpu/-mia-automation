/**
 * DSKF AI Comment Assistant — Cloudflare Worker (TypeScript)
 *
 * সংস্থা: দশত্তর সমাজকল্যাণ ফাউন্ডেশন
 *        Dasattar Samaj Kallyan Foundation (DSKF)
 *        দশত্তর, পাঁচগাঁও, টংগিবাড়ী, মুন্সিগঞ্জ, বাংলাদেশ
 *
 * কাজ: DSKF Facebook Page-এর নতুন কমেন্ট শনাক্ত করে Gemini দিয়ে
 *      প্রাসঙ্গিক বাংলা/ইংরেজি উত্তর তৈরি করা, আর — শুধু Live Mode-এ —
 *      নিরাপদ কমেন্টের উত্তর Meta Graph API দিয়ে প্রকাশ করা।
 *
 * চ্যানেল (একই Worker, একই Test Mode সুরক্ষা):
 *   1. কমেন্ট — আসল, চালু আছে (Page feed webhook)।
 *   2. Messenger — আসল কোড আছে: Page ইনবক্সের মেসেজে Gemini খসড়া
 *      তৈরি করে; Test Mode-এ শুধু রিভিউ কিউতে যায়, Live Mode-এ
 *      Graph API (/me/messages) দিয়ে পাঠানো হয়। লাগবে
 *      `pages_messaging` অনুমতি + Webhook-এ messages সাবস্ক্রিপশন।
 *      Meta-র নিয়ম: ব্যবহারকারীর মেসেজের ২৪ ঘণ্টার মধ্যেই উত্তর
 *      দিতে হয়; ২৪ ঘণ্টা পেরিয়ে গেলে সাধারণ মেসেজ পাঠানো যায় না।
 *   3. WhatsApp — ভবিষ্যতের জন্য তৈরি (stub): Webhook পথ
 *      /webhook/whatsapp আছে, কিন্তু WHATSAPP_ENABLED বন্ধ থাকে
 *      যতক্ষণ না অ্যাডমিন KV-তে settings:whatsapp_enabled = "1"
 *      করেন। চালু হলেও এই সংস্করণে শুধু খসড়া + রিভিউ কিউ —
 *      পাঠানো হয় শুধু অ্যাডমিন অনুমোদন দিলে (POST /api/whatsapp/approve),
 *      আর ২৪ ঘণ্টা পেরিয়ে গেলে টেমপ্লেট ছাড়া পাঠানো যায় না।
 *   4. ইমেইল — ভবিষ্যতের জন্য তৈরি (stub): পাঠানোর জন্য Resend
 *      (ফ্রি টিয়ার, দিনে ১০০টি) বেছে রাখা হয়েছে। AI শুধু খসড়া
 *      করে রিভিউতে রাখে; পাঠানো হয় শুধু অ্যাডমিন অনুমোদন দিলে
 *      (POST /api/email/approve), Test Mode-এ কখনো পাঠানো হয় না।
 *
 * ⚠️ সবচেয়ে গুরুত্বপূর্ণ নিরাপত্তা সিদ্ধান্ত — ডিফল্ট Test Mode ON:
 *   - ডিফল্টভাবে LIVE_MODE = false। এই অবস্থায় Worker উত্তর তৈরি করে
 *     শুধু লগ / রিভিউ কিউতে (KV) রাখবে, Facebook-এ কিছু প্রকাশ করবে না।
 *   - Live Mode শুধুমাত্র অ্যাডমিন স্পষ্টভাবে KV-তে
 *     `settings:live_mode` = "1" সেট করলে চালু হবে।
 *   - Live Mode-এও আর্থিক / সাহায্যের আবেদন / অভিযোগ / সংবেদনশীল /
 *     বিতর্কিত কমেন্ট কখনো অটো-প্রকাশ হবে না — সেগুলো সবসময়
 *     অ্যাডমিন রিভিউ কিউতে যাবে।
 *   - এই ফাইলে কোনো আসল টোকেন / API কী নেই। সব Secret Cloudflare
 *     Secrets-এ রাখতে হবে (দেখুন wrangler.toml ও .dev.vars.example)।
 *
 * স্ট্যাক: Meta Graph API + Webhooks, Google Gemini API (Free Tier),
 *         Cloudflare Workers (TypeScript), Cloudflare KV।
 *
 * GitHub প্যাকেজ সংস্করণ: এই ফাইলে ড্যাশবোর্ডের জন্য আরও দুটি
 *   নিরাপদ API আছে — GET /api/stats ও GET /api/review।
 *   দুটোতেই ADMIN_TOKEN লাগে (Authorization: Bearer ... বা ?token=)।
 *   ADMIN_TOKEN ছাড়া কেউ কমেন্টের তালিকা দেখতে পাবে না।
 *   ড্যাশবোর্ড (index.html) GitHub Pages-এ থাকবে, আর এই Worker
 *   Cloudflare-এ Backend হিসেবে চলবে — মেসেজ/কমেন্ট জমা থাকবে KV-তে।
 *
 * আসল মাল্টি-পেজ সাপোর্ট: ড্যাশবোর্ড থেকে POST /api/pages/add দিয়ে
 *   আসল Facebook Page যুক্ত করা যায়। Worker Meta Graph API দিয়ে
 *   Page ID + Page Access Token যাচাই করে, তারপরই KV-তে জমা রাখে।
 *   (POST /api/pages-ও একই কাজ করে — পুরনো পথ হিসেবে রাখা আছে।)
 *   টোকেন কখনো তালিকা API-তে ফেরত দেওয়া হয় না। শুধু যুক্ত করা
 *   আর অ্যাক্টিভ Page-এর কমেন্টই প্রসেস করা হয়।
 *
 * ফ্রি টিয়ার: Gemini-র ফ্রি মডেল ব্যবহার করা হয়, প্রম্পট ছোট রাখা হয়,
 *   কোনো পেইড বিলিং চালু করা হয় না। সীমা পেরোলে নিরাপদে থামা হয়।
 */

// ---------------------------------------------------------------------------
// Types & Env
// ---------------------------------------------------------------------------

export interface Env {
  // Cloudflare Secrets — কখনো কোডে আসল মান লিখবেন না
  // PAGE_ACCESS_TOKEN এখন ঐচ্ছিক fallback: মাল্টি-পেজে প্রতিটি
  // Page-এর নিজের টোকেন KV-তে জমা থাকে। কোনো Page KV-তে যুক্ত
  // না থাকলে এই পুরনো টোকেন দিয়েই (PAGE_ID মিললে) কাজ চলবে।
  PAGE_ACCESS_TOKEN?: string; // Facebook Page Access Token (fallback)
  GEMINI_API_KEY: string; // Google AI Studio Gemini API Key
  META_APP_SECRET: string; // Meta App Secret (webhook signature যাচাই)
  WEBHOOK_VERIFY_TOKEN: string; // নিজে বানানো গোপন token, Meta-তে বসাতে হবে
  ADMIN_TOKEN?: string; // ড্যাশবোর্ড API-র জন্য গোপন টোকেন — Cloudflare Secret-এ রাখুন, কোডে নয়

  // WhatsApp (ভবিষ্যতের জন্য — এখনো চালু নয়; Secret-এ আসল মান রাখুন, কোডে নয়)
  WHATSAPP_TOKEN?: string; // Meta WhatsApp Cloud API-র স্থায়ী Token
  WHATSAPP_PHONE_NUMBER_ID?: string; // WhatsApp Manager থেকে Phone Number ID
  WHATSAPP_BUSINESS_ACCOUNT_ID?: string; // WhatsApp Business Account ID (WABA ID)
  WHATSAPP_VERIFY_TOKEN?: string; // নিজে বানানো গোপন শব্দ, Meta WhatsApp Webhook-এ একইটা বসাতে হবে
  WHATSAPP_TEMPLATE_NAME?: string; // ২৪ ঘণ্টা পেরিয়ে গেলে যে টেমপ্লেট ব্যবহার হবে, যেমন hello_world

  // ইমেইল (ভবিষ্যতের জন্য — এখনো চালু নয়)
  // পাঠানোর মাধ্যম হিসেবে Resend বেছে রাখা হয়েছে (ফ্রি টিয়ার)।
  RESEND_API_KEY?: string; // Resend API Key — Cloudflare Secret-এ রাখুন, কোডে নয়
  EMAIL_FROM?: string; // Resend-এ যাচাই করা পাঠানোর ঠিকানা, যেমন আপনার নিজের ইমেইল

  // Cloudflare KV binding (wrangler.toml দেখুন)
  DSKF_KV: KVNamespace;

  // Vars (wrangler.toml-এ বদলানো যায়, Secret নয়)
  PAGE_ID?: string; // DSKF Facebook Page ID — সেট করলে যাচাই করা হবে
  GEMINI_MODEL?: string; // ডিফল্ট: gemini-2.0-flash (Free Tier)
  DEFAULT_LANGUAGE?: string; // ডিফল্ট: bn
  MAX_REPLIES_PER_HOUR?: string; // ডিফল্ট: 20
  WHATSAPP_ENABLED?: string; // "1" হলে WhatsApp চালু — ডিফল্ট: বন্ধ
  EMAIL_ENABLED?: string; // "1" হলে ইমেইল চালু — ডিফল্ট: বন্ধ
  EMAIL_PROVIDER?: string; // ডিফল্ট: resend
}

interface Settings {
  enabled: boolean; // false হলে সব বন্ধ
  liveMode: boolean; // false = Test Mode (ডিফল্ট), true = Live Mode
  emergencyStop: boolean; // true হলে সব বন্ধ
  maxRepliesPerHour: number;
  geminiModel: string;
  defaultLanguage: string;
  whatsappEnabled: boolean; // false = WhatsApp বন্ধ (ভবিষ্যতের জন্য)
  emailEnabled: boolean; // false = ইমেইল বন্ধ (ভবিষ্যতের জন্য)
}

interface GeminiVerdict {
  reply: string; // ছোট উত্তর; খালি হলে উত্তর দেওয়া হবে না
  category:
    | "dua"
    | "praise"
    | "inshaallah"
    | "greeting"
    | "question"
    | "help_request"
    | "complaint"
    | "emoji_only"
    | "spam"
    | "other";
  sensitive: boolean; // true হলে কখনো অটো-প্রকাশ নয় — রিভিউ কিউতে যাবে
  language: "bn" | "en";
}

interface StoredPage {
  id: string;
  name: string;
  pictureUrl?: string;
  accessToken: string; // KV-তেই থাকবে — কখনো API উত্তরে ফেরত দেওয়া হবে না
  active: boolean;
  addedAt: string;
  updatedAt: string;
}

interface PublicPage {
  id: string;
  name: string;
  pictureUrl?: string;
  active: boolean;
  addedAt: string;
}

const DEFAULT_SETTINGS: Settings = {
  enabled: true,
  liveMode: false, // ← ডিফল্ট Test Mode ON: সরাসরি প্রকাশ নয়
  emergencyStop: false,
  maxRepliesPerHour: 20,
  geminiModel: "gemini-2.0-flash",
  defaultLanguage: "bn",
  whatsappEnabled: false, // ← WhatsApp ডিফল্ট বন্ধ
  emailEnabled: false, // ← ইমেইল ডিফল্ট বন্ধ
};

// আর্থিক / সাহায্য / অভিযোগ / সংবেদনশীল — এই শব্দগুলো থাকলে
// Gemini-র আগেই রিভিউ কিউতে পাঠানো হবে (বাংলা + ইংরেজি + Banglish)।
const SENSITIVE_KEYWORDS: RegExp[] = [
  /টাকা|টাকার|অর্থ|দান|অনুদান|সাহায্য|সহায়তা|সহযোগিতা|ভিক্ষা|ঋণ|ধার|পেমেন্ট|বিকাশ|নগদ|রকেট|অ্যাকাউন্ট|ব্যাংক/i,
  /money|donat|fund|help me|financial|payment|bkash|nagad|account|bank/i,
  /অভিযোগ|প্রতারণা|চুরি|দুর্নীতি|অন্যায়|বিচার|মামলা|পুলিশ|অভিযুক্ত/i,
  /complaint|fraud|cheat|scam|corrupt|police|abuse|harass/i,
  /মারা|মৃত্যু|অসুস্থ|হাসপাতাল|অপারেশন|চিকিৎসা|রোগ/i,
  /die|death|hospital|surgery|treatment|sick|disease/i,
  /নির্বাচিত|সিলেক্ট|তালিকা|নাম এসেছে|পাবো কি|পাব কি/i,
  /selected|select|list.*name|will i get/i,
];

// শুধু ইমোজি / বিরামচিহ্ন কিনা যাচাই
const EMOJI_ONLY = /^[\p{Emoji}\p{Extended_Pictographic}\s.,!?।]+$/u;

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);

    // CORS preflight — GitHub Pages ড্যাশবোর্ড থেকে ব্রাউজার কল করতে পারবে
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Authorization, Content-Type",
        },
      });
    }

    // Meta Webhook verification (GET) — App সেটআপের সময় Meta এটা ডাকে
    if (request.method === "GET" && url.pathname === "/webhook") {
      return handleVerification(url, env);
    }

    // Meta Webhook event (POST)
    if (request.method === "POST" && url.pathname === "/webhook") {
      return handleWebhook(request, env, ctx);
    }

    // Health check — কোনো Secret দেখায় না
    if (request.method === "GET" && url.pathname === "/health") {
      const settings = await loadSettings(env);
      return json({
        ok: true,
        service: "DSKF AI Comment Assistant",
        mode: settings.liveMode ? "live" : "test",
        enabled: settings.enabled,
        emergencyStop: settings.emergencyStop,
        channels: channelStatus(env, settings),
      });
    }

    // WhatsApp Cloud API Webhook — GET যাচাই + POST ইভেন্ট (আলাদা পথ)
    if (url.pathname === "/webhook/whatsapp") {
      if (request.method === "GET") return handleWhatsAppVerification(url, env);
      if (request.method === "POST") return handleWhatsAppWebhook(request, env, ctx);
    }

    // Dashboard API — শুধু ADMIN_TOKEN দিয়ে (GitHub Pages ড্যাশবোর্ড এখান থেকে ডেটা নেবে)
    // CORS: GitHub Pages থেকে ব্রাউজার কল করতে পারে, কিন্তু টোকেন ছাড়া কিছুই ফেরত যাবে না।
    if (request.method === "GET" && url.pathname === "/api/stats") {
      if (!checkAdmin(request, env)) return json({ ok: false, error: "unauthorized" }, 401);
      return json(await buildStats(env));
    }
    if (request.method === "GET" && url.pathname === "/api/review") {
      if (!checkAdmin(request, env)) return json({ ok: false, error: "unauthorized" }, 401);
      return json({ ok: true, items: await loadReviewItems(env) });
    }
    // চ্যানেলের অবস্থা — কোনটা চালু, কোনটা ভবিষ্যতের জন্য
    if (request.method === "GET" && url.pathname === "/api/channels") {
      if (!checkAdmin(request, env)) return json({ ok: false, error: "unauthorized" }, 401);
      return json({ ok: true, channels: channelStatus(env, await loadSettings(env)) });
    }
    // Messenger মেসেজের রিভিউ তালিকা (শুধু messenger চ্যানেল)
    if (request.method === "GET" && url.pathname === "/api/messages") {
      if (!checkAdmin(request, env)) return json({ ok: false, error: "unauthorized" }, 401);
      return json({ ok: true, items: await loadReviewItems(env, "messenger") });
    }
    // WhatsApp অবস্থা + অনুমোদন (শুধু Live Mode + চালু থাকলে + ২৪ ঘণ্টার মধ্যে)
    if (request.method === "GET" && url.pathname === "/api/whatsapp/status") {
      if (!checkAdmin(request, env)) return json({ ok: false, error: "unauthorized" }, 401);
      const settings = await loadSettings(env);
      return json({
        ok: true,
        enabled: settings.whatsappEnabled,
        configured: Boolean(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID),
        status: settings.whatsappEnabled ? "ready" : "future",
        note_bn: settings.whatsappEnabled
          ? "WhatsApp চালু আছে — খসড়া রিভিউতে যাবে, পাঠানো হবে শুধু অনুমোদন দিলে।"
          : "WhatsApp ভবিষ্যতের জন্য তৈরি — এখনো চালু নয়, কোনো মেসেজ পাঠানো হয় না।",
      });
    }
    if (request.method === "POST" && url.pathname === "/api/whatsapp/approve") {
      if (!checkAdmin(request, env)) return json({ ok: false, error: "unauthorized" }, 401);
      return await handleWhatsAppApprove(request, env);
    }
    // ইমেইল অবস্থা + খসড়া + অনুমোদন (Test Mode-এ কখনো পাঠানো হয় না)
    if (request.method === "GET" && url.pathname === "/api/email/status") {
      if (!checkAdmin(request, env)) return json({ ok: false, error: "unauthorized" }, 401);
      const settings = await loadSettings(env);
      return json({
        ok: true,
        enabled: settings.emailEnabled,
        provider: env.EMAIL_PROVIDER || "resend",
        configured: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
        status: settings.emailEnabled ? "ready" : "future",
        note_bn: settings.emailEnabled
          ? "ইমেইল চালু আছে — খসড়া রিভিউতে যাবে, পাঠানো হবে শুধু অনুমোদন দিলে।"
          : "ইমেইল ভবিষ্যতের জন্য তৈরি — এখনো চালু নয়, কোনো ইমেইল পাঠানো হয় না।",
      });
    }
    if (request.method === "POST" && url.pathname === "/api/email/draft") {
      if (!checkAdmin(request, env)) return json({ ok: false, error: "unauthorized" }, 401);
      return await handleEmailDraft(request, env);
    }
    if (request.method === "POST" && url.pathname === "/api/email/approve") {
      if (!checkAdmin(request, env)) return json({ ok: false, error: "unauthorized" }, 401);
      return await handleEmailApprove(request, env);
    }

    // আসল Page যুক্ত করা / তালিকা / চালু-বন্ধ / মুছে ফেলা
    // — সবগুলোতেই ADMIN_TOKEN লাগে। Page Access Token শুধু
    // Worker-এর কাছে যায়, GitHub-এ কখনো লেখা হয় না।
    // Page যোগ করার পথ দুটো: POST /api/pages/add (ড্যাশবোর্ড এটাই
    // ব্যবহার করে) আর POST /api/pages (পুরনো পথ, একই কাজ করে)।
    if (url.pathname === "/api/pages" || url.pathname === "/api/pages/add") {
      if (!checkAdmin(request, env)) return json({ ok: false, error: "unauthorized", error_bn: "অনুমতি নেই — Admin Token ঠিক আছে কিনা দেখুন।" }, 401);
      if (request.method === "GET") {
        const pages = await loadStoredPages(env);
        return json({ ok: true, pages: pages.map(toPublicPage) });
      }
      if (request.method === "POST") {
        return await handleAddPage(request, env);
      }
    }
    const toggleMatch = url.pathname.match(/^\/api\/pages\/([^/]+)\/toggle$/);
    if (toggleMatch && request.method === "POST") {
      if (!checkAdmin(request, env)) return json({ ok: false, error: "unauthorized", error_bn: "অনুমতি নেই — Admin Token ঠিক আছে কিনা দেখুন।" }, 401);
      return await handleTogglePage(env, decodeURIComponent(toggleMatch[1]));
    }
    const deleteMatch = url.pathname.match(/^\/api\/pages\/([^/]+)$/);
    if (deleteMatch && request.method === "DELETE") {
      if (!checkAdmin(request, env)) return json({ ok: false, error: "unauthorized", error_bn: "অনুমতি নেই — Admin Token ঠিক আছে কিনা দেখুন।" }, 401);
      return await handleDeletePage(env, decodeURIComponent(deleteMatch[1]));
    }

    return new Response("DSKF AI Comment Assistant — POST /webhook", {
      status: 404,
    });
  },
};

// ---------------------------------------------------------------------------
// 1. Webhook verification (GET)
// ---------------------------------------------------------------------------

function handleVerification(url: URL, env: Env): Response {
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode === "subscribe" && token && token === env.WEBHOOK_VERIFY_TOKEN) {
    return new Response(challenge ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

// ---------------------------------------------------------------------------
// 2. Webhook event (POST)
// ---------------------------------------------------------------------------

async function handleWebhook(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  const rawBody = await request.text();

  // 2a. Meta Webhook signature যাচাই (X-Hub-Signature-256)
  const signature = request.headers.get("X-Hub-Signature-256") ?? "";
  if (env.META_APP_SECRET) {
    const valid = await verifySignature(rawBody, signature, env.META_APP_SECRET);
    if (!valid) {
      await logEvent(env, "security", { reason: "invalid_webhook_signature" });
      return new Response("Invalid signature", { status: 401 });
    }
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }

  // Meta পেজের নিজের টেস্ট পিং হতে পারে — event না থাকলে শুধু OK
  if (payload.object !== "page") {
    return new Response("EVENT_RECEIVED", { status: 200 });
  }

  const settings = await loadSettings(env);
  if (!settings.enabled || settings.emergencyStop) {
    await logEvent(env, "skipped", {
      reason: settings.emergencyStop ? "emergency_stop" : "disabled",
    });
    return new Response("EVENT_RECEIVED", { status: 200 });
  }

  // প্রতিটি entry/change আলাদাভাবে প্রসেস করা হয়; ধীর কাজগুলো
  // waitUntil-এ দেওয়া হয় যাতে Meta-কে দ্রুত 200 ফেরত দেওয়া যায়।
  ctx.waitUntil(processPayload(payload, env, settings));
  return new Response("EVENT_RECEIVED", { status: 200 });
}

async function processPayload(payload: any, env: Env, settings: Settings) {
  // মাল্টি-পেজ: KV-তে কোনো Page যুক্ত থাকলে শুধু যুক্ত করা আর
  // অ্যাক্টিভ Page-এর কমেন্টই প্রসেস হবে। কোনো Page যুক্ত না
  // থাকলে পুরনো এক-পেজ fallback (env PAGE_ID) কাজ করবে।
  const storedPages = await loadStoredPages(env);
  for (const entry of payload.entry ?? []) {
    const entryPageId = String(entry.id ?? "");
    if (storedPages.length > 0) {
      const stored = storedPages.find((p) => p.id === entryPageId);
      if (!stored) {
        await logEvent(env, "skipped", { reason: "page_not_added", pageId: entryPageId });
        continue;
      }
      if (!stored.active) {
        await logEvent(env, "skipped", { reason: "page_inactive", pageId: entryPageId });
        continue;
      }
    } else if (env.PAGE_ID && entry.id && String(entry.id) !== env.PAGE_ID) {
      await logEvent(env, "skipped", { reason: "page_id_mismatch", pageId: entry.id });
      continue;
    }
    for (const change of entry.changes ?? []) {
      if (change.field !== "feed") continue;
      const value = change.value ?? {};
      // শুধু নতুন কমেন্ট (comment_id + message থাকলে)
      if (value.item !== "comment" || value.verb !== "add") continue;
      await processComment(value, env, settings, entryPageId).catch((err) =>
        logEvent(env, "error", { step: "processComment", error: String(err) }),
      );
    }
    // Messenger ইনবক্সের মেসেজ (entry.messaging) — কমেন্টের মতোই
    // একই Gemini, একই সংবেদনশীল নিয়ম, একই Test Mode সুরক্ষা।
    for (const ev of entry.messaging ?? []) {
      if (ev.message) {
        await processMessengerMessage(ev, env, settings, entryPageId).catch((err) =>
          logEvent(env, "error", { step: "processMessengerMessage", error: String(err) }),
        );
      } else if (ev.postback) {
        await processMessengerPostback(ev, env, settings, entryPageId).catch((err) =>
          logEvent(env, "error", { step: "processMessengerPostback", error: String(err) }),
        );
      }
      // delivery / read / reaction-এর মতো অন্য ইভেন্টে উত্তর দেওয়ার কিছু নেই
    }
  }
}

// ---------------------------------------------------------------------------
// 3ক. Messenger — ইনবক্স মেসেজের উত্তর (আসল কোড)
// ---------------------------------------------------------------------------
// Meta-র নিয়ম (২৪ ঘণ্টার জানালা): ব্যবহারকারী মেসেজ পাঠানোর পর ২৪ ঘণ্টার
// মধ্যে RESPONSE টাইপের উত্তর পাঠানো যায়। ২৪ ঘণ্টা পেরিয়ে গেলে Graph API
// ভুল ফেরত দেয় — তখন উত্তর রিভিউ কিউতেই থাকবে, অ্যাডমিন হাতে উত্তর দেবেন।
// Page-এর নিজের পাঠানো মেসেজ (echo) আর Page-এর নিজের id থেকে আসা মেসেজ
// উপেক্ষা করা হয়, যাতে নিজের উত্তরে আবার উত্তর না যায়।

interface MessengerInput {
  mid: string;
  senderId: string;
  pageId: string;
  text: string;
  senderName?: string;
}

async function processMessengerMessage(
  ev: any,
  env: Env,
  settings: Settings,
  pageId: string,
) {
  const msg = ev.message ?? {};
  const mid: string = String(msg.mid ?? "");
  const senderId: string = String(ev.sender?.id ?? "");
  const text: string = String(msg.text ?? "").trim();

  if (!mid || !senderId) return;
  // echo = Page-এর নিজের পাঠানো মেসেজ; sender == Page মানে নিজের মেসেজ
  if (msg.is_echo) {
    await logEvent(env, "skipped", { messageId: mid, reason: "messenger_echo", pageId });
    return;
  }
  if (pageId && senderId === pageId) {
    await logEvent(env, "skipped", { messageId: mid, reason: "own_page_message", pageId });
    return;
  }
  // ছবি/অডিও/স্টিকার — লেখা না থাকলে AI উত্তর বানাতে পারে না, রিভিউতে রাখা হয়
  if (!text) {
    await queueForReview(env, {
      commentId: mid,
      postId: "",
      pageId: pageId || undefined,
      channel: "messenger",
      recipientId: senderId,
      message: "[লেখা ছাড়া মেসেজ — ছবি / অডিও / স্টিকার হতে পারে]",
      senderName: "",
      reason: "messenger_no_text",
    });
    return;
  }

  // ডুপ্লিকেট সুরক্ষা — একই mid দুবার এলে দ্বিতীয়বার উত্তর যাবে না
  const processedKey = `processed:msg:${mid}`;
  if (await env.DSKF_KV.get(processedKey)) {
    await logEvent(env, "skipped", { messageId: mid, reason: "duplicate" });
    return;
  }
  await env.DSKF_KV.put(processedKey, "1", { expirationTtl: 60 * 60 * 24 * 7 });

  if (!(await checkRateLimit(env, settings))) {
    await queueForReview(env, {
      commentId: mid, postId: "", pageId: pageId || undefined,
      channel: "messenger", recipientId: senderId,
      message: text, senderName: "", reason: "hourly_limit_reached",
    });
    return;
  }

  if (EMOJI_ONLY.test(text)) {
    await deliverMessenger(env, settings, {
      mid, senderId, pageId, text,
      verdict: { reply: "জাযাকাল্লাহু খাইরান।", category: "emoji_only", sensitive: false, language: "bn" },
    });
    return;
  }

  if (SENSITIVE_KEYWORDS.some((re) => re.test(text))) {
    await queueForReview(env, {
      commentId: mid, postId: "", pageId: pageId || undefined,
      channel: "messenger", recipientId: senderId,
      message: text, senderName: "", reason: "sensitive_keyword",
    });
    return;
  }

  let verdict: GeminiVerdict;
  try {
    verdict = await generateReply(env, settings, text);
  } catch (err) {
    await logEvent(env, "error", { messageId: mid, step: "gemini", error: String(err) });
    await queueForReview(env, {
      commentId: mid, postId: "", pageId: pageId || undefined,
      channel: "messenger", recipientId: senderId,
      message: text, senderName: "", reason: "gemini_failed",
    });
    return;
  }

  if (verdict.sensitive || !verdict.reply.trim()) {
    await queueForReview(env, {
      commentId: mid, postId: "", pageId: pageId || undefined,
      channel: "messenger", recipientId: senderId,
      message: text, senderName: "",
      reason: verdict.sensitive ? "gemini_flagged_sensitive" : "empty_reply",
      draftReply: verdict.reply || undefined,
      category: verdict.category,
    });
    return;
  }

  await deliverMessenger(env, settings, { mid, senderId, pageId, text, verdict });
}

async function processMessengerPostback(
  ev: any,
  env: Env,
  settings: Settings,
  pageId: string,
) {
  // বোতাম চাপা (Get Started / Quick Reply) — AI নিজে উত্তর দেবে না,
  // অ্যাডমিন রিভিউতে দেখে হাতে উত্তর দেবেন।
  const payload: string = String(ev.postback?.payload ?? "");
  const senderId: string = String(ev.sender?.id ?? "");
  if (!senderId) return;
  const mid = `postback:${Date.now()}:${senderId}`;
  await queueForReview(env, {
    commentId: mid, postId: "", pageId: pageId || undefined,
    channel: "messenger", recipientId: senderId,
    message: `[বোতাম চাপা হয়েছে] ${payload || "(খালি)"}`,
    senderName: "", reason: "messenger_postback",
  });
}

async function deliverMessenger(
  env: Env,
  settings: Settings,
  input: MessengerInput & { verdict: GeminiVerdict },
) {
  // Test Mode (ডিফল্ট): পাঠানো নয় — রিভিউ কিউতে ড্রাফটসহ রাখা হয়
  if (!settings.liveMode) {
    await queueForReview(env, {
      commentId: input.mid, postId: "", pageId: input.pageId || undefined,
      channel: "messenger", recipientId: input.senderId,
      message: input.text, senderName: input.senderName || "",
      reason: "test_mode",
      draftReply: input.verdict.reply,
      category: input.verdict.category,
    });
    return;
  }

  const pageToken = await resolvePageToken(env, input.pageId);
  if (!pageToken) {
    await logEvent(env, "error", { messageId: input.mid, step: "messenger_send", error: "no_page_token", pageId: input.pageId });
    await queueForReview(env, {
      commentId: input.mid, postId: "", pageId: input.pageId || undefined,
      channel: "messenger", recipientId: input.senderId,
      message: input.text, senderName: input.senderName || "",
      reason: "publish_failed",
      draftReply: input.verdict.reply,
      category: input.verdict.category,
    });
    return;
  }
  const result = await sendMessengerMessage(pageToken, input.senderId, input.verdict.reply);
  if (result === "sent") {
    await incrementRateCounter(env);
    await logEvent(env, "published", {
      messageId: input.mid, channel: "messenger", category: input.verdict.category,
    });
  } else {
    // outside_window = ২৪ ঘণ্টা পেরিয়ে গেছে — টেমপ্লেট ছাড়া পাঠানো যায় না
    await queueForReview(env, {
      commentId: input.mid, postId: "", pageId: input.pageId || undefined,
      channel: "messenger", recipientId: input.senderId,
      message: input.text, senderName: input.senderName || "",
      reason: result === "outside_window" ? "messenger_window_expired" : "publish_failed",
      draftReply: input.verdict.reply,
      category: input.verdict.category,
    });
  }
}

// Meta Graph API: POST /me/messages — RESPONSE টাইপ (২৪ ঘণ্টার জানালার মধ্যে)
async function sendMessengerMessage(
  pageAccessToken: string,
  recipientId: string,
  text: string,
): Promise<"sent" | "outside_window" | "failed"> {
  const url =
    `https://graph.facebook.com/v21.0/me/messages` +
    `?access_token=${encodeURIComponent(pageAccessToken)}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: { id: recipientId },
          messaging_type: "RESPONSE",
          message: { text },
        }),
      });
      if (res.ok) return "sent";
      let data: any = {};
      try { data = await res.json(); } catch { /* খালি উত্তর */ }
      // Meta error 10 / subcode 2018278 = ২৪ ঘণ্টার জানালা পেরিয়ে গেছে
      const code = data?.error?.code;
      const sub = data?.error?.error_subcode;
      if (code === 10 || sub === 2018278) return "outside_window";
      if (res.status === 400 || res.status === 403) return "failed";
    } catch {
      // নেটওয়ার্ক ভুল — একবার আবার চেষ্টা
    }
    await sleep(1000);
  }
  return "failed";
}

// ---------------------------------------------------------------------------
// 3. একটিমাত্র কমেন্ট প্রসেস করা
// ---------------------------------------------------------------------------

async function processComment(value: any, env: Env, settings: Settings, pageId = "") {
  const commentId: string = value.comment_id;
  const postId: string = value.post_id ?? "";
  const message: string = (value.message ?? "").trim();
  const senderId: string = String(value.from?.id ?? "");
  const senderName: string = value.from?.name ?? "";

  if (!commentId || !message) return;

  // 3a. Page-এর নিজের কমেন্ট উপেক্ষা (লুপ প্রতিরোধ) — এই কমেন্ট
  //     যে Page-এর, সেই Page ID-র সাথে মিলিয়ে যাচাই করা হয়।
  if (pageId && senderId === pageId) {
    await logEvent(env, "skipped", { commentId, reason: "own_page_comment", pageId });
    return;
  }
  if (!pageId && env.PAGE_ID && senderId === env.PAGE_ID) {
    await logEvent(env, "skipped", { commentId, reason: "own_page_comment" });
    return;
  }

  // 3b. ডুপ্লিকেট সুরক্ষা — KV-তে processed comment ID আছে কিনা
  const processedKey = `processed:${commentId}`;
  if (await env.DSKF_KV.get(processedKey)) {
    await logEvent(env, "skipped", { commentId, reason: "duplicate" });
    return;
  }
  // প্রথমেই চিহ্নিত করে রাখা হয়, যাতে ডুপ্লিকেট webhook-এ
  // একই কমেন্টে দুবার উত্তর না যায় (৭ দিনের মেয়াদ)।
  await env.DSKF_KV.put(processedKey, "1", { expirationTtl: 60 * 60 * 24 * 7 });

  // 3c. প্রতি ঘণ্টার সীমা (rate limit)
  if (!(await checkRateLimit(env, settings))) {
    await queueForReview(env, {
      commentId, postId, pageId: pageId || undefined, message, senderName,
      reason: "hourly_limit_reached",
    });
    return;
  }

  // 3d. ইমোজি-শুধু কমেন্ট — ছোট, নিরাপদ উত্তর (বা কোনো উত্তর নয়)
  if (EMOJI_ONLY.test(message)) {
    const reply = "জাযাকাল্লাহু খাইরান।";
    await deliver(env, settings, {
      commentId, postId, pageId: pageId || undefined, message, senderName,
      verdict: { reply, category: "emoji_only", sensitive: false, language: "bn" },
    });
    return;
  }

  // 3e. সংবেদনশীল কীওয়ার্ড থাকলে Gemini-তে না পাঠিয়ে সরাসরি রিভিউ কিউ
  //     (আর্থিক তথ্য / সাহায্যের নিশ্চয়তা যাতে AI-ও না দেয়)
  if (SENSITIVE_KEYWORDS.some((re) => re.test(message))) {
    await queueForReview(env, {
      commentId, postId, pageId: pageId || undefined, message, senderName,
      reason: "sensitive_keyword",
    });
    return;
  }

  // 3f. Gemini দিয়ে উত্তর তৈরি
  let verdict: GeminiVerdict;
  try {
    verdict = await generateReply(env, settings, message);
  } catch (err) {
    await logEvent(env, "error", {
      commentId, step: "gemini", error: String(err),
    });
    await queueForReview(env, {
      commentId, postId, pageId: pageId || undefined, message, senderName,
      reason: "gemini_failed",
    });
    return;
  }

  // 3g. Gemini যদি sensitive বলে, বা উত্তর খালি হয় → রিভিউ কিউ
  if (verdict.sensitive || !verdict.reply.trim()) {
    await queueForReview(env, {
      commentId, postId, pageId: pageId || undefined, message, senderName,
      reason: verdict.sensitive ? "gemini_flagged_sensitive" : "empty_reply",
      draftReply: verdict.reply || undefined,
      category: verdict.category,
    });
    return;
  }

  // 3h. নিরাপদ উত্তর → Test Mode-এ কিউতে, Live Mode-এ প্রকাশ
  await deliver(env, settings, {
    commentId, postId, pageId: pageId || undefined, message, senderName, verdict,
  });
}

// ---------------------------------------------------------------------------
// 4. Gemini — উত্তর তৈরি (Free Tier, ছোট প্রম্পট)
// ---------------------------------------------------------------------------

const DSKF_PROMPT = `তুমি দশত্তর সমাজকল্যাণ ফাউন্ডেশন (Dasattar Samaj Kallyan Foundation, DSKF)-এর
Facebook Page-এর সহকারী। দশত্তর, পাঁচগাঁও, টংগিবাড়ী, মুন্সিগঞ্জের একটি সমাজকল্যাণ সংস্থা।
সুর: সম্মানজনক, উষ্ণ, পেশাদার, মানবিক। প্রাসঙ্গিক হলে সংক্ষিপ্ত ইসলামিক অভিব্যক্তি ব্যবহার করো।

কঠোর নিয়ম — এগুলো কখনো ভেঙো না:
- মিথ্যা প্রতিশ্রুতি দিও না; আর্থিক সাহায্যের নিশ্চয়তা দিও না; কাউকে সাহায্যের জন্য নির্বাচিত বলো না।
- দান/পেমেন্ট নিশ্চিত করো না; ফাউন্ডেশনের নীতি বা আর্থিক তথ্য বানিও না।
- ব্যক্তিগত তথ্য প্রকাশ করো না; তর্ক করো না; অতিরিক্ত ইমোজি দিও না।
- কমেন্টে টাকা, সাহায্যের আবেদন, অভিযোগ, বিতর্ক বা সংবেদনশীল বিষয় থাকলে
  sensitive=true দাও এবং reply খালি রাখো।

উত্তর: ছোট রাখো (১–২ বাক্য, সর্বোচ্চ ৩০ শব্দ)। কমেন্ট বাংলায় হলে বাংলায়,
ইংরেজিতে হলে ইংরেজিতে উত্তর দাও।

শুধু এই JSON-ই ফেরত দাও, আর কিছু নয়:
{"reply": "...", "category": "dua|praise|inshaallah|greeting|question|help_request|complaint|emoji_only|spam|other", "sensitive": false, "language": "bn|en"}`;

async function generateReply(
  env: Env,
  settings: Settings,
  comment: string,
): Promise<GeminiVerdict> {
  const model = settings.geminiModel || env.GEMINI_MODEL || DEFAULT_SETTINGS.geminiModel;
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent` +
    `?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: DSKF_PROMPT },
            { text: `কমেন্ট: ${comment}` },
          ],
        },
      ],
      generationConfig: { temperature: 0.4, maxOutputTokens: 200 },
    }),
  });

  if (!res.ok) {
    // Free-tier সীমা (429) পেরোলে নিরাপদে থামা — কোনো পেইড রিট্রাই নয়
    throw new Error(`Gemini HTTP ${res.status}`);
  }

  const data: any = await res.json();
  const text: string =
    data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? "").join("") ?? "";

  // JSON খুঁজে বের করা (Gemini মাঝে মাঝে ```json ব্লকে দেয়)
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Gemini returned no JSON");
  const parsed = JSON.parse(match[0]) as GeminiVerdict;

  return {
    reply: String(parsed.reply ?? "").trim(),
    category: parsed.category ?? "other",
    sensitive: Boolean(parsed.sensitive),
    language: parsed.language === "en" ? "en" : "bn",
  };
}

// ---------------------------------------------------------------------------
// 5. উত্তর দেওয়া: Test Mode = কিউতে রাখা, Live Mode = প্রকাশ করা
// ---------------------------------------------------------------------------

interface DeliverInput {
  commentId: string;
  postId: string;
  pageId?: string;
  message: string;
  senderName: string;
  verdict: GeminiVerdict;
}

async function deliver(env: Env, settings: Settings, input: DeliverInput) {
  // Test Mode (ডিফল্ট): প্রকাশ নয় — রিভিউ কিউতে ড্রাফটসহ রাখা হয়
  if (!settings.liveMode) {
    await queueForReview(env, {
      commentId: input.commentId,
      postId: input.postId,
      pageId: input.pageId,
      message: input.message,
      senderName: input.senderName,
      reason: "test_mode",
      draftReply: input.verdict.reply,
      category: input.verdict.category,
    });
    return;
  }

  // Live Mode: শুধু নিরাপদ উত্তর প্রকাশ করা হয় (sensitive আগেই বাদ গেছে)
  // টোকেন: এই কমেন্টের Page-এর নিজের টোকেন, না থাকলে পুরনো fallback টোকেন।
  const pageToken = await resolvePageToken(env, input.pageId);
  if (!pageToken) {
    await logEvent(env, "error", { commentId: input.commentId, step: "publish", error: "no_page_token", pageId: input.pageId ?? "" });
    await queueForReview(env, {
      commentId: input.commentId,
      postId: input.postId,
      pageId: input.pageId,
      message: input.message,
      senderName: input.senderName,
      reason: "publish_failed",
      draftReply: input.verdict.reply,
      category: input.verdict.category,
    });
    return;
  }
  const ok = await publishReplyWithRetry(env, input.commentId, input.verdict.reply, pageToken);
  if (ok) {
    await incrementRateCounter(env);
    await logEvent(env, "published", {
      commentId: input.commentId,
      category: input.verdict.category,
    });
  } else {
    await queueForReview(env, {
      commentId: input.commentId,
      postId: input.postId,
      pageId: input.pageId,
      message: input.message,
      senderName: input.senderName,
      reason: "publish_failed",
      draftReply: input.verdict.reply,
      category: input.verdict.category,
    });
  }
}

// Meta Graph API: POST /{comment-id}/comments
async function publishReplyWithRetry(
  env: Env,
  commentId: string,
  reply: string,
  pageAccessToken: string,
): Promise<boolean> {
  const url =
    `https://graph.facebook.com/v21.0/${encodeURIComponent(commentId)}/comments` +
    `?access_token=${encodeURIComponent(pageAccessToken)}`;

  // ৩ বার চেষ্টা, backoff সহ (১ সেকেন্ড, ২ সেকেন্ড, ৪ সেকেন্ড)
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: reply }),
      });
      if (res.ok) return true;
      // 400/403-এর মতো স্থায়ী ভুলে আর চেষ্টা নয়
      if (res.status === 400 || res.status === 403) return false;
    } catch {
      // নেটওয়ার্ক ভুল — নিচে backoff-এ আবার চেষ্টা
    }
    await sleep(1000 * 2 ** attempt);
  }
  return false;
}

// ---------------------------------------------------------------------------
// 6. রিভিউ কিউ, লগ, রেট লিমিট, সেটিংস
// ---------------------------------------------------------------------------

interface ReviewItem {
  // commentId: কমেন্টের জন্য comment-id; Messenger-এর জন্য message-id (mid);
  // WhatsApp-এর জন্য wamid; ইমেইলের জন্য message-id / ড্রাফটের id।
  commentId: string;
  postId: string;
  pageId?: string;
  channel?: "comment" | "messenger" | "whatsapp" | "email";
  recipientId?: string; // Messenger/WhatsApp: যাকে উত্তর যাবে (sender id / ফোন নম্বর)
  message: string;
  senderName: string;
  reason: string;
  draftReply?: string;
  category?: string;
  createdAt: string;
}

async function queueForReview(env: Env, item: Omit<ReviewItem, "createdAt">) {
  const full: ReviewItem = { ...item, createdAt: new Date().toISOString() };
  // একেকটা রিভিউ আইটেম আলাদা কী-তে (৩০ দিনের মেয়াদ)
  await env.DSKF_KV.put(
    `review:${item.commentId}`,
    JSON.stringify(full),
    { expirationTtl: 60 * 60 * 24 * 30 },
  );
  // কিউয়ের তালিকায় যোগ করা (অ্যাডমিন যাতে সব দেখতে পারে)
  const listKey = "review:list";
  const existing = await env.DSKF_KV.get(listKey);
  const list: string[] = existing ? JSON.parse(existing) : [];
  if (!list.includes(item.commentId)) {
    list.unshift(item.commentId);
    await env.DSKF_KV.put(listKey, JSON.stringify(list.slice(0, 200)));
  }
  await logEvent(env, "queued_for_review", {
    commentId: item.commentId,
    reason: item.reason,
  });
}

async function logEvent(env: Env, type: string, data: Record<string, unknown>) {
  const entry = JSON.stringify({
    type,
    at: new Date().toISOString(),
    ...data,
  });
  // লগের তালিকা (সর্বোচ্চ ৫০০টি, ৩০ দিনের মেয়াদ)
  const listKey = "logs:list";
  const existing = await env.DSKF_KV.get(listKey);
  const list: string[] = existing ? JSON.parse(existing) : [];
  list.unshift(entry);
  await env.DSKF_KV.put(listKey, JSON.stringify(list.slice(0, 500)), {
    expirationTtl: 60 * 60 * 24 * 30,
  });
  console.log(`[DSKF] ${type}`, entry);
}

async function checkRateLimit(env: Env, settings: Settings): Promise<boolean> {
  const hour = new Date().toISOString().slice(0, 13).replace(/[-T:]/g, "");
  const key = `rate:${hour}`;
  const current = Number((await env.DSKF_KV.get(key)) ?? "0");
  return current < settings.maxRepliesPerHour;
}

async function incrementRateCounter(env: Env) {
  const hour = new Date().toISOString().slice(0, 13).replace(/[-T:]/g, "");
  const key = `rate:${hour}`;
  const current = Number((await env.DSKF_KV.get(key)) ?? "0");
  // পরের ঘণ্টায় কাউন্টার নিজে থেকেই নতুন হবে; মেয়াদ ২ ঘণ্টা
  await env.DSKF_KV.put(key, String(current + 1), {
    expirationTtl: 60 * 60 * 2,
  });
}

async function loadSettings(env: Env): Promise<Settings> {
  const get = async (key: string) => env.DSKF_KV.get(`settings:${key}`);
  const enabled = await get("enabled");
  const liveMode = await get("live_mode");
  const emergencyStop = await get("emergency_stop");
  const maxPerHour = await get("max_replies_per_hour");
  const model = await get("gemini_model");
  const lang = await get("default_language");
  const wa = await get("whatsapp_enabled");
  const em = await get("email_enabled");

  return {
    enabled: enabled === null ? DEFAULT_SETTINGS.enabled : enabled === "1",
    // ডিফল্ট Test Mode: live_mode KV-তে "1" না থাকলে false
    liveMode: liveMode === "1",
    emergencyStop: emergencyStop === "1",
    maxRepliesPerHour: maxPerHour
      ? Number(maxPerHour)
      : Number(env.MAX_REPLIES_PER_HOUR ?? DEFAULT_SETTINGS.maxRepliesPerHour),
    geminiModel: model || env.GEMINI_MODEL || DEFAULT_SETTINGS.geminiModel,
    defaultLanguage: lang || env.DEFAULT_LANGUAGE || DEFAULT_SETTINGS.defaultLanguage,
    // WhatsApp/ইমেইল: KV-তে "1" না থাকলে বন্ধ — ভবিষ্যতের জন্য তৈরি
    whatsappEnabled: wa === "1" || env.WHATSAPP_ENABLED === "1",
    emailEnabled: em === "1" || env.EMAIL_ENABLED === "1",
  };
}

// ---------------------------------------------------------------------------
// 7. নিরাপত্তা: Webhook signature যাচাই (HMAC-SHA256)
// ---------------------------------------------------------------------------

async function verifySignature(
  rawBody: string,
  signature: string,
  appSecret: string,
): Promise<boolean> {
  // signature ফরম্যাট: "sha256=<hex>"
  if (!signature.startsWith("sha256=")) return false;
  const expectedHex = signature.slice("sha256=".length);

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(appSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(rawBody),
  );
  const actualHex = [...new Uint8Array(mac)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  // সময়-ভিত্তিক আক্রমণ এড়াতে ধ্রুব-সময়ের তুলনা
  if (actualHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHex.length; i++) {
    diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}

// ---------------------------------------------------------------------------
// আসল Page যুক্ত করা — KV-তে জমা, Graph API দিয়ে যাচাই
// ---------------------------------------------------------------------------

const PAGES_LIST_KEY = "pages:list";

function toPublicPage(p: StoredPage): PublicPage {
  return { id: p.id, name: p.name, pictureUrl: p.pictureUrl, active: p.active, addedAt: p.addedAt };
}

async function loadStoredPages(env: Env): Promise<StoredPage[]> {
  const raw = await env.DSKF_KV.get(PAGES_LIST_KEY);
  const ids: string[] = raw ? JSON.parse(raw) : [];
  const pages: StoredPage[] = [];
  for (const id of ids) {
    const item = await env.DSKF_KV.get(`page:${id}`);
    if (!item) continue;
    try {
      pages.push(JSON.parse(item) as StoredPage);
    } catch {
      // ভাঙা এন্ট্রি এড়িয়ে যান
    }
  }
  return pages;
}

async function saveStoredPages(env: Env, pages: StoredPage[]): Promise<void> {
  await env.DSKF_KV.put(PAGES_LIST_KEY, JSON.stringify(pages.map((p) => p.id)));
  for (const p of pages) {
    await env.DSKF_KV.put(`page:${p.id}`, JSON.stringify(p));
  }
}

// এই Page-এর টোকেন: KV-তে যুক্ত থাকলে সেটাই, না থাকলে পুরনো
// env fallback (শুধু PAGE_ID মিললে)।
async function resolvePageToken(env: Env, pageId?: string): Promise<string | undefined> {
  if (pageId) {
    const pages = await loadStoredPages(env);
    const found = pages.find((p) => p.id === pageId);
    if (found) return found.accessToken;
  }
  if (pageId && env.PAGE_ID && pageId === env.PAGE_ID) return env.PAGE_ACCESS_TOKEN;
  if (!pageId) return env.PAGE_ACCESS_TOKEN;
  return undefined;
}

// Meta Graph API দিয়ে Page ID + Page Access Token যাচাই:
// টোকেন দিয়ে Page-টি পড়া গেলে এবং ফেরত আসা id মিললে তবেই আসল।
async function validatePageWithGraph(
  pageId: string,
  pageAccessToken: string,
): Promise<{ ok: true; name: string; pictureUrl?: string } | { ok: false; error: string; error_bn: string }> {
  let res: Response;
  try {
    res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}` +
        `?fields=id,name,picture{url},access_token&access_token=${encodeURIComponent(pageAccessToken)}`,
    );
  } catch {
    return { ok: false, error: "graph_unreachable", error_bn: "Facebook-এর সাথে যোগাযোগ করা যাচ্ছে না — ইন্টারনেট / Meta সার্ভার দেখুন, আবার চেষ্টা করুন।" };
  }
  let data: any = {};
  try {
    data = await res.json();
  } catch {
    return { ok: false, error: "graph_bad_response", error_bn: "Facebook থেকে সঠিক উত্তর আসেনি — আবার চেষ্টা করুন।" };
  }
  if (!res.ok || data?.error) {
    const code = data?.error?.code;
    const message = String(data?.error?.message ?? "");
    if (res.status === 400 || res.status === 403 || code === 190) {
      return { ok: false, error: "invalid_token_or_page", error_bn: "Page ID বা Page Access Token মিলছে না। আপনি এই Page-এর অ্যাডমিন কিনা, আর টোকেনটা ঠিক আছে কিনা দেখুন।" };
    }
    if (res.status === 404) {
      return { ok: false, error: "page_not_found", error_bn: "এই Page ID-তে কোনো Page পাওয়া যায়নি — Page ID ঠিক আছে কিনা দেখুন।" };
    }
    return { ok: false, error: "graph_error", error_bn: `Facebook থেকে ভুল এসেছে (${res.status}) — ${message || "আবার চেষ্টা করুন।"}` };
  }
  if (String(data.id ?? "") !== pageId) {
    return { ok: false, error: "id_mismatch", error_bn: "টোকেনের Page আর দেওয়া Page ID মিলছে না — অন্য Page-এর টোকেন দিয়েছেন কিনা দেখুন।" };
  }
  if (data.access_token && String(data.access_token) !== pageAccessToken) {
    return { ok: false, error: "token_mismatch", error_bn: "টোকেনের Page আর দেওয়া Page ID মিলছে না — অন্য Page-এর টোকেন দিয়েছেন কিনা দেখুন।" };
  }
  if (!data.name) {
    return { ok: false, error: "no_name", error_bn: "Page-টি পড়া গেছে, কিন্তু নাম পাওয়া যায়নি — টোকেনের অনুমতি দেখুন।" };
  }
  return { ok: true, name: String(data.name), pictureUrl: data?.picture?.data?.url ? String(data.picture.data.url) : undefined };
}

async function handleAddPage(request: Request, env: Env): Promise<Response> {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "bad_json", error_bn: "Page ID আর Token ঠিকভাবে পাঠানো হয়নি — আবার চেষ্টা করুন।" }, 400);
  }
  const pageId = String(body?.pageId ?? "").trim();
  const pageAccessToken = String(body?.pageAccessToken ?? "").trim();
  // ঐচ্ছিক: ফর্ম থেকে দেওয়া নাম / ছবি — Meta যাচাইয়ে নাম-ছবি
  // না পাওয়া গেলে তবেই এগুলো ব্যবহার হবে; Meta-র নামই আসল।
  const fallbackName = String(body?.name ?? "").trim();
  const fallbackPictureUrl = String(body?.pictureUrl ?? "").trim();
  if (!pageId || !pageAccessToken) {
    return json({ ok: false, error: "missing_fields", error_bn: "Page ID আর Page Access Token — দুটোই দিতে হবে।" }, 400);
  }
  if (!/^\d+$/.test(pageId)) {
    return json({ ok: false, error: "bad_page_id", error_bn: "Page ID শুধু সংখ্যা হয় — Page-এর About থেকে সংখ্যাটা কপি করুন।" }, 400);
  }
  const checked = await validatePageWithGraph(pageId, pageAccessToken);
  if (!checked.ok) {
    await logEvent(env, "security", { reason: "page_add_failed", pageId, error: checked.error });
    return json({ ok: false, error: checked.error, error_bn: checked.error_bn }, 400);
  }
  const verifiedName = checked.name || fallbackName;
  const verifiedPicture = checked.pictureUrl || fallbackPictureUrl || undefined;
  const pages = await loadStoredPages(env);
  const now = new Date().toISOString();
  const existing = pages.find((p) => p.id === pageId);
  if (existing) {
    // আগে যুক্ত থাকলে টোকেন/নাম/ছবি আপডেট করুন, অ্যাক্টিভ অবস্থা আগেরটাই থাকবে।
    existing.name = verifiedName;
    existing.pictureUrl = verifiedPicture;
    existing.accessToken = pageAccessToken;
    existing.updatedAt = now;
    await saveStoredPages(env, pages);
    await logEvent(env, "page_updated", { pageId, name: verifiedName });
    return json({ ok: true, page: toPublicPage(existing), updated: true });
  }
  const stored: StoredPage = {
    id: pageId,
    name: verifiedName,
    pictureUrl: verifiedPicture,
    accessToken: pageAccessToken,
    active: true,
    addedAt: now,
    updatedAt: now,
  };
  pages.push(stored);
  await saveStoredPages(env, pages);
  await logEvent(env, "page_added", { pageId, name: checked.name });
  return json({ ok: true, page: toPublicPage(stored), updated: false });
}

async function handleTogglePage(env: Env, pageId: string): Promise<Response> {
  const pages = await loadStoredPages(env);
  const found = pages.find((p) => p.id === pageId);
  if (!found) {
    return json({ ok: false, error: "page_not_found", error_bn: "এই Page-টি যুক্ত করা নেই — আগে Add Page দিয়ে যুক্ত করুন।" }, 404);
  }
  found.active = !found.active;
  found.updatedAt = new Date().toISOString();
  await saveStoredPages(env, pages);
  await logEvent(env, "page_toggled", { pageId, active: found.active });
  return json({ ok: true, page: toPublicPage(found) });
}

async function handleDeletePage(env: Env, pageId: string): Promise<Response> {
  const pages = await loadStoredPages(env);
  const found = pages.find((p) => p.id === pageId);
  if (!found) {
    return json({ ok: false, error: "page_not_found", error_bn: "এই Page-টি যুক্ত করা নেই।" }, 404);
  }
  const remaining = pages.filter((p) => p.id !== pageId);
  await env.DSKF_KV.delete(`page:${pageId}`);
  await env.DSKF_KV.put(PAGES_LIST_KEY, JSON.stringify(remaining.map((p) => p.id)));
  await logEvent(env, "page_deleted", { pageId });
  return json({ ok: true, deleted: pageId });
}

// ---------------------------------------------------------------------------
// Dashboard API helpers — /api/stats ও /api/review
// ---------------------------------------------------------------------------

// ADMIN_TOKEN যাচাই: Authorization: Bearer <token> অথবা ?token=<token>।
// ADMIN_TOKEN সেট করা না থাকলে (লোকাল টেস্ট ছাড়া) সব অনুরোধ বাতিল হবে —
// ড্যাশবোর্ড কখনো টোকেন ছাড়া কমেন্ট দেখতে পাবে না।
function checkAdmin(request: Request, env: Env): boolean {
  if (!env.ADMIN_TOKEN) return false;
  const url = new URL(request.url);
  const header = request.headers.get("Authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  const query = url.searchParams.get("token") ?? "";
  const given = bearer || query;
  if (!given || given.length !== env.ADMIN_TOKEN.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i++) {
    diff |= given.charCodeAt(i) ^ env.ADMIN_TOKEN.charCodeAt(i);
  }
  return diff === 0;
}

const SENSITIVE_REASONS = new Set([
  "sensitive_keyword",
  "gemini_flagged_sensitive",
]);

async function loadReviewItems(env: Env, channel?: ReviewItem["channel"]): Promise<ReviewItem[]> {
  const listRaw = await env.DSKF_KV.get("review:list");
  const ids: string[] = listRaw ? JSON.parse(listRaw) : [];
  const items: ReviewItem[] = [];
  for (const id of ids.slice(0, 50)) {
    const raw = await env.DSKF_KV.get(`review:${id}`);
    if (!raw) continue;
    try {
      const item = JSON.parse(raw) as ReviewItem;
      // channel না দেওয়া থাকলে পুরনো আইটেম = কমেন্ট হিসেবে ধরা হয়
      if (channel && (item.channel || "comment") !== channel) continue;
      items.push(item);
    } catch {
      // ভাঙা আইটেম থাকলে এড়িয়ে যান
    }
  }
  return items;
}

// চ্যানেলের অবস্থা — ড্যাশবোর্ড আর /health-এ দেখানো হয়
function channelStatus(env: Env, settings: Settings): Record<string, string> {
  return {
    comment: "ready", // কমেন্ট: আসল কোড চালু আছে
    messenger: "ready", // Messenger: আসল কোড আছে — লাগবে pages_messaging + Webhook messages
    whatsapp: settings.whatsappEnabled ? "ready" : "future",
    email: settings.emailEnabled ? "ready" : "future",
  };
}

// লগ থেকে গণনা: মোট কমেন্ট (processed), প্রকাশিত উত্তর, রিভিউতে থাকা,
// সংবেদনশীল কারণে আটকে থাকা। KV-তে আলাদা কাউন্টার নেই, তাই logs:list
// (সর্বোচ্চ ৫০০টি) আর review:list থেকে হিসাব করা হয়।
async function buildStats(env: Env) {
  const settings = await loadSettings(env);
  const reviewItems = await loadReviewItems(env);
  const logsRaw = await env.DSKF_KV.get("logs:list");
  const logs: string[] = logsRaw ? JSON.parse(logsRaw) : [];
  let published = 0;
  let totalSeen = 0;
  for (const entry of logs) {
    try {
      const e = JSON.parse(entry) as { type?: string };
      if (e.type === "published") published++;
      if (e.type === "published" || e.type === "queued_for_review") totalSeen++;
    } catch {
      // ভাঙা লগ এড়িয়ে যান
    }
  }
  const sensitiveHeld = reviewItems.filter((it) =>
    SENSITIVE_REASONS.has(it.reason),
  ).length;
  const messengerItems = reviewItems.filter((it) => it.channel === "messenger");
  return {
    ok: true,
    mode: settings.liveMode ? "live" : "test",
    enabled: settings.enabled,
    totalComments: totalSeen,
    repliesSent: published,
    inReview: reviewItems.length,
    sensitiveHeld,
    messengerTotal: messengerItems.length,
    messengerInReview: messengerItems.length,
    channels: channelStatus(env, settings),
  };
}


// ---------------------------------------------------------------------------
// 8. WhatsApp — ভবিষ্যতের জন্য তৈরি (stub, ডিফল্ট বন্ধ)
// ---------------------------------------------------------------------------
// Meta WhatsApp Cloud API-র নিয়ম:
//   - গ্রাহক মেসেজ পাঠানোর ২৪ ঘণ্টার মধ্যে সাধারণ মেসেজ পাঠানো যায়।
//   - ২৪ ঘণ্টা পেরিয়ে গেলে শুধু Meta-র অনুমোদিত টেমপ্লেট মেসেজ চলে
//     (WHATSAPP_TEMPLATE_NAME — যেমন hello_world)।
// এই সংস্করণে WhatsApp কখনো নিজে থেকে পাঠায় না: আসা মেসেজের খসড়া
// শুধু রিভিউ কিউতে যায়, আর পাঠানো হয় শুধু অ্যাডমিন অনুমোদন দিলে
// (POST /api/whatsapp/approve) — তাও শুধু Live Mode + চালু থাকলে।

function handleWhatsAppVerification(url: URL, env: Env): Response {
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  if (mode === "subscribe" && token && env.WHATSAPP_VERIFY_TOKEN && token === env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(challenge ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

async function handleWhatsAppWebhook(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  let payload: any;
  try {
    payload = await request.json();
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  // Meta-কে দ্রুত 200 ফেরত দেওয়া হয়; ভারী কাজ waitUntil-এ যায়।
  ctx.waitUntil(processWhatsAppPayload(payload, env).catch((err) =>
    logEvent(env, "error", { step: "processWhatsAppPayload", error: String(err) }),
  ));
  return new Response("EVENT_RECEIVED", { status: 200 });
}

async function processWhatsAppPayload(payload: any, env: Env) {
  const settings = await loadSettings(env);
  if (!settings.whatsappEnabled) {
    await logEvent(env, "skipped", { reason: "whatsapp_not_enabled", channel: "whatsapp" });
    return;
  }
  if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    await logEvent(env, "skipped", { reason: "whatsapp_not_configured", channel: "whatsapp" });
    return;
  }
  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value ?? {};
      for (const msg of value.messages ?? []) {
        await processWhatsAppMessage(msg, env, settings);
      }
      // statuses (পাঠানো/পড়া হয়েছে) — উত্তর দেওয়ার কিছু নেই
    }
  }
}

async function processWhatsAppMessage(msg: any, env: Env, settings: Settings) {
  const wamid: string = String(msg.id ?? "");
  const from: string = String(msg.from ?? ""); // ফোন নম্বর
  const type: string = String(msg.type ?? "");
  const text: string = type === "text" ? String(msg.text?.body ?? "").trim() : "";
  if (!wamid || !from) return;

  // ২৪ ঘণ্টার জানালা হিসাবের জন্য শেষ মেসেজের সময় জমা রাখা হয়
  await env.DSKF_KV.put(`wa:last:${from}`, new Date().toISOString(), { expirationTtl: 60 * 60 * 25 });

  const processedKey = `processed:wa:${wamid}`;
  if (await env.DSKF_KV.get(processedKey)) return;
  await env.DSKF_KV.put(processedKey, "1", { expirationTtl: 60 * 60 * 24 * 7 });

  if (!text) {
    await queueForReview(env, {
      commentId: wamid, postId: "", channel: "whatsapp", recipientId: from,
      message: "[লেখা ছাড়া WhatsApp মেসেজ — ছবি / অডিও হতে পারে]",
      senderName: from, reason: "whatsapp_no_text",
    });
    return;
  }
  if (SENSITIVE_KEYWORDS.some((re) => re.test(text))) {
    await queueForReview(env, {
      commentId: wamid, postId: "", channel: "whatsapp", recipientId: from,
      message: text, senderName: from, reason: "sensitive_keyword",
    });
    return;
  }
  let verdict: GeminiVerdict;
  try {
    verdict = await generateReply(env, settings, text);
  } catch (err) {
    await logEvent(env, "error", { messageId: wamid, step: "gemini", error: String(err) });
    await queueForReview(env, {
      commentId: wamid, postId: "", channel: "whatsapp", recipientId: from,
      message: text, senderName: from, reason: "gemini_failed",
    });
    return;
  }
  // WhatsApp: এই সংস্করণে Live Mode-এও নিজে থেকে পাঠানো হয় না —
  // খসড়া সবসময় রিভিউ কিউতে যায়, অ্যাডমিন অনুমোদন দিলে তবেই যাবে।
  await queueForReview(env, {
    commentId: wamid, postId: "", channel: "whatsapp", recipientId: from,
    message: text, senderName: from,
    reason: verdict.sensitive ? "gemini_flagged_sensitive" : "awaiting_approval",
    draftReply: verdict.reply || undefined,
    category: verdict.category,
  });
}

// WhatsApp Cloud API: POST /<phone-number-id>/messages
async function sendWhatsAppMessage(
  env: Env,
  to: string,
  text: string,
): Promise<boolean> {
  const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(env.WHATSAPP_PHONE_NUMBER_ID!)}/messages`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.WHATSAPP_TOKEN}`,
      },
      body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: text } }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function handleWhatsAppApprove(request: Request, env: Env): Promise<Response> {
  const settings = await loadSettings(env);
  if (!settings.liveMode) {
    return json({ ok: false, error: "test_mode", error_bn: "Test Mode-এ WhatsApp মেসেজ পাঠানো হয় না — আগে Live Mode চালু করুন।" }, 400);
  }
  if (!settings.whatsappEnabled) {
    return json({ ok: false, error: "whatsapp_disabled", error_bn: "WhatsApp এখনো চালু করা হয়নি — KV-তে settings:whatsapp_enabled = 1 করতে হবে।" }, 400);
  }
  if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    return json({ ok: false, error: "whatsapp_not_configured", error_bn: "WhatsApp Token বা Phone Number ID বসানো হয়নি — README-র WhatsApp অংশ দেখুন।" }, 400);
  }
  let body: any = {};
  try { body = await request.json(); } catch { /* খালি */ }
  const id = String(body?.id ?? "").trim();
  const item = id ? await loadReviewItem(env, id) : null;
  if (!item || item.channel !== "whatsapp" || !item.draftReply || !item.recipientId) {
    return json({ ok: false, error: "not_found", error_bn: "এই WhatsApp খসড়াটি রিভিউতে পাওয়া যায়নি।" }, 404);
  }
  // ২৪ ঘণ্টার জানালা: শেষ মেসেজের ২৪ ঘণ্টা পেরিয়ে গেলে সাধারণ মেসেজ যাবে না
  const lastRaw = await env.DSKF_KV.get(`wa:last:${item.recipientId}`);
  if (!lastRaw || Date.now() - new Date(lastRaw).getTime() > 24 * 60 * 60 * 1000) {
    return json({ ok: false, error: "outside_window", error_bn: "২৪ ঘণ্টা পেরিয়ে গেছে — সাধারণ মেসেজ আর পাঠানো যাবে না, টেমপ্লেট মেসেজ লাগবে।" }, 400);
  }
  const ok = await sendWhatsAppMessage(env, item.recipientId, item.draftReply);
  if (!ok) {
    return json({ ok: false, error: "send_failed", error_bn: "WhatsApp-এ পাঠানো যায়নি — Token / নম্বর ঠিক আছে কিনা দেখুন।" }, 500);
  }
  await removeReviewItem(env, id);
  await logEvent(env, "published", { messageId: id, channel: "whatsapp" });
  return json({ ok: true, sent: true });
}

// ---------------------------------------------------------------------------
// 9. ইমেইল — ভবিষ্যতের জন্য তৈরি (stub, ডিফল্ট বন্ধ)
// ---------------------------------------------------------------------------
// পাঠানোর মাধ্যম: Resend (ফ্রি টিয়ার — দিনে ১০০টি ইমেইল)। Gmail API
// ইনবক্স পড়ার জন্য পরে যুক্ত করা যাবে — এই সংস্করণে ইনবক্স পড়া হয় না।
// AI শুধু খসড়া করে রিভিউতে রাখে; পাঠানো হয় শুধু অ্যাডমিন অনুমোদন দিলে,
// আর Test Mode-এ কখনো পাঠানো হয় না।

async function handleEmailDraft(request: Request, env: Env): Promise<Response> {
  const settings = await loadSettings(env);
  let body: any = {};
  try { body = await request.json(); } catch {
    return json({ ok: false, error: "bad_json", error_bn: "ইমেইলের তথ্য ঠিকভাবে পাঠানো হয়নি।" }, 400);
  }
  const from = String(body?.from ?? "").trim();
  const subject = String(body?.subject ?? "").trim();
  const text = String(body?.text ?? "").trim();
  if (!from || !text) {
    return json({ ok: false, error: "missing_fields", error_bn: "পাঠানোর ইমেইল ঠিকানা আর মেসেজের লেখা — দুটোই দিতে হবে।" }, 400);
  }
  const id = `email:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
  let draft = "";
  let reason = "awaiting_approval";
  try {
    const verdict = await generateReply(env, settings, text);
    draft = verdict.reply || "";
    if (verdict.sensitive) reason = "gemini_flagged_sensitive";
  } catch (err) {
    await logEvent(env, "error", { messageId: id, step: "gemini", error: String(err) });
    reason = "gemini_failed";
  }
  await queueForReview(env, {
    commentId: id, postId: "", channel: "email", recipientId: from,
    message: subject ? `[বিষয়: ${subject}] ${text}` : text,
    senderName: from, reason,
    draftReply: draft || undefined,
  });
  return json({ ok: true, id, draft, queued: true });
}

async function handleEmailApprove(request: Request, env: Env): Promise<Response> {
  const settings = await loadSettings(env);
  if (!settings.liveMode) {
    return json({ ok: false, error: "test_mode", error_bn: "Test Mode-এ ইমেইল পাঠানো হয় না — আগে Live Mode চালু করুন।" }, 400);
  }
  if (!settings.emailEnabled) {
    return json({ ok: false, error: "email_disabled", error_bn: "ইমেইল এখনো চালু করা হয়নি — KV-তে settings:email_enabled = 1 করতে হবে।" }, 400);
  }
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    return json({ ok: false, error: "email_not_configured", error_bn: "RESEND_API_KEY বা পাঠানোর ঠিকানা (EMAIL_FROM) বসানো হয়নি — README-র ইমেইল অংশ দেখুন।" }, 400);
  }
  let body: any = {};
  try { body = await request.json(); } catch { /* খালি */ }
  const id = String(body?.id ?? "").trim();
  const to = String(body?.to ?? "").trim();
  const subject = String(body?.subject ?? "").trim() || "Mia Automation — উত্তর";
  const item = id ? await loadReviewItem(env, id) : null;
  if (!item || item.channel !== "email" || !item.draftReply) {
    return json({ ok: false, error: "not_found", error_bn: "এই ইমেইল খসড়াটি রিভিউতে পাওয়া যায়নি।" }, 404);
  }
  const dest = to || item.recipientId || "";
  if (!dest) {
    return json({ ok: false, error: "missing_to", error_bn: "কাকে পাঠাবেন — ইমেইল ঠিকানাটা দিন।" }, 400);
  }
  const ok = await sendEmailViaResend(env, dest, subject, item.draftReply);
  if (!ok) {
    return json({ ok: false, error: "send_failed", error_bn: "ইমেইল পাঠানো যায়নি — Resend Key / পাঠানোর ঠিকানা ঠিক আছে কিনা দেখুন।" }, 500);
  }
  await removeReviewItem(env, id);
  await logEvent(env, "published", { messageId: id, channel: "email" });
  return json({ ok: true, sent: true });
}

// Resend API: POST https://api.resend.com/emails (ফ্রি টিয়ার)
async function sendEmailViaResend(
  env: Env,
  to: string,
  subject: string,
  text: string,
): Promise<boolean> {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, text }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function loadReviewItem(env: Env, id: string): Promise<ReviewItem | null> {
  const raw = await env.DSKF_KV.get(`review:${id}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ReviewItem;
  } catch {
    return null;
  }
}

async function removeReviewItem(env: Env, id: string): Promise<void> {
  await env.DSKF_KV.delete(`review:${id}`);
  const listRaw = await env.DSKF_KV.get("review:list");
  const list: string[] = listRaw ? JSON.parse(listRaw) : [];
  await env.DSKF_KV.put("review:list", JSON.stringify(list.filter((x) => x !== id)));
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
