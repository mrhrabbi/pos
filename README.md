# মীর স্টোর — Mir Store POS (Mobile)

মোবাইল-ফার্স্ট মুদি দোকান পস (POS) ওয়েব অ্যাপ। বাংলা ও ইংরেজি দুই ভাষাতেই চলে এবং কোনো ডাটাবেস ছাড়াই ব্রাউজারের লোকাল স্টোরেজে (`localStorage`) কাজ করে।

A mobile-first grocery store POS web app supporting Bangla (SolaimanLipi) and English, running entirely in the browser with no database required.

## ডিফল্ট লগইন / Default Login

- **Username:** `admin`
- **Password:** `admin`

## মূল সুবিধাসমূহ / Features

- লগইন স্ক্রিন (`admin` / `admin`) ও নিরাপদ লগআউট
- বাংলা (SolaimanLipi ফন্ট) ও ইংরেজি তাৎক্ষণিক ভাষা পরিবর্তন
- ৪ কলামের ইমেজসহ পণ্যের গ্রিড ও দ্রুত ট্যাপ করে কার্টে যোগ
- ক্যাটাগরি ফিল্টার ও রিয়েল-টাইম সার্চ
- বিলিং শিট: ডিসকাউন্ট, পেমেন্ট মাধ্যম (নগদ, বিকাশ, নগদ অ্যাপ, বাকি), ফেরত হিসাব
- প্রিন্টযোগ্য ক্যাশ মেমো / রসিদ
- দৈনিক বিক্রির হিসাব ও পূর্বের রসিদ দেখা
- নতুন পণ্য যোগ (ফোন থেকে ছবি আপলোডসহ), এডিট ও ডিলিট

## গিটহাব দিয়ে ভার্সেলে ডেপলয় (Deploy to Vercel via GitHub)

1. প্রজেক্টটি আপনার একটি GitHub রিপোজিটরিতে পুশ করুন:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Mir Store POS"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/mir-store-pos.git
   git push -u origin main
   ```
2. [vercel.com](https://vercel.com) এ লগইন করে **Add New → Project** ক্লিক করুন।
3. আপনার `mir-store-pos` GitHub রিপোজিটরিটি সিলেক্ট করে **Import** করুন।
4. Vercel স্বয়ংক্রিয়ভাবে `vercel.json` এবং **Vite** ফ্রেমওয়ার্ক শনাক্ত করবে (`Build Command: npm run build`, `Output Directory: dist`)। কোনো Environment Variable লাগবে না।
5. **Deploy** বাটনে ক্লিক করুন।

## লোকাল রান / Local Development

```bash
npm install
npm run dev
```
