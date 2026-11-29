# Bookhome

Bookhome is a house-rental booking web application built with Node.js, Express, MongoDB, EJS, and Tailwind CSS. Guests can browse homes in India, search by location, save favourites, and make demo bookings. Hosts can add homes and manage listings and bookings.

## Features

- Browse homes located in India and search by city or location.
- View property details, nightly prices, and ratings.
- Save favourite homes and manage bookings.
- Host tools for adding, editing, and managing homes.
- Responsive interface styled with Tailwind CSS.
- Demo checkout that simulates a payment without charging money or submitting or storing card details.

> **Demo payment only:** The checkout shows fixed sample values (`4444 4444 4444 4444`, expiry `12/30`, CVV `123`). They are display-only and are not sent to the server. Do not enter real card details; no real payment provider is connected.

## Tech stack

- Node.js and Express
- MongoDB and Mongoose
- EJS templates
- Tailwind CSS
- Express sessions stored in MongoDB

## Requirements

- Node.js and npm
- MongoDB running locally at `mongodb://localhost:27017`

The application uses the `airbnb` database and listens on port `3003`.
For local development, the session secret is generated at startup. Set a strong `SESSION_SECRET` in the deployment environment for stable, secure production sessions.

## Getting started

1. Start MongoDB.
2. Install dependencies:

   ```sh
   npm install
   ```

3. Start the application:

   ```sh
   npm start
   ```

4. Open [http://localhost:3003](http://localhost:3003).

To rebuild/watch Tailwind CSS during development, run this in a separate terminal:

```sh
npm run tailwind
```

## Optional demo data

With MongoDB running, create sample homes, bookings, and demo accounts:

```sh
npm run seed:demo
```

When demo accounts are first created, the script prints their generated passwords in the terminal. Save them if you need to sign in; later runs do not reset or print existing passwords.

## Project structure

```text
controllers/  Express route handlers
models/       Mongoose models
routes/       Express routers
scripts/      Demo data seeder
utils/        Shared utilities
views/        EJS templates and Tailwind source
public/       Static assets and compiled CSS
uploads/      Uploaded home photos
```

## Production note

This project is intended as a local/demo application. Before deploying it, configure the database connection securely for the deployment environment, and integrate a payment provider if real payments are required.
