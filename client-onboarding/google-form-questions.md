# Client Onboarding Form (Google Form Questions)

এই প্রশ্নগুলো দিয়ে একটি **Google Form** বানিয়ে ক্লায়েন্টকে লিংক দিন। নিচে সেকশন অনুযায়ী প্রশ্ন ও অপশন দেওয়া হলো:

---

## Section 1: ডেলিভারি ও অর্ডার সেটিংস (Shipping & Order Rules)

1. **ইনসাইড ঢাকা (ঢাকার ভেতরে) ডেলিভারি চার্জ কত?** *(Short Answer — Number)*
   - উদাহরণ: `60` বা `70`
2. **আউটসাইড ঢাকা (ঢাকার বাইরে) ডেলিভারি চার্জ কত?** *(Short Answer — Number)*
   - উদাহরণ: `120` বা `130`
3. **যদি জেলা/উপজেলা অনুযায়ী আলাদা ডেলিভারি চার্জ থাকে, তবে উল্লেখ করুন** *(Paragraph — Optional)*
4. **সর্বনিম্ন অর্ডার পরিমাণ (Minimum Order Amount) কি রাখতে চান?** *(Short Answer — Optional)*
   - না থাকলে `0` লিখুন।
5. **সর্বোচ্চ ক্যাশ অন ডেলিভারি (Max COD) লিমিট কত?** *(Short Answer — Optional)*
   - উদাহরণ: `50000`
6. **চেকআউটে কি কাস্টমারের মোবাইল OTP ভেরিফিকেশন বাধ্যতামূলক করবেন?** *(Multiple Choice)*
   - `হ্যাঁ (OTP লাগবে)`
   - `না (OTP ছাড়া সরাসরি অর্ডার)`
7. **অর্ডার নম্বর Prefix কি হবে?** *(Short Answer)*
   - উদাহরণ: `ORD` বা `BASA`

---

## Section 2: কুরিয়ার পার্টনার (Courier Integration)

8. **আপনি কোন কুরিয়ার সার্ভিস ব্যবহার করেন?** *(Checkboxes)*
   - `Steadfast`
   - `Pathao`
   - `RedX`
   - `অন্যান্য`
9. **Steadfast ব্যবহার করলে — API Key, Secret Key ও Webhook Secret দিন** *(Paragraph — Optional)*
10. **Pathao / RedX ব্যবহার করলে — Client ID, Client Secret / API Token দিন** *(Paragraph — Optional)*

---

## Section 3: পেমেন্ট গেটওয়ে (Payment Methods)

11. **কোন কোন পেমেন্ট মেথড চালু রাখতে চান?** *(Checkboxes)*
    - `Cash on Delivery (COD)`
    - `bKash`
    - `Nagad`
    - `SSLCommerz`
12. **bKash / Nagad / SSLCommerz মার্চেন্ট অ্যাকাউন্ট থাকলে API Credentials (App Key, App Secret, Username, Password / Store ID) দিন** *(Paragraph — Optional)*

---

## Section 4: মার্কেটিং, পিক্সেল ও অ্যানালিটিক্স (Tracking & Pixels)

13. **Meta (Facebook) Pixel ID** *(Short Answer — Optional)*
14. **Meta Conversions API (CAPI) Access Token** *(Paragraph — Optional, Server-side tracking-এর জন্য)*
15. **Google Analytics 4 (GA4) Measurement ID (G-XXXXXXXX)** *(Short Answer — Optional)*
16. **Google Tag Manager (GTM) Container ID (GTM-XXXXXXX)** *(Short Answer — Optional)*
17. **TikTok Pixel ID ও Access Token (যদি অ্যাড চালান)** *(Paragraph — Optional)*

---

## Section 5: SMS ও ইমেইল নোটিফিকেশন (SMS & SMTP)

18. **অর্ডার কনফার্মেশন ও OTP-র জন্য কোন SMS গেটওয়ে ব্যবহার করবেন?** *(Multiple Choice)*
    - `SSLWireless`
    - `অন্যান্য (নাম উল্লেখ করুন)`
    - `এখনই SMS চালু করব না`
19. **SMS Gateway API Token ও Sender ID / Masking Name দিন** *(Paragraph — Optional)*
20. **অর্ডার ইনভয়েস/অ্যালার্ট ইমেইলের জন্য SMTP বা Business Email Credentials (Host, Port, Email, App Password)** *(Paragraph — Optional)*

---

## Section 6: কুপন ও প্রোমো কোড (Optional)

21. **বর্তমানে কি কোনো ডিসকাউন্ট কুপন কোড চালু করতে চান?** *(Paragraph — Optional)*
    - ফরম্যাট: `CODE | ডিসকাউন্ট (% বা টাকা) | মিনিমাম অর্ডার | মেয়াদ`
    - উদাহরণ: `WELCOME10 | 10% | 500 টাকা | ৩১ ডিসেম্বর পর্যন্ত`
