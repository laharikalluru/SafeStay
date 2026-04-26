# SafeStay - Women's Hostel Management System

SafeStay is a comprehensive, secure, and real-time web application designed to manage the daily operations, safety, and administration of a Women's Hostel. It features a strict Role-Based Access Control (RBAC) architecture, real-time emergency notifications, and operational workflows for outpasses, complaints, and infrastructure management.

## 🌟 Key Features

* **Real-time Safety Alerts (SOS):** Students can trigger SOS alerts that instantly notify assigned wardens. Wardens can broadcast emergency alerts to all students in their block.
* **Smart Outpass Verification:** End-to-end outpass approval workflow with QR code generation. Wardens use a built-in verification scanner at the gate to ensure secure exits.
* **Complaint SLA Tracking:** Automated Service Level Agreement (SLA) timers for maintenance complaints (Water, Electrical, Security, etc.) with real-time status color-coding.
* **Strict Role-Based Security:** Powered by Supabase Row Level Security (RLS) policies and JWT metadata, ensuring students, wardens, and admins can only access authorized data.
* **Immutable Audit Logging:** Every administrative action (room assignments, profile updates) is permanently logged for complete accountability.

## 👥 User Roles

1. **Student:** Can view their own profile/room, raise SOS alerts, submit complaints, and apply for outpasses.
2. **Warden:** Manages a specific block. Approves/rejects outpasses, updates complaint statuses, broadcasts emergency alerts, and logs visitors.
3. **System Admin:** Has global access. Manages blocks, rooms, user roles, SLA configurations, and oversees the complete audit log.

## 🛠️ Technology Stack

* **Frontend:** Next.js 14+ (App Router), React, TypeScript
* **Styling:** Tailwind CSS, Shadcn UI, Lucide Icons
* **Backend/Database:** Supabase (PostgreSQL)
* **Authentication:** Supabase Auth (JWT)
* **Real-time:** Supabase Channels

## 🚀 Getting Started

### Prerequisites
* Node.js (v18+)
* pnpm (recommended)
* A Supabase project

### Installation

1. **Clone the repository and install dependencies:**
   ```bash
   git clone <repository-url>
   cd staysafe
   pnpm install
   ```

2. **Environment Variables:**
   Create a `.env.local` file in the root directory and add your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **Database Migration:**
   * Go to your Supabase SQL Editor.
   * Run the SQL files found in the `supabase/` directory to create the required tables, triggers, and RLS policies.
   * Be sure to run `supabase/00_complete_migration.sql` to apply the final security lock-downs.
   * To create an initial admin account, sign up normally via the Supabase Dashboard Authentication panel, assign `{"role": "admin", "full_name": "Admin Name"}` to the User Metadata, and then run `supabase/sync_admin_profile.sql`.

4. **Run the Development Server:**
   ```bash
   pnpm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🔐 Security Architecture

SafeStay relies on PostgreSQL Row Level Security (RLS) to enforce data isolation:
* **No App-Level Bypasses:** Database queries are secured at the database engine level.
* **Data Locality:** Tables like `complaints`, `outpasses`, and `health_reports` include a `block_id` to strictly limit warden visibility to their assigned residents.
* **Route Guards:** Next.js Layouts intercept unauthorized access to `/warden` and `/admin` routes.

## 📄 License
This project is licensed under the MIT License.
