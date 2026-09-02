# QAU Bites 🍔 - Quaid-i-Azam University Food Delivery Platform

**QAU Bites** is a full-stack web & mobile PWA application built specifically for **Quaid-i-Azam University (QAU), Islamabad**. It connects on-campus food huts with students living in **QAU Hostels (Hostel 1 to Hostel 16)** via dedicated student delivery riders.

---

## 🌟 Key Features

1. **🛍️ Multi-Hut Simultaneous Cart & Checkout**:
   - Students can add food items from **2, 3, or more food huts at the same time** in a single cart. On checkout, the system automatically splits and creates separate orders for each hut while tracking all active deliveries simultaneously on live GPS map!

2. **📲 1-Tap Mobile App Download (PWA)**:
   - Anyone opening your website link on their phone sees a prominent **"DOWNLOAD APP TO PHONE 📱"** banner at the top to install QAU Bites directly onto their Android or iOS home screen as a native mobile app!

3. **📸 Custom Image File Upload**:
   - Admin can upload custom image files (`.jpg`, `.png`, `.webp`) directly from their computer when adding or editing Huts and Menu Items.

4. **🌐 Google Sign-In for Students**:
   - Students can click **"Continue with Google"** on the Sign In / Register modal for 1-click authentication.

5. **🎓 Student Customer App**:
   - Search & filter QAU food huts by category.
   - Select from **Hostel 1** through **Hostel 16**, type room number manually, Cash on Delivery.
   - Real-time order progress bar paired with a live interactive **Leaflet OpenStreetMap** showing QAU campus and animated rider GPS position.

6. **🛵 Rider Dashboard**:
   - Online / Offline duty status toggle, claim available orders ready for pickup, live map route guidance, earnings counter.

7. **🛡️ Admin Panel**:
   - Full management of QAU food huts, custom image uploads, menu item catalog, price controls in PKR, stock toggles (`In Stock` / `Out of Stock`), rider verification approvals, and revenue analytics.

---

## 🔑 Official Admin Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `qaubites.admin@gmail.com` | `QAU_Bites_Admin_2026!` |

---

## 🚀 Step-by-Step Free Cloud Deployment Guide (Render.com)

You can host **QAU Bites 100% Free** on [Render.com](https://render.com):

### Step 1: Push Code to GitHub
1. Create a new repository on GitHub (e.g., `qau-bites`).
2. Push your `qau-bites` folder to GitHub.

### Step 2: Deploy on Render.com (Free Tier)
1. Log in to [Render.com](https://dashboard.render.com).
2. Click **New +** → **Blueprint**.
3. Connect your GitHub repository `qau-bites`.
4. Render will automatically detect `render.yaml` and create the Web Service.
5. Click **Apply**! Your live app URL (e.g., `https://qau-bites.onrender.com`) will be live in 2 minutes.

---

## 💻 Running Locally

### 1. Run Backend Server (Port 5000)
```bash
cd server
npm install
npm start
```

### 2. Run Frontend Client (Port 5173)
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
