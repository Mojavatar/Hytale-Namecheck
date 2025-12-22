# Hytale Name Checker

A lightweight **Hytale name checker** built with **TypeScript**, **Express**, and **MongoDB**. It validates and searches usernames efficiently and can be freely **forked, modified, or extended**.

> ⚠️ Not affiliated with Hypixel Studios or Riot Games.

---

## Features

* 🔎 Search and validate Hytale-style usernames
* ⚡ Fast API built with Express + TypeScript
* 🗄️ MongoDB-backed searching
* 🌐 REST API support
* ♻️ Fully open-source (fork & update freely)

---

## Tech Stack

* **TypeScript**
* **Node.js / Express**
* **MongoDB**
* **Vite** (dev)
* **dotenv** for environment config

---

## Setup

```bash
git clone https://github.com/Melonehdyt/Hytale-Namecheck.git
cd hytale-name-checker
npm install
```

Create a `.env` file:

```env
HYTALE_EMAIL=
HYTALE_PASSWORD=
REDIS_URL=
MONGODB_URI=

```

---

## Run

```bash
npm run dev   # development
npm run build
npm start     # production
```

The server automatically:

* Connects to MongoDB
* Registers API routes
* Serves API + client on the same port
* Falls back to another port if needed

---

## Notes

* Name rules and search logic can be updated in routes
* Availability checks depend on stored/searchable data
* Designed to scale and be extended

---

## License

MIT License — free to use, fork, and modify.

---

Made for the Hytale community ❤️
