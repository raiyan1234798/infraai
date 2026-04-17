# AI Smart Infrastructure Monitoring Platform
## Firebase Spark Zero-Cost Implementation

### 🚀 Overview
Nexus AI is a next-generation smart infrastructure monitoring platform built with Next.js App Router, TailwindCSS, and Firebase. It features a complete simulation engine to emulate dynamic real-world IoT telemetry instantly, requiring zero initial configuration or hardware.

### 🏗️ Directory Structure
```
root/
├── src/
│   ├── app/
│   │   ├── admin/page.js         # Command Center
│   │   ├── analytics/page.js     # Predictions & Metrics
│   │   ├── complaints/page.js    # Public Issue Reports
│   │   ├── issues/page.js        # Incident Management
│   │   ├── login/page.js         # Authentication Portal
│   │   ├── map/page.js           # Live Geospatial Map View
│   │   ├── layout.js             # Global Layout & Providers
│   │   ├── page.js               # Main Real-time Dashboard
│   │   ├── globals.css           # Global Theme & Glassmorphism
│   ├── components/               # UI Components (Sidebar, TopNav, Map, Wrapper)
│   ├── context/                  # React Context (AuthContext)
│   ├── lib/                      # Business Logic
│   │   ├── firebase.js           # Firebase Client Initialization
│   │   ├── dataService.js        # Unified Data Service (Real Firestore vs Emulated)
├── firebase.json                 # Next.js Web Frameworks Firebase Integration
├── tailwind.config.js            # Tailwind Theme Definition
├── .env.local.example            # Environment variables template
```

### ⚙️ Quick Start (Zero-Cost Mock Mode)
The application has been explicitly designed to fall back into a **Simulated Hardware Mode** automatically if Firebase credentials are omitted or explicitly left as `dummy-api-key`. This allows it to function entirely offline or for quick demo evaluations.

1. **Install Dependencies**
Ensure you have `npm` and `node` installed. Run:
```bash
npm install
```

2. **Run the Development Server**
```bash
npm run dev
```

3. **Access the Application**
Go to `http://localhost:3000`. You will be redirected to `/login`. Use **any email and password** to access the dashboard.
*Hint: Log in with an email containing the word "admin" (e.g., admin@nexus.ai) to gain elevated Command Center features in the sidebar.*

### ☁️ Production Deployment (Firebase Spark)
To transition from the simulated engine to real cloud infrastructure:

1. Create a project in [Firebase Console](https://console.firebase.google.com/).
2. Enable **Firestore Database** and **Authentication** (Email/Password).
3. Copy your Web App SDK keys and rename `.env.local.example` to `.env.local` with the real credentials.
4. Add the appropriate indexes if necessary when warned in the console during usage.
5. Deploy using the Firebase CLI:
```bash
npm i -g firebase-tools
firebase login
firebase use --add  # Select your project
firebase deploy
```
*Note: Firebase's Next.js web frameworks integration will automatically build and deploy your app.*

### 🛠️ Architecture Highlights
* **Zero-Cost Prediction Engine:** Client-side rule evaluation processes incoming telemetry without incurring cloud function or API costs.
* **Intelligent Data Layer (`dataService.js`):** Transparently abstracts data calls allowing hot-swapping between the high-performance local Event Emitter (for mocks) and standard Firebase real-time listeners.
* **Glassmorphism UI:** Complete dark mode configuration built with TailwindCSS utility classes directly to reduce CSS payload sizes.
* **Dynamic Loading:** Leaflet map elements are strictly imported with `ssr: false` in `next/dynamic` to prevent hydration mismatches and window object references on the server.
