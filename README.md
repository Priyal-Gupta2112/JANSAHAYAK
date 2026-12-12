# Bharat AI Website — Starter Project

A fresh React + Vite frontend with Tailwind CSS, Lucide icons, a local Express API, and a Vercel API starter.

## Requirements
- Windows 11
- Node.js LTS (install from https://nodejs.org/)
- VS Code (recommended)
- Git (for GitHub deployment)

## 1. Open the project
1. Extract `Bharat-AI-Website.zip` to a convenient location, for example `D:\\Projects\\Bharat-AI-Website`.
2. Open VS Code.
3. Choose **File → Open Folder** and select `Bharat-AI-Website`.
4. Open **Terminal → New Terminal**.

## 2. Install packages
Run these commands in the VS Code terminal from the main project folder:

```powershell
node -v
npm.cmd -v
npm.cmd install
npm.cmd install --prefix frontend
npm.cmd install --prefix server
```

## 3. Start the website and local API

```powershell
npm.cmd run dev
```

Open the frontend at **http://localhost:5173**. The local API runs at **http://localhost:3001**.

To check the API, open **http://localhost:5173/api/health** in your browser.

If PowerShell blocks `npm`, use `npm.cmd` exactly as shown above.

## 4. Build check

```powershell
npm.cmd run build
```

The production frontend files will be created in `frontend/dist`.

## 5. GitHub and deployment

This project includes a `.gitignore` and a starter `vercel.json`. After the app is tested, create a new GitHub repository and push this folder. Then import the repository into Vercel.

**Important:** The local Express server in `server/` is for development. The `api/` folder is the Vercel serverless API starter. Add real API routes there when we build the actual features. Do not put secrets or API keys in frontend code or commit them to GitHub.

## Project structure

```text
Bharat-AI-Website/
├── api/                 # Vercel serverless API starter
├── frontend/             # React + Vite + Tailwind frontend
│   ├── public/
│   └── src/
├── server/               # Local Express development API
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── vercel.json
```

The current page is a visual starter only. We will customise the content, screens and features to match the selected Bharat AI problem statement before the final deployment.
