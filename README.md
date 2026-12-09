# Mia Automation — GitHub প্যাকেজ

**Mia Automation** — সব ধরনের কাজের জন্য AI কমেন্ট ও মেসেজ রিপ্লাই ড্যাশবোর্ড।
আগের নাম ছিল DSKF AI Comment Assistant (দশত্তর সমাজকল্যাণ ফাউন্ডেশনের Page-এর জন্য শুরু হয়েছিল); এখন এটা যেকোনো Page-এর জন্য ব্যবহার করা যাবে।

Facebook Page-এর নতুন কমেন্ট আর Messenger ইনবক্সের মেসেজের উত্তর AI নিজে তৈরি করবে।
উত্তর তৈরি হয় Google Gemini দিয়ে, আর প্রকাশ হয় Meta Graph API দিয়ে।
WhatsApp আর ইমেইল — ভবিষ্যতের জন্য তৈরি করে রাখা আছে, এখনো চালু নয়।

> ⚠️ **এখনো লাইভ নয় — শুধু কোড প্রস্তুত।**
> কোনো Worker ডেপ্লয় করা হয়নি, কোনো Facebook Page সংযুক্ত করা হয়নি,
> কোনো আসল টোকেন বা API কী ব্যবহার করা হয়নি।
> ড্যাশবোর্ডে কোনো ডেমো সংখ্যা বা নমুনা কমেন্ট/মেসেজ নেই — সব সংখ্যা **০**,
> ইনবক্স, কমেন্ট আর পেজের তালিকা সব **খালি**। আসল Page + Backend যুক্ত
> হলেই আসল সংখ্যা আসবে।
>
> 👉 **রিয়েলভাবে চালু করতে প্রথমে পড়ুন:**
> - [SETUP-CHECKLIST.md](SETUP-CHECKLIST.md) — ধাপে ধাপে চেকলিস্ট (Meta App → Page → Gemini → Cloudflare → GitHub → Live Test)
> - [SECRETS-LIST.md](SECRETS-LIST.md) — কী কী সিক্রেট লাগবে, কোথা থেকে পাবেন, কোথায় বসাবেন

লাইভ ড্যাশবোর্ড (GitHub Pages): https://didarveloce-cpu.github.io/-mia-automation/
Repo: https://github.com/didarveloce-cpu/-mia-automation (নামের শুরুতে `-` আছে, খেয়াল রাখবেন)

---

## ০. নিরাপত্তা — Test Mode ডিফল্ট ON

- ডিফল্ট **Test Mode**: উত্তর তৈরি হয়, কিন্তু Facebook, Messenger, WhatsApp বা ইমেইলে **কিছু প্রকাশ বা পাঠানো হয় না**। উত্তর রিভিউ কিউতে (Cloudflare KV) জমা হয়।
- Live Mode শুধু অ্যাডমিন KV-তে `settings:live_mode` = `"1"` সেট করলে চালু হবে।
- **Live Mode-এও** আর্থিক / সাহায্যের আবেদন / অভিযোগ / সংবেদনশীল কমেন্ট ও মেসেজ কখনো অটো-প্রকাশ হবে না — সবসময় রিভিউ কিউতে যাবে।
- AI কখনোই করবে না: মিথ্যা প্রতিশ্রুতি, আর্থিক সাহায্যের নিশ্চয়তা, দান/পেমেন্ট নিশ্চিত করা, কাউকে সাহায্যের জন্য নির্বাচিত বলা, ব্যক্তিগত তথ্য প্রকাশ।

---

## ১. এই ফোল্ডারে কী আছে

| ফাইল | কাজ |
|---|---|
| `index.html` | GitHub Pages-এর জন্য ড্যাশবোর্ড — MIA ONE-স্টাইলের লেআউট (বস অন্য জায়গা থেকে আনা ডিজাইন অনুযায়ী): গাঢ় নেভি সাইডবার, উপরে সার্চ বার, নীল গ্র্যাডিয়েন্ট Welcome ব্যানার, ৪টা স্ট্যাট কার্ড, Connected Pages & Accounts, Live Inbox, Automation Control, Recent Activity, Page-wise Overview। সব সংখ্যা ০, সব তালিকা খালি |
| `worker.ts` | Cloudflare Worker — কমেন্ট + Messenger Webhook, Gemini, উত্তর প্রকাশ, রিভিউ কিউ, ড্যাশবোর্ড API, আসল মাল্টি-পেজ API, WhatsApp ও ইমেইল stub (ভবিষ্যতের জন্য) |
| `wrangler.toml` | Worker কনফিগারেশন — KV binding, কোনো আসল মান নেই |
| `.gitignore` | Git-এ যাবে না: `node_modules`, `.dev.vars`, `.wrangler`, `dist` |
| `.dev.vars.example` | Secret-এর নাম শুধু, আসল মান নেই |
| `SETUP-CHECKLIST.md` | বাংলায় ধাপে ধাপে সেটআপ চেকলিস্ট — Meta App, Page, Gemini, Cloudflare, GitHub, Live Test |
| `SECRETS-LIST.md` | কী কী সিক্রেট লাগবে তার টেবিল — নাম, কোথা থেকে পাবেন, কোথায় বসাবেন, কোথায় দেবেন না; কোনো আসল মান নেই |
| `README.md` | এই গাইড |

---

## ২. ড্যাশবোর্ড — সাইডবারের ১১টা মেনুই কাজ করে

আগের সাদা প্লেইন ড্যাশবোর্ডের বদলে এখন MIA ONE-স্টাইলের ড্যাশবোর্ড।
প্রতিটা মেনুতে চাপ দিলে তার নিজের ভিউ খোলে, active মেনু হাইলাইট হয় —
কোনো মেনুই চাপ দিলে চুপ থাকে না (jsdom ক্লিক-থ্রু টেস্টে ১০০/১০০ পাস):

| মেনু | কী দেখায় |
|---|---|
| Dashboard | Welcome ব্যানার, ৪টা স্ট্যাট কার্ড (সব ০), Connected Pages, Live Inbox, Automation Control, Recent Activity, Page-wise Overview |
| All Pages | যুক্ত করা Page-এর তালিকা (এখন খালি) + Page যোগ করার ফর্ম (নাম, Page ID, Page Access Token) |
| Auto Comment | কমেন্টের উত্তর — তালিকা এখন খালি, Test Mode ব্যানার |
| Auto Message | Messenger মেসেজের উত্তর — তালিকা এখন খালি |
| Auto Reply Rules | উত্তর দেওয়ার নিয়ম — সংবেদনশীল / আর্থিক মেসেজ সবসময় রিভিউতে |
| AI Knowledge Base | AI কী জানে, কী করবে না — নিয়মের তালিকা |
| Inbox | সব চ্যানেলের ইনবক্স — ট্যাব: All / Facebook / Instagram / WhatsApp / Email |
| Analytics | পরিসংখ্যান — Backend যুক্ত না হলে সব ০ |
| Logs & History | লগ — Backend যুক্ত না হলে খালি |
| Settings | Backend যুক্ত করা (Worker ঠিকানা + Admin Token), চ্যানেলের অবস্থা |
| যোগাযোগ করুন | ভিজিটরদের যোগাযোগ — Messenger বাটন (Muhammad Ummah প্রোফাইল) + নাম/বার্তার ফর্ম; বার্তা শুধু এই ড্যাশবোর্ডে জমা থাকে (Backend না থাকলে কোথাও পাঠানো হয় না) |

আরও যা কাজ করে:
- **উপরের সার্চ:** টাইপ করলেই পেজ / ইনবক্স / কমেন্ট ফিল্টার হয়।
- **Live Inbox ট্যাব:** All / Facebook / Instagram / WhatsApp / Email — প্রতিটা ট্যাব আলাদা করে ফিল্টার করে, প্রতিটায় আলাদা খালি বার্তা।
- **Automation Control টগল:** Auto Comment Reply, Auto Message Reply, Auto Like & React, Auto Follow/Unfollow, Auto Scheduler, AI Knowledge Base — সব ON/OFF হয়, localStorage-এ থাকে। Backend না থাকলে "Backend যুক্ত হয়নি — এখনো চালু হয়নি" দেখায়, কখনো পাঠানোর ভান করে না।
- **Add Page:** নাম, শুধু সংখ্যার Page ID, Token বাধ্যতামূলক — ভুল হলে বাংলায় ভুল দেখায়। Page যোগ হলে দুই তালিকাতেই আসে, Active/Deactivate বারবার কাজ করে, মুছে ফেলাও যায়। Backend না থাকলে "যাচাইয়ের অপেক্ষায়" লেখা থাকে, Token জমা হয় না।
- **বেল, Admin চিপ, View, Manage All, View All, Get Started:** সবকিছুতে কিছু না কিছু ঘটে — কোথাও dead click নেই। মোবাইলে burger মেনু খোলে/বন্ধ হয়।

---

## ৩. চ্যানেল — কোনটা চালু, কোনটা ভবিষ্যতে

| চ্যানেল | অবস্থা | কী লাগবে |
|---|---|---|
| **Facebook কমেন্ট** | কোড তৈরি আছে | Page feed Webhook + `pages_read_engagement`, `pages_read_user_content`, `pages_manage_engagement`, `pages_manage_metadata` + Page MODERATE |
| **Messenger** | কোড তৈরি আছে | `pages_messaging` অনুমতি + Webhook-এ **messages** সাবস্ক্রিপশন। Meta-র নিয়ম: ব্যবহারকারীর মেসেজের **২৪ ঘণ্টার মধ্যে** উত্তর দিতে হয়; ২৪ ঘণ্টা পেরিয়ে গেলে সাধারণ মেসেজ পাঠানো যায় না। আলাদা কোনো Secret লাগে না — Page Access Token-ই যথেষ্ট |
| **WhatsApp** | ভবিষ্যতের জন্য তৈরি (stub) | এখনো চালু নয়, কোনো মেসেজ পাঠানো হয় না। পরে চালু করতে লাগবে: WhatsApp Business অ্যাকাউন্ট (WABA), Phone Number ID, স্থায়ী Token (`WHATSAPP_TOKEN`), Verify Token, আর KV-তে `settings:whatsapp_enabled` = `"1"`। চালু হলেও শুধু খসড়া + রিভিউ — পাঠানো হবে শুধু অ্যাডমিন অনুমোদন দিলে (`POST /api/whatsapp/approve`); ২৪ ঘণ্টা পেরিয়ে গেলে টেমপ্লেট ছাড়া পাঠানো যায় না |
| **ইমেইল** | ভবিষ্যতের জন্য তৈরি (stub) | এখনো চালু নয়। পাঠানোর মাধ্যম হিসেবে **Resend** (ফ্রি টিয়ার, দিনে ১০০টি) বেছে রাখা হয়েছে। AI শুধু খসড়া করে রিভিউতে রাখে; পাঠানো হয় শুধু অ্যাডমিন অনুমোদন দিলে (`POST /api/email/approve`), Test Mode-এ কখনো পাঠানো হয় না। লাগবে: `RESEND_API_KEY` + যাচাই করা পাঠানোর ঠিকানা (`EMAIL_FROM`), আর KV-তে `settings:email_enabled` = `"1"` |

**সতর্কতা:** Messenger / WhatsApp / ইমেইল — কোনোটার পাঠানোই এখন লাইভ নয়। Backend ডেপ্লয় + টোকেন + (প্রয়োজনে) Meta App Review শেষ না হওয়া পর্যন্ত কিছুই স্বয়ংক্রিয়ভাবে পাঠানো হবে না।

---

## ৪. GitHub Pages একা কেন যথেষ্ট নয়?

GitHub Pages শুধু **স্থির পেজ** (HTML) দেখাতে পারে। এতে:

- ❌ মেসেজ/কমেন্ট **জমা থাকে না** — ডেটা রাখার জায়গা নেই
- ❌ Facebook Webhook **চলবে না** — সার্ভার কোড চলে না
- ❌ Secret (Token/Key) **রাখা যায় না** — GitHub-এ লিখলে সবাই দেখে ফেলবে

তাই দুটি অংশ লাগবে:

1. **সামনের দিক (Frontend):** `index.html` — GitHub Pages-এ ফ্রি চলবে
2. **পেছনের দিক (Backend):** `worker.ts` — Cloudflare Workers-এ ফ্রি চলবে, মেসেজ/কমেন্ট জমা থাকবে Cloudflare KV-তে

Backend যুক্ত না হওয়া পর্যন্ত ড্যাশবোর্ডে সব ০ আর খালি তালিকা দেখাবে — এটাই সঠিক, ডেমো নয়।

---

## ৫. ধাপ ১ — GitHub-এ কোড রাখা (ইতিমধ্যে করা আছে)

Repo তৈরি আছে: https://github.com/didarveloce-cpu/-mia-automation — branch `main`।
GitHub Pages চালু আছে: Source **Deploy from a branch**, Branch `main`, ফোল্ডার `/ (root)`।
নতুন কোড পুশ করলে Pages নিজে আবার বিল্ড হয় — সাধারণত ২–৩ মিনিট লাগে, তাই পুশের পরপরই পুরনো ভার্সন দেখালে একটু অপেক্ষা করে আবার খুলে দেখুন।

নতুন করে আপলোড করতে হলে:
```bash
git add .
git commit -m "Mia Automation"
git branch -M main
git remote add origin https://github.com/didarveloce-cpu/-mia-automation.git
git push -u origin main
```
কখনো `.dev.vars` ফাইল Git-এ পাঠাবেন না — `.gitignore`-এ সেটা আগেই বাদ দেওয়া আছে।

## ৬. ধাপ ২ — Backend: Cloudflare Workers (ফ্রি)

মেসেজ জমা রাখতে আর Webhook চালাতে এটাই দরকার। বিস্তারিত ধাপ [SETUP-CHECKLIST.md](SETUP-CHECKLIST.md) ধাপ ৪-এ আছে। সংক্ষেপে:

১. Cloudflare-এ ফ্রি অ্যাকাউন্ট খুলুন, Node.js + Wrangler ইনস্টল করুন।
২. এই ফোল্ডারে গিয়ে:
```bash
npx wrangler kv namespace create DSKF_KV
npx wrangler kv namespace create DSKF_KV --preview
```
৩. পাওয়া দুটি ID `wrangler.toml`-এ বসান।
৪. Secret সেট করুন (আসল মান শুধু এখানে — ফাইলে নয়):
```bash
npx wrangler secret put PAGE_ACCESS_TOKEN
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put META_APP_SECRET
npx wrangler secret put WEBHOOK_VERIFY_TOKEN
npx wrangler secret put ADMIN_TOKEN
```
`ADMIN_TOKEN` নিজে একটা লম্বা গোপন শব্দ বানান — এটা ড্যাশবোর্ড API-র চাবি।
৫. ডেপ্লয় করুন:
```bash
npx wrangler deploy
```
৬. Worker ঠিকানা পাবেন, যেমন: `https://mia-automation.আপনার-subdomain.workers.dev`

## ৭. ধাপ ৩ — ড্যাশবোর্ডের সাথে Backend যুক্ত করা

১. GitHub Pages ড্যাশবোর্ড খুলুন → **Settings** ভিউতে **Backend যুক্ত করুন** অংশে যান।
২. **Worker ঠিকানা** আর **Admin Token** লিখে **যুক্ত করুন** চাপুন।
৩. টোকেন শুধু আপনার ব্রাউজারে থাকবে — ফাইলে বা GitHub-এ যাবে না।
৪. এরপর ড্যাশবোর্ডে আসল সংখ্যা আর রিভিউ তালিকা আসবে। না এলে সব ০ আর খালি দেখাবে।

ড্যাশবোর্ড API (সবগুলোতেই `ADMIN_TOKEN` লাগে):
- `GET /api/stats` — মোট কমেন্ট, উত্তর দেওয়া, রিভিউতে, সংবেদনশীল-আটকে থাকা
- `GET /api/review` — রিভিউ তালিকা (সর্বোচ্চ ৫০টি)
- `GET /api/messages` — Messenger মেসেজের রিভিউ তালিকা
- `GET /api/pages` — যুক্ত করা Page-এর তালিকা (নাম, ছবি, অ্যাক্টিভ কিনা — টোকেন ফেরত দেওয়া হয় না)
- `POST /api/pages/add` — আসল Page যোগ করা (Graph API দিয়ে যাচাই করে; `POST /api/pages`-ও একই কাজ করে)
- `POST /api/pages/{id}/toggle` — Page অ্যাক্টিভ / ডিঅ্যাক্টিভ করা
- `DELETE /api/pages/{id}` — Page মুছে ফেলা
- `GET /api/whatsapp/status`, `POST /api/whatsapp/approve` — WhatsApp (ভবিষ্যতে)
- `GET /api/email/status`, `POST /api/email/draft`, `POST /api/email/approve` — ইমেইল (ভবিষ্যতে)

## ৮. ধাপ ৪ — আসল Page যোগ করা — ১০০% আসল

**আগে যা লাগবে:**
১. আপনি ওই Page-এর **অ্যাডমিন** হতে হবে।
২. Backend ডেপ্লয় করা থাকতে হবে, আর ড্যাশবোর্ডে Worker যুক্ত করা থাকতে হবে। Worker যুক্ত না থাকলে Page যোগ করা যাবে না — শুধু "যাচাইয়ের অপেক্ষায়" দেখাবে।

**Page ID নেওয়া:** Facebook-এ Page-টি খুলুন → **About** (বা Settings → Page setup → Page ID) — শুধু সংখ্যাটা কপি করুন।

**Page Access Token নেওয়া:** [Meta for Developers](https://developers.facebook.com) → আপনার App → **Tools → Graph API Explorer** — App সিলেক্ট করুন, **User or Page → Get Page Access Token** থেকে Page-টি বেছে নিন। Permissions: `pages_read_engagement`, `pages_read_user_content`, `pages_manage_engagement`, `pages_manage_metadata` — আর Messenger-এর জন্য `pages_messaging`, কমেন্টে উত্তর প্রকাশের জন্য Page-এর **MODERATE**। টোকেন **কখনো চ্যাটে, স্ক্রিনশটে বা GitHub-এ পাঠাবেন না** — শুধু ড্যাশবোর্ডের ফর্মে বসাবেন। Graph API Explorer-এর টোকেন সাধারণত অল্প সময়ের হয় — স্থায়ী (long-lived) টোকেন বানান, নইলে মেয়াদ শেষ হলে Page-টি আবার যোগ করতে হবে।

**ড্যাশবোর্ড থেকে যোগ করা:** **All Pages** ভিউতে Page ID আর Page Access Token বসিয়ে **পেজ যোগ করুন** চাপুন। Worker Facebook-এ যাচাই করবে — না মিললে বাংলায় ভুল দেখাবে, Page যুক্ত হবে না। মিলে গেলে নাম, ছবি আর সিরিয়াল নম্বরসহ আসবে, **অ্যাক্টিভ** অবস্থায়। অ্যাক্টিভ / ডিঅ্যাক্টিভ বাটন যতবার চাপবেন ততবার কাজ করবে।

**Meta App Review — জানা দরকার:** নিজের Page-এ Test Mode-এ পরীক্ষা করা যায়। অন্য কারো Page, বা সব Page-এর জন্য Advanced Access চাইলে Meta **App Review** লাগতে পারে — Review পাস না হওয়া পর্যন্ত অন্য Page-এর টোকেন কাজ নাও করতে পারে। এটা Meta-র নিয়ম, কোড দিয়ে এড়ানো যায় না।

## ৯. ধাপ ৫ — Meta App ও Gemini (সংক্ষেপ)

১. **Meta for Developers** → App (Business) বানান → Facebook Login ও Webhooks যোগ করুন।
২. Page যুক্ত করুন, Permissions নিন: কমেন্টের ৪টি + Messenger-এর জন্য `pages_messaging` + Page MODERATE।
৩. Page Access Token বানিয়ে ড্যাশবোর্ডের ফর্মে (বা ঐচ্ছিক fallback হিসেবে Cloudflare Secret-এ) রাখুন।
৪. Webhook-এ Page → **feed** আর **messages** সাবস্ক্রিপশন চালু করুন, Callback URL: Worker ঠিকানা + `/webhook`, Verify Token-এ `WEBHOOK_VERIFY_TOKEN`-ই বসান।
৫. **Google AI Studio** → Create API Key → Cloudflare Secret `GEMINI_API_KEY`-এ রাখুন। মডেল: `gemini-2.0-flash` (Free Tier)।

> App Review: Advanced Access-এর জন্য Meta App Review লাগতে পারে। Review পাস না হওয়া পর্যন্ত শুধু Test Mode-এ পরীক্ষা করুন।

## ১০. ধাপ ৬ — Test Mode-এ পরীক্ষা

১. `https://<worker-url>/health` খুলুন — `mode: "test"` দেখা যাবে, এটাই সঠিক।
২. Page-এর পোস্টে নিজে পরীক্ষামূলক কমেন্ট করুন (যেমন: “আমিন” / “অনেক ভালো কাজ”)।
৩. Page-এ নিজে Messenger-এ মেসেজ পাঠিয়ে দেখুন — ড্যাশবোর্ডের রিভিউ তালিকায় উত্তরসহ জমা থাকবে, Facebook/Messenger-এ কিছু প্রকাশ হবে না।
৪. টাকার কথা / সাহায্যের আবেদন লিখে পরীক্ষা করুন — সেটা রিভিউ কিউতে যাবে, প্রকাশ হবে না।

## ১১. ধাপ ৭ — Live Mode (শুধু যখন বস স্পষ্টভাবে বলবেন)

Test Mode-এ সব ঠিকঠাক দেখার পর, আর App Review পাস হওয়ার পর:
```bash
# Live Mode চালু
npx wrangler kv key put --binding DSKF_KV "settings:live_mode" "1"
# Live Mode বন্ধ করতে
npx wrangler kv key put --binding DSKF_KV "settings:live_mode" "0"
# Emergency Stop — যেকোনো সময় সব বন্ধ করতে
npx wrangler kv key put --binding DSKF_KV "settings:emergency_stop" "1"
```

**Live Mode-এও** আর্থিক / অভিযোগ / সংবেদনশীল কমেন্ট ও মেসেজ কখনো অটো-প্রকাশ হবে না।

## ১২. খরচ — ফ্রি থাকবে কি?

| সেবা | খরচ |
|---|---|
| GitHub + GitHub Pages | ফ্রি |
| Meta Graph API / Developer Account | ফ্রি |
| Gemini API | Free Tier সীমার মধ্যে ফ্রি |
| Cloudflare Workers + KV | Free Tier সীমার মধ্যে ফ্রি |
| Resend (ইমেইল, ভবিষ্যতে) | ফ্রি টিয়ার: দিনে ১০০টি |
| WhatsApp Cloud API (ভবিষ্যতে) | Meta-র নিয়মে — টেমপ্লেট মেসেজের জন্য চার্জ হতে পারে, তাই চালু করার আগে Meta-র দাম দেখে নিন |

Free Tier-এর সীমা পেরোলে খরচ হতে পারে, তাই কোনো পেইড বিলিং চালু করা হয়নি — সীমা পেরোলে Worker নিরাপদে থামবে।

## ১৩. সতর্কতা

- টোকেন / API কী কখনো কোডে, Git-এ, স্ক্রিনশটে বা চ্যাটে পাঠাবেন না।
- Webhook signature যাচাই বন্ধ করবেন না।
- Live Mode চালুর আগে Test Mode-এ অন্তত কয়েকদিন পরীক্ষা করুন।
- Page-এর নিজের কমেন্টে Worker উত্তর দেবে না — এটা কোডেই আটকানো আছে।

---

## ১৪. আসলভাবে লাইভ করতে এখনো যা যা বাকি আছে

| # | কী বাকি | কার কাজ |
|---|---|---|
| ১ | Meta Developer App বানানো + Permissions (কমেন্টের ৪টি + `pages_messaging`) + App Review (প্রয়োজনে) | বস |
| ২ | Page ID + Page Access Token (long-lived) — ড্যাশবোর্ডের ফর্মে বসাতে হবে | বস |
| ৩ | Gemini API Key (Google AI Studio) | বস |
| ৪ | Cloudflare ফ্রি অ্যাকাউন্ট + Worker ডেপ্লয় + KV namespace + Secrets | বস (কোড তৈরি আছে) |
| ৫ | Meta Webhook — Page → feed + messages সাবস্ক্রিপশন, Callback URL + Verify Token | বস |
| ৬ | Test Mode-এ পরীক্ষা, তারপর বসের স্পষ্ট কথায় Live Mode চালু | বস |

WhatsApp আর ইমেইল চালু করতে আরও লাগবে: WhatsApp Business অ্যাকাউন্ট + Phone Number ID + স্থায়ী Token, আর ইমেইলের জন্য Resend অ্যাকাউন্ট + যাচাই করা ঠিকানা — এগুলো এখন লাগবে না, ভবিষ্যতে চালু করার সময় লাগবে।

---

*GitHub প্যাকেজ আপডেট: ৯ ডিসেম্বর ২০২৬ — MIA ONE-স্টাইলের ড্যাশবোর্ড, Messenger কোড, WhatsApp/ইমেইল ভবিষ্যতের জন্য। লাইভ নয় — উপরের ধাপগুলো শেষ না হওয়া পর্যন্ত কিছুই স্বয়ংক্রিয়ভাবে চলবে না।*
