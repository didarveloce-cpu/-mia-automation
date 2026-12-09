# Mia Automation — সিক্রেটের তালিকা

> ⚠️ **এখানে কোনো আসল মান লেখা নেই — শুধু নাম, কোথা থেকে পাবেন, কোথায় বসাবেন।**
> আসল মান কখনো এই ফাইলে, কোনো কোডে, Git-এ, স্ক্রিনশটে বা চ্যাটে লিখবেন না।

## এক নজরে — কী কী সিক্রেট লাগবে

| নাম | কী জিনিস | কোথা থেকে পাবেন | কোথায় বসাবেন |
|---|---|---|---|
| `META_APP_ID` | Meta App-এর ID (গোপন নয়, তবে কোডে লেখার দরকার নেই) | Meta for Developers → আপনার App → Settings → Basic | কোথাও বসাতে হবে না — শুধু App চেনার জন্য লাগে; প্রয়োজনে নিজের নোটে রাখুন |
| `META_APP_SECRET` | Meta App-এর গোপন চাবি — Webhook signature যাচাই করে | Meta for Developers → আপনার App → Settings → Basic → **Show** | Cloudflare Secret: `npx wrangler secret put META_APP_SECRET` |
| `PAGE_ID` | Facebook Page-এর সংখ্যার ID | Page → About (বা Settings → Page setup → Page ID) | ড্যাশবোর্ডের **All Pages** ভিউতে Page যোগ করার ফর্মে; ঐচ্ছিকভাবে `wrangler.toml`-এর `[vars]`-এ (শুধু পুরনো এক-পেজ fallback-এর জন্য) |
| `META_PAGE_ACCESS_TOKEN` | Page-এর হয়ে কমেন্ট পড়া, Messenger-এ উত্তর দেওয়া আর Live Mode-এ কমেন্ট প্রকাশ করার টোকেন | Meta for Developers → Tools → Graph API Explorer → **Get Page Access Token** (long-lived টোকেন বানান — দেখুন [SETUP-CHECKLIST.md](SETUP-CHECKLIST.md) ধাপ ২) | ড্যাশবোর্ডের **All Pages** ভিউতে Page যোগ করার ফর্মে — সেখান থেকে সরাসরি Worker-এর কাছে যাবে, Worker Cloudflare KV-তে জমা রাখবে। ঐচ্ছিক fallback হিসেবে Cloudflare Secret-এও রাখা যায়: `npx wrangler secret put PAGE_ACCESS_TOKEN` |
| `META_VERIFY_TOKEN` | Webhook যাচাইয়ের গোপন শব্দ — এটা Meta-কে দেওয়া হয়, Meta ফেরত পাঠিয়ে প্রমাণ করে ঠিক জায়গায় এসেছে | **নিজে বানাবেন** — লম্বা অক্ষর+সংখ্যার শব্দ (যেমন ৩০ অক্ষর) | দুই জায়গায় একই মান: (১) Cloudflare Secret `npx wrangler secret put WEBHOOK_VERIFY_TOKEN`, (২) Meta App → Webhooks → Page → Verify Token-এর ঘরে |
| `GEMINI_API_KEY` | Google Gemini-র API Key — AI উত্তর তৈরি করে | [Google AI Studio](https://aistudio.google.com) → Get API Key → Create API Key | Cloudflare Secret: `npx wrangler secret put GEMINI_API_KEY` |
| `ADMIN_TOKEN` | ড্যাশবোর্ড API (`/api/stats`, `/api/review`, `/api/messages`, `/api/pages`)-এর চাবি — এটা ছাড়া কেউ কমেন্টের তালিকা দেখতে পাবে না | **নিজে বানাবেন** — `WEBHOOK_VERIFY_TOKEN` থেকে **আলাদা** আরেকটা লম্বা গোপন শব্দ | (১) Cloudflare Secret: `npx wrangler secret put ADMIN_TOKEN`, (২) ড্যাশবোর্ডে Backend যুক্ত করার সময় ব্রাউজারের ঘরে (শুধু ব্রাউজারে থাকবে, ফাইলে যাবে না) |

### Messenger — আলাদা কোনো Secret লাগে না

Messenger-এর জন্য Page Access Token-ই যথেষ্ট। শুধু Meta App-এ **`pages_messaging`** অনুমতি আর Webhook-এ **messages** সাবস্ক্রিপশন চালু থাকতে হবে (দেখুন [SETUP-CHECKLIST.md](SETUP-CHECKLIST.md) ধাপ ১)।

### WhatsApp — ভবিষ্যতের জন্য (এখন লাগবে না)

| নাম | কী জিনিস | কোথা থেকে পাবেন | কোথায় বসাবেন |
|---|---|---|---|
| `WHATSAPP_TOKEN` | WhatsApp Cloud API-র স্থায়ী Token | Meta → WhatsApp Manager → System User দিয়ে বানানো স্থায়ী Token | Cloudflare Secret: `npx wrangler secret put WHATSAPP_TOKEN` |
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp-এর ফোন নম্বরের ID | WhatsApp Manager → Phone Numbers → নম্বরের পাশে Phone Number ID | Cloudflare Secret: `npx wrangler secret put WHATSAPP_PHONE_NUMBER_ID` |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | WhatsApp Business অ্যাকাউন্টের ID (WABA ID) | WhatsApp Manager → অ্যাকাউন্ট সেটিংস | Cloudflare Secret: `npx wrangler secret put WHATSAPP_BUSINESS_ACCOUNT_ID` |
| `WHATSAPP_VERIFY_TOKEN` | WhatsApp Webhook যাচাইয়ের গোপন শব্দ | **নিজে বানাবেন** — লম্বা গোপন শব্দ | দুই জায়গায় একই মান: (১) Cloudflare Secret `npx wrangler secret put WHATSAPP_VERIFY_TOKEN`, (২) Meta → WhatsApp Webhook → Verify Token-এর ঘরে |
| `WHATSAPP_TEMPLATE_NAME` | ২৪ ঘণ্টা পেরিয়ে গেলে যে টেমপ্লেট ব্যবহার হবে (যেমন `hello_world`) | WhatsApp Manager → Message Templates → অনুমোদিত টেমপ্লেটের নাম | `wrangler.toml`-এর `[vars]`-এ — এটা Secret নয় |

### ইমেইল — ভবিষ্যতের জন্য (এখন লাগবে না)

| নাম | কী জিনিস | কোথা থেকে পাবেন | কোথায় বসাবেন |
|---|---|---|---|
| `RESEND_API_KEY` | Resend-এর API Key — ইমেইল পাঠায় | [Resend](https://resend.com) → API Keys → Create API Key | Cloudflare Secret: `npx wrangler secret put RESEND_API_KEY` |
| `EMAIL_FROM` | পাঠানোর ঠিকানা — Resend-এ যাচাই করা হতে হবে | নিজের ইমেইল / ডোমেইন — Resend-এ যাচাই করে নিন | Cloudflare Secret: `npx wrangler secret put EMAIL_FROM` |

## প্রতিটা সিক্রেটের বিস্তারিত

### ১. `META_APP_ID`
- **কাজ:** আপনার Meta App-কে চেনে।
- **কোথা থেকে:** developers.facebook.com → My Apps → আপনার App → Settings → Basic — উপরে বড় করে লেখা থাকে।
- **কোথায় বসাবেন:** কোডে বসানোর দরকার নেই। শুধু নিজের নোটে রাখুন।
- **সতর্কতা:** এটা একা দিয়ে কেউ কিছু করতে পারে না, তবু অযথা ছড়াবেন না।

### ২. `META_APP_SECRET`
- **কাজ:** Meta Webhook-এর প্রতিটা খবর আসল Meta থেকেই এসেছে কিনা যাচাই করে (HMAC-SHA256 signature)। এটা ছাড়া যে কেউ ভুয়া কমেন্ট পাঠিয়ে উত্তর দেওয়াতে পারত।
- **কোথা থেকে:** App → Settings → Basic → App Secret → **Show** চাপুন (Facebook পাসওয়ার্ড চাইতে পারে)।
- **কোথায় বসাবেন:** শুধু Cloudflare Secret-এ — `npx wrangler secret put META_APP_SECRET`।
- **সতর্কতা:** কখনো কোডে, Git-এ, স্ক্রিনশটে বা চ্যাটে দেবেন না। কেউ পেয়ে গেলে Meta App-এর Secret বদলে নিন (Settings → Basic → Reset)।

### ৩. `PAGE_ID`
- **কাজ:** কোন Page-এর কমেন্ট ও Messenger মেসেজ প্রসেস হবে তা চেনে।
- **কোথা থেকে:** Facebook-এ Page-টি খুলুন → **About** (বা Settings → Page setup → Page ID) — শুধু সংখ্যা, যেমন: `61593063772829`।
- **কোথায় বসাবেন:** ড্যাশবোর্ডের **All Pages** ভিউতে। একাধিক Page যোগ করা যায় — প্রতিটার নিজের Page ID লাগবে।
- **সতর্কতা:** এটা গোপন নয় (Page-এর লিংকেই থাকে), তবু Token-এর সাথে মিলিয়ে লিখবেন না।

### ৪. `META_PAGE_ACCESS_TOKEN`
- **কাজ:** Page-এর হয়ে কমেন্ট পড়া, Messenger-এ উত্তর দেওয়া, আর Live Mode-এ কমেন্ট প্রকাশ করা। **সবচেয়ে শক্তিশালী সিক্রেট** — এটা পেলে কেউ Page-এর হয়ে লিখতে পারে।
- **কোথা থেকে:** Meta for Developers → Tools → Graph API Explorer → **Get Page Access Token** → Page বেছে নিন → Permissions দিন (`pages_read_engagement`, `pages_read_user_content`, `pages_manage_engagement`, `pages_manage_metadata`, `pages_messaging`)।
- **মেয়াদ:** Explorer-এর টোকেন সাধারণত কয়েক ঘণ্টার হয়। **Long-lived Token** বানান — নইলে মেয়াদ শেষ হলে Page-টি আবার যোগ করতে হবে।
- **কোথায় বসাবেন:** শুধু ড্যাশবোর্ডের **All Pages** ভিউয়ের ফর্মে। সেখান থেকে সরাসরি আপনার নিজের Worker-এর কাছে যাবে, Worker Graph API দিয়ে যাচাই করে Cloudflare KV-তে (`page:<id>`) জমা রাখবে। টোকেন কখনো তালিকা API-তে (`GET /api/pages`) ফেরত দেওয়া হয় না।
- **সতর্কতা:** কখনো চ্যাটে, স্ক্রিনশটে, GitHub-এ বা অন্য কাউকে দেবেন না। টোকেন ফাঁস হলে Meta-তে গিয়ে টোকেন বাতিল করে নতুন টোকেন বানিয়ে Page-টি আবার যোগ করুন।

### ৫. `META_VERIFY_TOKEN` (কোডে নাম: `WEBHOOK_VERIFY_TOKEN`)
- **কাজ:** Meta Webhook সেটআপের সময় প্রমাণ করে Callback URL-টা আসলেই আপনার।
- **কোথা থেকে:** **নিজে বানাবেন** — যেকোনো লম্বা গোপন শব্দ, যেমন ৩০ অক্ষরের অক্ষর+সংখ্যা। Meta-র দেওয়া কিছু নয়।
- **কোথায় বসাবেন:** দুই জায়গায় **একই মান** হতে হবে:
  1. Cloudflare Secret: `npx wrangler secret put WEBHOOK_VERIFY_TOKEN`
  2. Meta App → Webhooks → Page → Verify Token-এর ঘরে
- **সতর্কতা:** দুই জায়গায় এক অক্ষরও না মিললে Meta Verify করবে না।

### ৬. `GEMINI_API_KEY`
- **কাজ:** Gemini AI-কে কমেন্ট ও মেসেজ পাঠিয়ে উত্তর তৈরি করা।
- **কোথা থেকে:** [Google AI Studio](https://aistudio.google.com) → **Get API Key → Create API Key**।
- **কোথায় বসাবেন:** শুধু Cloudflare Secret-এ — `npx wrangler secret put GEMINI_API_KEY`।
- **সতর্কতা:** কখনো কোডে, Git-এ, স্ক্রিনশটে বা চ্যাটে দেবেন না। ফাঁস হলে Google AI Studio-তে গিয়ে Key মুছে নতুন Key বানান। Free Tier সীমা: দিনে ~১,৫০০টি উত্তর — সীমা পেরোলে Worker থেমে যাবে, বিল আসবে না।

### ৭. `ADMIN_TOKEN`
- **কাজ:** ড্যাশবোর্ড যাতে শুধু আপনি খুলে কমেন্ট/মেসেজ/রিভিউ/পেজ দেখতে পারেন। এটা ছাড়া `/api/stats`, `/api/review`, `/api/messages`, `/api/pages` কিছুই ফেরত দেয় না।
- **কোথা থেকে:** **নিজে বানাবেন** — `WEBHOOK_VERIFY_TOKEN` থেকে **আলাদা** আরেকটা লম্বা গোপন শব্দ।
- **কোথায় বসাবেন:**
  1. Cloudflare Secret: `npx wrangler secret put ADMIN_TOKEN`
  2. ড্যাশবোর্ডে Backend যুক্ত করার সময় ব্রাউজারের ঘরে — শুধু আপনার ব্রাউজারে থাকবে, ফাইলে বা GitHub-এ যাবে না।
- **সতর্কতা:** কাউকে দেবেন না। কেউ পেয়ে গেলে Secret বদলে নিন আর ড্যাশবোর্ডে নতুন Token দিয়ে আবার যুক্ত করুন।

### ৮. WhatsApp সিক্রেট (ভবিষ্যতে — এখন লাগবে না)
- **কাজ:** WhatsApp Cloud API দিয়ে মেসেজ পাঠানো। এখনো চালু নয় — কোডে শুধু stub আছে, `settings:whatsapp_enabled` বন্ধ আছে।
- **কোথা থেকে:** Meta WhatsApp Manager — Business অ্যাকাউন্ট (WABA) বানিয়ে Phone Number ID নিন, System User দিয়ে স্থায়ী Token বানান।
- **কোথায় বসাবেন:** শুধু Cloudflare Secret-এ — `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_VERIFY_TOKEN`।
- **সতর্কতা:** WhatsApp-এর স্থায়ী Token-ও Page Token-এর মতোই শক্তিশালী — কখনো চ্যাটে, স্ক্রিনশটে বা GitHub-এ দেবেন না।

### ৯. ইমেইল সিক্রেট (ভবিষ্যতে — এখন লাগবে না)
- **কাজ:** Resend দিয়ে ইমেইলের উত্তর পাঠানো। এখনো চালু নয় — কোডে শুধু stub আছে, `settings:email_enabled` বন্ধ আছে।
- **কোথা থেকে:** [Resend](https://resend.com) — ফ্রি অ্যাকাউন্ট খুলে API Key বানান, নিজের ঠিকানা যাচাই করুন।
- **কোথায় বসাবেন:** শুধু Cloudflare Secret-এ — `RESEND_API_KEY`, `EMAIL_FROM`।
- **সতর্কতা:** API Key ফাঁস হলে Resend-এ গিয়ে Key মুছে নতুন Key বানান।

## কখনো কোথায় দেবেন না — এক লাইনে

| জায়গা | কেন নয় |
|---|---|
| চ্যাট (Muse / Messenger / WhatsApp) | চ্যাটের ইতিহাসে থেকে যায়, কেউ দেখে ফেলতে পারে |
| GitHub (কোড, README, Issue, কমেন্ট) | Public Repo হলে সারা দুনিয়া দেখে; Private হলেও ঝুঁকি থাকে |
| স্ক্রিনশট / ছবি | ছবিতে Token থাকলে শেয়ার করলেই ফাঁস |
| `.dev.vars` ফাইল Git-এ | `.gitignore`-এ বাদ দেওয়া আছে — তবু আপলোডের আগে দেখে নিন |
| অন্য কাউকে | Token = Page-এর চাবি — যাকে দেবেন সে Page-এর হয়ে লিখতে পারবে |

## Secret বদলাতে হলে

```bash
# নতুন মান দিয়ে আবার একই কমান্ড চালান — পুরনোটা বদলে যাবে
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put META_APP_SECRET
npx wrangler secret put WEBHOOK_VERIFY_TOKEN
npx wrangler secret put ADMIN_TOKEN
npx wrangler secret put PAGE_ACCESS_TOKEN
# ভবিষ্যতে, WhatsApp / ইমেইল চালু করলে:
npx wrangler secret put WHATSAPP_TOKEN
npx wrangler secret put WHATSAPP_PHONE_NUMBER_ID
npx wrangler secret put WHATSAPP_BUSINESS_ACCOUNT_ID
npx wrangler secret put WHATSAPP_VERIFY_TOKEN
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put EMAIL_FROM
```

তারপর `npx wrangler deploy` করে নিন। Page Token বদলালে ড্যাশবোর্ড থেকে Page-টি আবার যোগ করুন (একই Page ID দিয়ে যোগ করলে টোকেন আপডেট হয়ে যাবে, অ্যাক্টিভ অবস্থা আগেরটাই থাকবে)।
