# Mia Automation — রিয়েলভাবে চালু করার সেটআপ চেকলিস্ট

> ⚠️ **এখনো লাইভ নয় — শুধু কোড প্রস্তুত।**
> এই চেকলিস্টের সব ধাপ শেষ না হওয়া পর্যন্ত কিছুই স্বয়ংক্রিয়ভাবে চলবে না।
> কোনো Worker ডেপ্লয় করা হয়নি, কোনো Facebook Page সংযুক্ত করা হয়নি,
> কোনো আসল টোকেন বা API কী ব্যবহার করা হয়নি।

**এই ফাইলের নিয়ম:** প্রতিটা ধাপের পাশে লেখা আছে কাজটা কার —
- 🟢 **আগেই তৈরি আছে** — কোড / ফাইল বানানো শেষ, বসকে কিছু করতে হবে না
- 🔴 **বসকে করতে হবে** — এই ধাপটা শুধু বস নিজে করতে পারবেন (নিজের অ্যাকাউন্ট, নিজের Page)

একটা ধাপ শেষ হলে তার পাশের `[ ]`-এ টিক দিন: `[x]`।

## ড্যাশবোর্ড নিয়ে নোট — ডেমো নেই

- ড্যাশবোর্ডে **কোনো ডেমো তথ্য নেই** — নমুনা সংখ্যা, নমুনা কমেন্ট, নমুনা মেসেজ, ডেমো পেজ — কিছুই নেই। সব সংখ্যা **০**, ইনবক্স, কমেন্ট আর পেজের তালিকা সব **খালি**।
- ড্যাশবোর্ডের ডিজাইন MIA ONE-স্টাইলের (বস অন্য জায়গা থেকে আনা ডিজাইন অনুযায়ী): গাঢ় নেভি সাইডবার, নীল Welcome ব্যানার, ৪টা স্ট্যাট কার্ড, Connected Pages, Live Inbox, Automation Control।
- সাইডবারের ১১টা মেনুই কাজ করে: Dashboard, All Pages, Auto Comment, Auto Message, Auto Reply Rules, AI Knowledge Base, Inbox, Analytics, Logs & History, Settings, যোগাযোগ করুন — প্রতিটা নিজের ভিউ খোলে।
- আসল Page যোগ করা হয় **All Pages** ভিউয়ের ফর্ম থেকে (নাম + Page ID + Page Access Token) — Worker Meta যাচাই করে তবেই জমা রাখে। Backend যুক্ত না থাকলে Page যোগ করা যাবে না, "যাচাইয়ের অপেক্ষায়" দেখাবে।

---

## ধাপ ১ — Meta Developer App

**🔴 বসকে করতে হবে** — Meta অ্যাকাউন্ট শুধু বসের, এটা আমি বানাতে পারব না।

- [ ] ১.১ [developers.facebook.com](https://developers.facebook.com) খুলুন, নিজের Facebook অ্যাকাউন্ট দিয়ে লগইন করুন
- [ ] ১.২ **My Apps → Create App** চাপুন
- [ ] ১.৩ App-এর নাম দিন: `Mia Automation` (বা নিজের পছন্দের নাম)
- [ ] ১.৪ App টাইপ বেছে নিন: **Business**
- [ ] ১.৫ App তৈরি হলে **App ID** আর **App Secret** লিখে রাখুন (App Settings → Basic) — এগুলো [SECRETS-LIST.md](SECRETS-LIST.md)-এর `META_APP_ID` আর `META_APP_SECRET`
- [ ] ১.৬ বাম মেনু থেকে **Add Product** → **Facebook Login** যোগ করুন
- [ ] ১.৭ **Add Product** → **Webhooks** যোগ করুন
- [ ] ১.৮ Webhooks-এ **Page** সাবস্ক্রাইব করুন, আর **feed** ফিল্ড চালু করুন (কমেন্টের খবর এই ফিল্ড দিয়েই আসে) **আর messages ফিল্ড চালু করুন** (Messenger মেসেজের খবর এই ফিল্ড দিয়েই আসে)
- [ ] ১.৯ Permissions চাইতে হবে — কমেন্টের জন্য এই ৪টি:
  - `pages_read_engagement`
  - `pages_read_user_content`
  - `pages_manage_engagement`
  - `pages_manage_metadata`
  - আর কমেন্টে উত্তর প্রকাশের জন্য Page-এর **MODERATE** কাজের অনুমতিও লাগে
- [ ] ১.১০ Messenger-এর জন্য আলাদা Permission: **`pages_messaging`** — এটা ছাড়া Messenger-এ উত্তর পাঠানো যাবে না
- [ ] ১.১১ **App Review / Advanced Access:** নিজের Page-এ Test Mode-এ পরীক্ষা করা যায়। অন্য কারো Page বা সব Page-এর জন্য Advanced Access চাইলে Meta-র App Review পাস করতে হবে — Review-তে Meta চাইতে পারে: App-এর কাজের বর্ণনা, স্ক্রিন রেকর্ডিং, Privacy Policy-র লিংক। Review পাস না হওয়া পর্যন্ত অন্য Page-এর টোকেন কাজ নাও করতে পারে। এটা Meta-র নিয়ম, কোড দিয়ে এড়ানো যায় না।

**এই ধাপ শেষে আপনার কাছে থাকবে:** App ID, App Secret, Webhooks সেটিংস।

---

## ধাপ ২ — Facebook Page (Page ID + Page Access Token)

**🔴 বসকে করতে হবে** — Page-এর অ্যাডমিন শুধু বস।

- [ ] ২.১ আপনি ওই Page-এর **অ্যাডমিন** কিনা দেখে নিন (Page → Settings → Page Access-এ নিজের নাম Admin হিসেবে থাকতে হবে)
- [ ] ২.২ **Page ID নেওয়া:** Facebook-এ Page-টি খুলুন → **About** (বা Settings → Page setup → Page ID) — শুধু সংখ্যাটা কপি করুন, যেমন: `61593063772829`
- [ ] ২.৩ **Page Access Token বানানো:** [Meta for Developers](https://developers.facebook.com) → আপনার App খুলুন → **Tools → Graph API Explorer**
  - উপরে আপনার App সিলেক্ট করুন
  - **User or Page → Get Page Access Token** থেকে Page-টি বেছে নিন
  - ধাপ ১.৯ আর ১.১০-এর Permissions-গুলো দিন (`pages_messaging`-সহ)
- [ ] ২.৪ **Long-lived Token:** Graph API Explorer-এর টোকেন সাধারণত অল্প সময়ের (কয়েক ঘণ্টা) হয়। স্থায়ী টোকেন চাইলে Meta App-এ long-lived Page Access Token বানানোর ধাপ অনুসরণ করুন — নইলে টোকেনের মেয়াদ শেষ হলে Page-টি আবার যোগ করতে হবে
- [ ] ২.৫ টোকেনটা **কখনো চ্যাটে, স্ক্রিনশটে বা GitHub-এ পাঠাবেন না** — শুধু ধাপ ৬-এর পর ড্যাশবোর্ডের ফর্মে বসাবেন

**এই ধাপ শেষে আপনার কাছে থাকবে:** Page ID আর Page Access Token।

---

## ধাপ ৩ — Gemini API Key (Google AI Studio)

**🔴 বসকে করতে হবে** — Google অ্যাকাউন্ট বসের নিজের।

- [ ] ৩.১ [Google AI Studio](https://aistudio.google.com) খুলুন, নিজের Google অ্যাকাউন্ট দিয়ে লগইন করুন
- [ ] ৩.২ **Get API Key → Create API Key** চাপুন (নতুন Google Cloud প্রজেক্ট বানাতে বললে বানান — ফ্রি)
- [ ] ৩.৩ Key-টা কপি করে রাখুন — এটা [SECRETS-LIST.md](SECRETS-LIST.md)-এর `GEMINI_API_KEY`
- [ ] ৩.৪ মডেল: `gemini-2.0-flash` (Free Tier) — কোডে আগেই বসানো আছে, বদলাতে হবে না
- [ ] ৩.৫ Key-টা **কখনো চ্যাটে, স্ক্রিনশটে বা GitHub-এ পাঠাবেন না** — শুধু ধাপ ৪-এর `wrangler secret put` কমান্ডে দেবেন

**এই ধাপ শেষে আপনার কাছে থাকবে:** Gemini API Key।

---

## ধাপ ৪ — Cloudflare (Backend ডেপ্লয়)

**🔴 বসকে করতে হবে** (অ্যাকাউন্ট খোলা + কমান্ড চালানো) — **🟢 কোড আগেই তৈরি আছে** (`worker.ts`, `wrangler.toml`)।

- [ ] ৪.১ [Cloudflare](https://dash.cloudflare.com) — ফ্রি অ্যাকাউন্ট খুলুন, নিজের ইমেইলে
- [ ] ৪.২ কম্পিউটারে Node.js ইনস্টল করুন, তারপর টার্মিনালে লগইন করুন:
  ```bash
  npx wrangler login
  ```
- [ ] ৪.৩ এই ফোল্ডারে গিয়ে KV namespace বানান (মেসেজ/কমেন্ট জমা থাকার জায়গা):
  ```bash
  npx wrangler kv namespace create DSKF_KV
  npx wrangler kv namespace create DSKF_KV --preview
  ```
- [ ] ৪.৪ পাওয়া দুটি ID `wrangler.toml`-এ `PASTE_YOUR_KV_NAMESPACE_ID_HERE` আর `PASTE_YOUR_KV_PREVIEW_ID_HERE`-এর জায়গায় বসান
- [ ] ৪.৫ Secret-গুলো সেট করুন (আসল মান শুধু এখানে টাইপ করবেন — কোনো ফাইলে লিখবেন না):
  ```bash
  npx wrangler secret put GEMINI_API_KEY
  npx wrangler secret put META_APP_SECRET
  npx wrangler secret put WEBHOOK_VERIFY_TOKEN
  npx wrangler secret put ADMIN_TOKEN
  ```
  - `WEBHOOK_VERIFY_TOKEN`: নিজে একটা লম্বা গোপন শব্দ বানান (যেমন ৩০ অক্ষরের অক্ষর+সংখ্যা) — এটাই ধাপ ৪.৮-এ Meta-তে বসাতে হবে
  - `ADMIN_TOKEN`: নিজে আরেকটা আলাদা লম্বা গোপন শব্দ বানান — এটা ড্যাশবোর্ড API-র চাবি
  - `PAGE_ACCESS_TOKEN` Secret হিসেবে বসানো **ঐচ্ছিক** — শুধু পুরনো এক-পেজ fallback-এর জন্য। আসল Page ড্যাশবোর্ড থেকে যোগ করলে Token KV-তে জমা হবে, এখানে দিতে হবে না
  - WhatsApp / ইমেইলের Secret (`WHATSAPP_TOKEN`, `RESEND_API_KEY` ইত্যাদি) **এখন লাগবে না** — ভবিষ্যতে চালু করার সময় লাগবে, দেখুন ধাপ ৮
- [ ] ৪.৬ ডেপ্লয় করুন:
  ```bash
  npx wrangler deploy
  ```
- [ ] ৪.৭ Worker ঠিকানা কপি করুন, যেমন: `https://mia-automation.আপনার-subdomain.workers.dev`
- [ ] ৪.৮ **Meta-তে Webhook বসানো:** Meta App → Webhooks → Page → **Edit Subscription**
  - Callback URL: `<Worker ঠিকানা>/webhook`
  - Verify Token: ধাপ ৪.৫-এ বানানো `WEBHOOK_VERIFY_TOKEN`-টাই বসান
  - **Verify and Save** চাপুন — মিলে গেলে Meta সবুজ টিক দেখাবে
  - **feed** আর **messages** — দুটো ফিল্ডই চালু আছে কিনা আবার দেখে নিন (feed = কমেন্ট, messages = Messenger)

**এই ধাপ শেষে আপনার কাছে থাকবে:** লাইভ Worker URL, KV, সব Secret সেট করা, Meta Webhook যুক্ত।

---

## ধাপ ৫ — GitHub (কোড রাখা + ড্যাশবোর্ড চালু)

**🟢 ইতিমধ্যে করা আছে** — Repo আর Pages চালু আছে, বসকে নতুন করে কিছু করতে হবে না।

- [x] ৫.১ Repo তৈরি আছে: https://github.com/didarveloce-cpu/-mia-automation (নামের শুরুতে `-` আছে) — branch `main`
- [x] ৫.২ ফাইলগুলো আপলোড করা আছে: `index.html`, `worker.ts`, `wrangler.toml`, `.gitignore`, `.dev.vars.example`, `README.md`, এই চেকলিস্ট, `SECRETS-LIST.md`
- [x] ৫.৩ **GitHub Pages চালু আছে:** Repo → **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main`, ফোল্ডার `/ (root)`
- [x] ৫.৪ ড্যাশবোর্ডের ঠিকানা: `https://didarveloce-cpu.github.io/-mia-automation/`
- [ ] ৫.৫ ঠিকানাটা খুলে দেখুন — সব সংখ্যা ০ আর সব তালিকা খালি দেখাবে, এটাই সঠিক (Backend এখনো যুক্ত হয়নি)

নতুন কোড পুশ করলে Pages নিজে আবার বিল্ড হয় — সাধারণত ২–৩ মিনিট লাগে, তাই পুশের পরপরই পুরনো ভার্সন দেখালে একটু অপেক্ষা করে আবার খুলে দেখুন।

**মনে রাখবেন:** **কখনো `.dev.vars` ফাইল Git-এ পাঠাবেন না** — `.gitignore`-এ সেটা আগেই বাদ দেওয়া আছে, তবু আপলোডের আগে দেখে নিন।

---

## ধাপ ৬ — Live Test (Test Mode ON রেখে)

**🟢 Test Mode কোডে ডিফল্ট ON আছে** — বস শুধু পরীক্ষা করবেন।

- [ ] ৬.১ ড্যাশবোর্ড খুলে **Settings** ভিউতে **Backend যুক্ত করুন** অংশে যান — **Worker ঠিকানা** আর **Admin Token** লিখে **যুক্ত করুন** চাপুন
  - টোকেন শুধু আপনার ব্রাউজারে থাকবে — ফাইলে বা GitHub-এ যাবে না
  - এরপর ড্যাশবোর্ডে আসল সংখ্যা আর রিভিউ তালিকা আসবে। না এলে সব ০ আর খালি দেখাবে
- [ ] ৬.২ **আসল Page যোগ করা:** ড্যাশবোর্ডে **All Pages** ভিউ → **Page ID** আর **Page Access Token** বসিয়ে **পেজ যোগ করুন** চাপুন
  - Worker Meta Graph API দিয়ে যাচাই করবে — না মিললে বাংলায় ভুল দেখাবে, Page যুক্ত হবে না
  - মিলে গেলে Page-টি নাম, ছবি আর সিরিয়াল নম্বরসহ আসবে, **অ্যাক্টিভ** অবস্থায়
- [ ] ৬.৩ `https://<worker-url>/health` খুলুন — `mode: "test"` দেখা যাবে, এটাই সঠিক
- [ ] ৬.৪ Page-এর পোস্টে নিজে পরীক্ষামূলক কমেন্ট করুন (যেমন: “আমিন” / “অনেক ভালো কাজ”)
- [ ] ৬.৫ Page-এ নিজে Messenger-এ মেসেজ পাঠিয়ে দেখুন — ড্যাশবোর্ডের **Auto Message** ভিউ আর **Inbox**-এ উত্তরসহ রিভিউতে জমা থাকবে, Messenger-এ কিছু পাঠানো হবে না (এটাই Test Mode)
- [ ] ৬.৬ টাকার কথা / সাহায্যের আবেদন লিখে পরীক্ষা করুন — সেটা রিভিউ কিউতে যাবে, প্রকাশ হবে না
- [ ] ৬.৭ অ্যাক্টিভ / ডিঅ্যাক্টিভ বাটন চাপ দিয়ে দেখুন — ডিঅ্যাক্টিভ করলে ওই Page-এর নতুন কমেন্ট আর আসবে না, আবার অ্যাক্টিভ করলেই চালু হবে
- [ ] ৬.৮ সাইডবারের ১১টা মেনু, ইনবক্সের ৫টা ট্যাব (All / Facebook / Instagram / WhatsApp / Email), উপরের সার্চ, Automation Control-এর টগল — সব চাপ দিয়ে দেখুন, প্রতিটা নিজের ভিউ খুলবে
- [ ] ৬.৯ **যোগাযোগ পরীক্ষা:** **যোগাযোগ করুন** মেনু খুলুন — Messenger বাটনে চাপ দিলে Muhammad Ummah প্রোফাইল খুলবে কিনা দেখুন; ফর্মে নাম আর বার্তা লিখে পাঠান — "আপনার বার্তা পৌঁছেছে" দেখাবে আর বার্তাটি নিচের তালিকায় জমা থাকবে (এটা এখন শুধু ড্যাশবোর্ডে জমা থাকে, কোথাও পাঠানো হয় না)
- [ ] ৬.১০ অন্তত কয়েকদিন Test Mode-এ পরীক্ষা করুন, তারপরই Live-এর কথা ভাবুন

**এই ধাপ শেষে:** সব পরীক্ষা পাস হলে তবেই ধাপ ৭।

---

## ধাপ ৭ — Live Mode (শুধু যখন বস স্পষ্টভাবে বলবেন)

**🔴 বসকে করতে হবে** — Live চালু করার সিদ্ধান্ত শুধু বসের।

- [ ] ৭.১ Test Mode-এ সব ঠিক আছে, আর (প্রয়োজন হলে) Meta App Review পাস হয়েছে — দুটোই নিশ্চিত করুন
- [ ] ৭.২ Live Mode চালু করতে:
  ```bash
  npx wrangler kv key put --binding DSKF_KV "settings:live_mode" "1"
  ```
- [ ] ৭.৩ Live Mode বন্ধ করতে:
  ```bash
  npx wrangler kv key put --binding DSKF_KV "settings:live_mode" "0"
  ```
- [ ] ৭.৪ **Emergency Stop — যেকোনো সময় সব বন্ধ করতে:**
  ```bash
  npx wrangler kv key put --binding DSKF_KV "settings:emergency_stop" "1"
  ```
  - আবার চালু করতে `"emergency_stop"`-এ `"0"` বসান

> **Live Mode-এও** আর্থিক / অভিযোগ / সংবেদনশীল কমেন্ট ও মেসেজ কখনো অটো-প্রকাশ হবে না — সেগুলো সবসময় রিভিউ কিউতে যাবে।

---

## ধাপ ৮ — ভবিষ্যতে: WhatsApp আর ইমেইল চালু করা (এখন নয়)

**এই ধাপ এখন করার দরকার নেই।** কোডে stub তৈরি আছে, ড্যাশবোর্ডে ট্যাব আর অবস্থা দেখানো আছে। যখন চালু করতে চাইবেন, তখন এগুলো লাগবে:

**WhatsApp:**
- [ ] ৮.১ Meta WhatsApp Business অ্যাকাউন্ট (WABA) বানান — [business.facebook.com](https://business.facebook.com) → WhatsApp Manager
- [ ] ৮.২ একটা ফোন নম্বর যুক্ত করে **Phone Number ID** নিন
- [ ] ৮.৩ **স্থায়ী Token** বানান (`WHATSAPP_TOKEN`) — System User দিয়ে, মেয়াদ শেষ হয় না এমন
- [ ] ৮.৪ নিজে একটা Verify Token বানান (`WHATSAPP_VERIFY_TOKEN`)
- [ ] ৮.৫ Cloudflare Secret সেট করুন: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_VERIFY_TOKEN`
- [ ] ৮.৬ Meta-তে WhatsApp Webhook বসান: Callback URL `<Worker ঠিকানা>/webhook/whatsapp`, Verify Token একইটা
- [ ] ৮.৭ KV-তে চালু করুন: `npx wrangler kv key put --binding DSKF_KV "settings:whatsapp_enabled" "1"`
- [ ] ৮.৮ মনে রাখবেন: ২৪ ঘণ্টা পেরিয়ে গেলে সাধারণ মেসেজ পাঠানো যায় না — অনুমোদিত টেমপ্লেট লাগে (`WHATSAPP_TEMPLATE_NAME`, যেমন `hello_world`)

**ইমেইল:**
- [ ] ৮.৯ [Resend](https://resend.com)-এ ফ্রি অ্যাকাউন্ট খুলুন (ফ্রি টিয়ার: দিনে ১০০টি)
- [ ] ৮.১০ নিজের ইমেইল ঠিকানা যাচাই করুন (ডোমেইন থাকলে ডোমেইন যাচাই করুন)
- [ ] ৮.১১ API Key বানান (`RESEND_API_KEY`), পাঠানোর ঠিকানা ঠিক করুন (`EMAIL_FROM`)
- [ ] ৮.১২ Cloudflare Secret সেট করুন: `RESEND_API_KEY`, `EMAIL_FROM`
- [ ] ৮.১৩ KV-তে চালু করুন: `npx wrangler kv key put --binding DSKF_KV "settings:email_enabled" "1"`

**দুটোতেই:** Test Mode-এ কিছু পাঠানো হয় না; Live Mode-এও পাঠানো হয় শুধু অ্যাডমিন অনুমোদন দিলে (ড্যাশবোর্ড থেকে Approve)।

---

## ফ্রি টিয়ারের সীমা — মনে রাখবেন

| সেবা | ফ্রি সীমা | সীমা পেরোলে কী হবে |
|---|---|---|
| Gemini (`gemini-2.0-flash`) | দিনে ~১,৫০০টি উত্তর, মিনিটে ~১৫টি | Worker নিরাপদে থামবে, উত্তর রিভিউ কিউতে যাবে — **বিল আসবে না** |
| Cloudflare Workers | দিনে ১ লাখ request | সীমা পেরোলে request থেমে যাবে — **বিল আসবে না** |
| Cloudflare KV | দিনে ১ লাখ বার পড়া, ১ হাজার বার লেখা | সীমা পেরোলে লেখা/পড়া থেমে যাবে — **বিল আসবে না** |
| GitHub + GitHub Pages | ফ্রি | — |
| Meta Graph API / Developer Account | ফ্রি | — |
| Resend (ইমেইল, ভবিষ্যতে) | দিনে ১০০টি | সীমা পেরোলে পাঠানো থেমে যাবে — **বিল আসবে না** |

**কোনো পেইড বিলিং চালু করা হয়নি।** তাই সীমা পেরোলে শুধু সিস্টেম থেমে যাবে, টাকা কাটবে না।

---

## সব ধাপ শেষ হলে কী পাবেন

- ✅ Mia Automation ড্যাশবোর্ড — GitHub Pages-এ, MIA ONE-স্টাইলের লেআউট, সাইডবারের ১০টা মেনুই কাজ করে
- ✅ আসল Page যুক্ত করা — Meta যাচাই করে, অ্যাক্টিভ / ডিঅ্যাক্টিভ করা যায়
- ✅ AI কমেন্টের উত্তর — Gemini দিয়ে, Test Mode-এ রিভিউ কিউতে, Live Mode-এ প্রকাশ
- ✅ AI Messenger উত্তর — `pages_messaging` দিয়ে, একই Test Mode সুরক্ষা
- ✅ সংবেদনশীল কমেন্ট ও মেসেজ সবসময় রিভিউতে — কখনো অটো-প্রকাশ নয়
- ✅ ভবিষ্যতে বড় করা যাবে — WhatsApp আর ইমেইলের ট্যাব আর কোড আগেই তৈরি আছে
