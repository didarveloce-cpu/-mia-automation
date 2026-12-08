# DSKF AI Comment Assistant — GitHub প্যাকেজ

**দশত্তর সমাজকল্যাণ ফাউন্ডেশন (Dasattar Samaj Kallyan Foundation — DSKF)**
দশত্তর, পাঁচগাঁও, টংগিবাড়ী, মুন্সিগঞ্জ

Facebook Page-এর নতুন কমেন্টের উত্তর AI নিজে তৈরি করবে।
উত্তর তৈরি হয় Google Gemini দিয়ে, আর প্রকাশ হয় Meta Graph API দিয়ে।
ড্যাশবোর্ডে দেখা যাবে: মোট কমেন্ট, উত্তর দেওয়া হয়েছে, রিভিউতে আছে, সংবেদনশীল — আটকে আছে।

> ⚠️ **এখনো লাইভ নয় — শুধু কোড প্রস্তুত।**
> কোনো Worker ডেপ্লয় করা হয়নি, কোনো Facebook Page সংযুক্ত করা হয়নি,
> কোনো আসল টোকেন বা API কী ব্যবহার করা হয়নি।
>
> 👉 **রিয়েলভাবে চালু করতে প্রথমে পড়ুন:**
> - [SETUP-CHECKLIST.md](SETUP-CHECKLIST.md) — ধাপে ধাপে চেকলিস্ট (Meta App → Page → Gemini → Cloudflare → GitHub → Live Test)
> - [SECRETS-LIST.md](SECRETS-LIST.md) — কী কী সিক্রেট লাগবে, কোথা থেকে পাবেন, কোথায় বসাবেন

---

## ০. নিরাপত্তা — Test Mode ডিফল্ট ON

- ডিফল্ট **Test Mode**: উত্তর তৈরি হয়, কিন্তু Facebook-এ **কিছু প্রকাশ হয় না**। উত্তর রিভিউ কিউতে (Cloudflare KV) জমা হয়।
- Live Mode শুধু অ্যাডমিন KV-তে `settings:live_mode` = `"1"` সেট করলে চালু হবে।
- **Live Mode-এও** আর্থিক / সাহায্যের আবেদন / অভিযোগ / সংবেদনশীল কমেন্ট কখনো অটো-প্রকাশ হবে না — সবসময় রিভিউ কিউতে যাবে।
- AI কখনোই করবে না: মিথ্যা প্রতিশ্রুতি, আর্থিক সাহায্যের নিশ্চয়তা, দান/পেমেন্ট নিশ্চিত করা, কাউকে সাহায্যের জন্য নির্বাচিত বলা, ব্যক্তিগত তথ্য প্রকাশ।

---

## ১. এই ফোল্ডারে কী আছে

| ফাইল | কাজ |
|---|---|
| `index.html` | GitHub Pages-এর জন্য ড্যাশবোর্ড (সবুজ/সাদা, বাংলা, মোবাইল-বান্ধব) — কার্ড, কমেন্ট তালিকা, Test Mode ব্যানার, কমেন্ট / মেসেজ (শীঘ্রই আসছে) / পেজসমূহ ট্যাব। পেজসমূহ ট্যাবে আসল Page যোগ করার ফর্ম আছে (Page ID + Page Access Token) — Worker যুক্ত থাকলে আসল তালিকা আসে, না থাকলে ডেমো তালিকা দেখায় |
| `worker.ts` | Cloudflare Worker — Webhook, Gemini, উত্তর প্রকাশ, রিভিউ কিউ, ড্যাশবোর্ড API (`/api/stats`, `/api/review`) আর আসল মাল্টি-পেজ API (`GET /api/pages`, `POST /api/pages/add`, `POST /api/pages/{id}/toggle`, `DELETE /api/pages/{id}`) — Page যুক্ত করার আগে Meta Graph API দিয়ে যাচাই করে, টোকেন শুধু KV-তে জমা রাখে |
| `wrangler.toml` | Worker কনফিগারেশন — KV binding, কোনো আসল মান নেই |
| `.gitignore` | Git-এ যাবে না: `node_modules`, `.dev.vars`, `.wrangler`, `dist` |
| `.dev.vars.example` | Secret-এর নাম শুধু, আসল মান নেই |
| `SETUP-CHECKLIST.md` | বাংলায় ধাপে ধাপে সেটআপ চেকলিস্ট — Meta App, Page, Gemini, Cloudflare, GitHub, Live Test; প্রতিটা ধাপে লেখা “বসকে করতে হবে” নাকি “আগেই তৈরি আছে”; ডেমো রাখা আছে, স্পষ্ট লেখা আছে এটা নমুনা |
| `SECRETS-LIST.md` | কী কী সিক্রেট লাগবে তার টেবিল — নাম, কোথা থেকে পাবেন, কোথায় বসাবেন, কোথায় দেবেন না; কোনো আসল মান নেই |
| `README.md` | এই গাইড |

---

## ২. GitHub Pages একা কেন যথেষ্ট নয়?

GitHub Pages শুধু **স্থির পেজ** (HTML) দেখাতে পারে। এতে:

- ❌ মেসেজ/কমেন্ট **জমা থাকে না** — ডেটা রাখার জায়গা নেই
- ❌ Facebook Webhook **চলবে না** — সার্ভার কোড চলে না
- ❌ Secret (Token/Key) **রাখা যায় না** — GitHub-এ লিখলে সবাই দেখে ফেলবে

তাই দুটি অংশ লাগবে:

1. **সামনের দিক (Frontend):** `index.html` — GitHub Pages-এ ফ্রি চলবে
2. **পেছনের দিক (Backend):** `worker.ts` — Cloudflare Workers-এ ফ্রি চলবে, মেসেজ/কমেন্ট জমা থাকবে Cloudflare KV-তে

ড্যাশবোর্ড প্রথমে **ডেমো তথ্য** দেখাবে। Backend যুক্ত করলে আসল সংখ্যা আসবে।

---

## ৩. ধাপ ১ — GitHub-এ কোড রাখা

১. GitHub-এ গিয়ে **New repository** বানান, নাম যেমন: `dskf-ai-comment-assistant`
২. কম্পিউটারে এই ফোল্ডারে গিয়ে:
```bash
git init
git add .
git commit -m "DSKF AI Comment Assistant"
git branch -M main
git remote add origin https://github.com/আপনার-নাম/dskf-ai-comment-assistant.git
git push -u origin main
```
৩. কখনো `.dev.vars` ফাইল Git-এ পাঠাবেন না — `.gitignore`-এ সেটা আগেই বাদ দেওয়া আছে।

## ৪. ধাপ ২ — GitHub Pages চালু করা (শুধু ড্যাশবোর্ড দেখার জন্য)

১. GitHub Repo → **Settings** → **Pages**
২. **Build and deployment → Source:** `Deploy from a branch`
৩. **Branch:** `main`, ফোল্ডার `/ (root)` → **Save**
৪. কিছুক্ষণ পর ঠিকানা পাবেন, যেমন: `https://আপনার-নাম.github.io/dskf-ai-comment-assistant/`
৫. ওই ঠিকানা খুললে ড্যাশবোর্ড দেখা যাবে — প্রথমে ডেমো তথ্য দেখাবে, এটাই স্বাভাবিক।

## ৫. ধাপ ৩ — Backend: Cloudflare Workers (ফ্রি)

মেসেজ জমা রাখতে আর Webhook চালাতে এটাই দরকার।

১. Cloudflare-এ ফ্রি অ্যাকাউন্ট খুলুন, Node.js + Wrangler ইনস্টল করুন।
২. এই ফোল্ডারে গিয়ে:
```bash
npx wrangler kv namespace create DSKF_KV
npx wrangler kv namespace create DSKF_KV --preview
```
৩. পাওয়া দুটি ID `wrangler.toml`-এ বসান, আর `PAGE_ID`-তে DSKF Page ID বসান।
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
৬. Worker ঠিকানা পাবেন, যেমন: `https://dskf-ai-comment-assistant.আপনার-subdomain.workers.dev`

## ৬. ধাপ ৪ — ড্যাশবোর্ডের সাথে Backend যুক্ত করা

১. GitHub Pages ড্যাশবোর্ড খুলুন, নিচে **Backend যুক্ত করুন** অংশে যান।
২. **Worker ঠিকানা** আর **Admin Token** লিখে **যুক্ত করুন** চাপুন।
৩. টোকেন শুধু আপনার ব্রাউজারে থাকবে — ফাইলে বা GitHub-এ যাবে না।
৪. এরপর ড্যাশবোর্ডে আসল সংখ্যা আর রিভিউ তালিকা আসবে। না এলে আবার ডেমো তথ্য দেখাবে।

ড্যাশবোর্ড API:
- `GET /api/stats` — মোট কমেন্ট, উত্তর দেওয়া, রিভিউতে, সংবেদনশীল-আটকে থাকা
- `GET /api/review` — রিভিউ তালিকা (সর্বোচ্চ ৫০টি)
- `GET /api/pages` — যুক্ত করা Page-এর তালিকা (নাম, ছবি, অ্যাক্টিভ কিনা — টোকেন ফেরত দেওয়া হয় না)
- `POST /api/pages/add` — আসল Page যোগ করা (Graph API দিয়ে যাচাই করে; `POST /api/pages`-ও একই কাজ করে)
- `POST /api/pages/{id}/toggle` — Page অ্যাক্টিভ / ডিঅ্যাক্টিভ করা
- `DELETE /api/pages/{id}` — Page মুছে ফেলা
- সবগুলোতেই `ADMIN_TOKEN` লাগে (`Authorization: Bearer ...` বা `?token=`)। টোকেন ছাড়া কিছুই ফেরত যাবে না।

## ৬ক. আসল Page যোগ করা — ১০০% আসল (ডেমো নয়)

**আগে যা লাগবে:**
১. আপনি ওই Page-এর **অ্যাডমিন** হতে হবে।
২. Backend (ধাপ ৩) ডেপ্লয় করা থাকতে হবে, আর ড্যাশবোর্ডে Worker যুক্ত করা থাকতে হবে (ধাপ ৪)। Worker যুক্ত না থাকলে পেজসমূহ ট্যাবে শুধু ডেমো তালিকা দেখাবে — আসল Page যোগ করা যাবে না।

**ধাপ ১ — Page ID নেওয়া:**
১. Facebook-এ Page-টি খুলুন → **About** (বা Settings → Page setup → Page ID)।
২. শুধু সংখ্যাটা কপি করুন, যেমন: `61593063772829`।

**ধাপ ২ — Page Access Token নেওয়া:**
১. [Meta for Developers](https://developers.facebook.com) → আপনার App খুলুন।
২. **Tools → Graph API Explorer** — উপরে আপনার App সিলেক্ট করুন, **User or Page → Get Page Access Token** থেকে Page-টি বেছে নিন।
৩. Permissions চাইতে হবে: `pages_read_engagement`, `pages_read_user_content`, `pages_manage_engagement`, `pages_manage_metadata` — আর কমেন্টে উত্তর প্রকাশের জন্য Page-এর **MODERATE** কাজের অনুমতিও লাগে।
৪. পাওয়া লম্বা টোকেনটা কপি করুন। এটা **কখনো চ্যাটে, স্ক্রিনশটে বা GitHub-এ পাঠাবেন না** — শুধু ড্যাশবোর্ডের ফর্মে বসাবেন, সেখান থেকে সেটা সরাসরি আপনার নিজের Worker-এর কাছে যাবে, আর Worker সেটা Cloudflare KV-তে জমা রাখবে।
৫. Graph API Explorer-এর টোকেন সাধারণত অল্প সময়ের হয় — স্থায়ী (দীর্ঘমেয়াদি) টোকেন চাইলে Meta App-এ **long-lived Page Access Token** বানানোর ধাপ অনুসরণ করুন, নইলে টোকেন মেয়াদ শেষ হলে Page-টি আবার যোগ করতে হবে।

**ধাপ ৩ — ড্যাশবোর্ড থেকে যোগ করা:**
১. ড্যাশবোর্ডে **পেজসমূহ** ট্যাব খুলুন।
২. **Page ID** আর **Page Access Token** বসিয়ে **পেজ যোগ করুন** চাপুন।
৩. Worker Facebook-এ যাচাই করবে — Page ID আর টোকেন না মিললে বাংলায় ভুল দেখাবে (“Page ID বা Page Access Token মিলছে না”) আর Page যুক্ত হবে না।
৪. মিলে গেলে Page-টি তালিকায় নাম, ছবি আর সিরিয়াল নম্বরসহ আসবে, **অ্যাক্টিভ** অবস্থায়।

**অ্যাক্টিভ / ডিঅ্যাক্টিভ:**
- তালিকার পাশের বাটনে চাপ দিলে অবস্থা বদলাবে — যতবার চাপ দেবেন ততবার।
- অ্যাক্টিভ Page-এর কমেন্টই শুধু প্রসেস হবে। ডিঅ্যাক্টিভ করলে ওই Page-এর নতুন কমেন্ট আর আসবে না, কিন্তু Page-টি মুছে যাবে না — আবার অ্যাক্টিভ করলেই চালু হবে।
- **মুছুন** চাপলে Page-টি KV থেকে পুরো মুছে যাবে।

**Meta App Review — জানা দরকার:**
- নিজের Page-এ Test Mode-এ পরীক্ষা করা যায়।
- অন্য কারো Page, বা সব Page-এর জন্য Advanced Access চাইলে Meta **App Review** লাগতে পারে — Review পাস না হওয়া পর্যন্ত অন্য Page-এর টোকেন কাজ নাও করতে পারে। এটা Meta-র নিয়ম, কোড দিয়ে এড়ানো যায় না।
- এক Worker-এ একাধিক Page যুক্ত করা যায় — প্রতিটার নিজের Page Access Token লাগবে, আর Webhook-এ Page → feed subscription চালু থাকতে হবে।

## ৭. ধাপ ৫ — Meta App ও Gemini (আগের গাইডের সংক্ষেপ)

১. **Meta for Developers** → App (Business) বানান → Facebook Login ও Webhooks যোগ করুন।
২. DSKF Page যুক্ত করুন, Permissions নিন: `pages_read_engagement`, `pages_read_user_content`, `pages_manage_engagement`, `pages_manage_metadata` + Page MODERATE।
৩. Page Access Token বানিয়ে Cloudflare Secret-এ রাখুন।
৪. Webhook-এ Page → feed subscription চালু করুন, Callback URL: Worker ঠিকানা + `/webhook`, Verify Token-এ আগের `WEBHOOK_VERIFY_TOKEN`-ই বসান।
৫. **Google AI Studio** → Create API Key → Cloudflare Secret `GEMINI_API_KEY`-এ রাখুন। মডেল: `gemini-2.0-flash` (Free Tier)।

> App Review: Advanced Access-এর জন্য Meta App Review লাগতে পারে। Review পাস না হওয়া পর্যন্ত শুধু Test Mode-এ পরীক্ষা করুন।

## ৮. ধাপ ৬ — Test Mode-এ পরীক্ষা

১. `https://<worker-url>/health` খুলুন — `mode: "test"` দেখা যাবে, এটাই সঠিক।
২. Page-এর পোস্টে নিজে পরীক্ষামূলক কমেন্ট করুন (যেমন: “আমিন” / “অনেক ভালো কাজ”)।
৩. ড্যাশবোর্ডে রিভিউ তালিকায় উত্তরসহ জমা থাকবে, Facebook-এ কিছু প্রকাশ হবে না।
৪. টাকার কথা / সাহায্যের আবেদন লিখে পরীক্ষা করুন — সেটা রিভিউ কিউতে যাবে, প্রকাশ হবে না।

## ৯. ধাপ ৭ — Live Mode (শুধু যখন বস স্পষ্টভাবে বলবেন)

Test Mode-এ সব ঠিকঠাক দেখার পর, আর App Review পাস হওয়ার পর:
```bash
# Live Mode চালু
npx wrangler kv key put --binding DSKF_KV "settings:live_mode" "1"
# Live Mode বন্ধ করতে
npx wrangler kv key put --binding DSKF_KV "settings:live_mode" "0"
# Emergency Stop — যেকোনো সময় সব বন্ধ করতে
npx wrangler kv key put --binding DSKF_KV "settings:emergency_stop" "1"
```

**Live Mode-এও** আর্থিক / অভিযোগ / সংবেদনশীল কমেন্ট কখনো অটো-প্রকাশ হবে না।

---

## ১০. ভবিষ্যতে বড় করা — কীভাবে?

- **মেসেজ অটোমেশন:** ড্যাশবোর্ডে ট্যাব আগেই রাখা আছে (“মেসেজ — শীঘ্রই আসছে”)। পরে Messenger Webhook + `pages_messaging` অনুমতি যুক্ত করলেই হবে।
- **আরও পেজ:** আসল মাল্টি-পেজ এখনই আছে — “পেজসমূহ” ট্যাবে Page ID + Page Access Token দিয়ে আসল Page যোগ করা যায় (ধাপ ৬ক দেখুন), প্রতিটা Page আলাদা করে অ্যাক্টিভ / ডিঅ্যাক্টিভ করা যায়।
- **আরও হিসাব:** `/api/stats`-এ নতুন সংখ্যা যুক্ত করলে ড্যাশবোর্ডের কার্ডে দেখানো যাবে।

## ১১. খরচ — ফ্রি থাকবে কি?

| সেবা | খরচ |
|---|---|
| GitHub + GitHub Pages | ফ্রি |
| Meta Graph API / Developer Account | ফ্রি |
| Gemini API | Free Tier সীমার মধ্যে ফ্রি |
| Cloudflare Workers + KV | Free Tier সীমার মধ্যে ফ্রি |

Free Tier-এর সীমা পেরোলে খরচ হতে পারে, তাই কোনো পেইড বিলিং চালু করা হয়নি — সীমা পেরোলে Worker নিরাপদে থামবে।

## ১২. সতর্কতা

- টোকেন / API কী কখনো কোডে, Git-এ, স্ক্রিনশটে বা চ্যাটে পাঠাবেন না।
- Webhook signature যাচাই বন্ধ করবেন না।
- Live Mode চালুর আগে Test Mode-এ অন্তত কয়েকদিন পরীক্ষা করুন।
- Page-এর নিজের কমেন্টে Worker উত্তর দেবে না — এটা কোডেই আটকানো আছে।

---

*GitHub প্যাকেজ প্রস্তুত: ৮ ডিসেম্বর ২০২৬। লাইভ নয় — উপরের ধাপগুলো শেষ না হওয়া পর্যন্ত কিছুই স্বয়ংক্রিয়ভাবে চলবে না।*
