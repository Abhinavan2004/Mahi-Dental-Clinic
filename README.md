# Mahi Dental Care

Multi-Speciality Dental Hospital website and 3D dental studio for **Mahi Dental Care** (Pileru, Andhra Pradesh).

## Tech Stack

- **Framework**: Next.js (App Router) + TypeScript
- **3D & UI**: React Three Fiber, Three.js, Lucide Icons
- **Database & Auth**: Firebase Cloud Firestore & Firebase Authentication
- **Image Storage**: Cloudinary
- **Contact & Maps**: WhatsApp Click-to-Chat (`+91 81213 29450`), Click-to-Call, Google Maps
- **Hosting**: Vercel

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Firebase and Cloudinary credentials.
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Type-check and build:
   ```bash
   npm run check
   npm run build
   ```

## Key Routes

- `/` — Public clinic website & 3D dental explorer
- `/admin` — Protected Admin Dashboard (Firebase Email/Password sign-in)
- `/api/appointments` — Appointment submission (`POST`) and admin management (`GET`, `PATCH`)
- `/api/admin/upload` — Admin-protected Cloudinary image upload (`POST`)
- `/sitemap.xml` & `/robots.txt` — SEO metadata
