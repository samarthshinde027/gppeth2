# Peth Village Portal - Node.js + MongoDB Version

## Features
- Node.js + Express backend
- MongoDB database using Mongoose
- Admin, GP Member and Villager login
- Admin editable website text saved in MongoDB
- Complaint form saved in MongoDB
- Admin complaint inbox with status update/delete
- GP/Admin can create Social and Notice posts
- Ready for Render deployment

## Default Login
Admin: `admin` / `peth@admin2024`
GP: `gp01` / `gp@peth01`
Villager: `village01` / `peth2024`

## Local Run
```bash
npm install
cp .env.example .env
# Add your MongoDB URI in .env
npm start
```
Open: http://localhost:10000

## Render Deploy
1. Upload this folder to GitHub.
2. Render → New → Web Service → Connect GitHub repo.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Environment Variable:
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `PORT` = 10000 optional
6. Deploy.

## MongoDB Atlas
Create free cluster → Database Access user → Network Access `0.0.0.0/0` → copy connection string.
