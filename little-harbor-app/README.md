# Little Harbor

A small, deployable full-stack family check-in app. Families create a shared space, pass around an eight-character code, choose Parent or Child, and answer a rotating daily prompt. Check-ins can be shared or kept private to the browser profile that submitted them.

## Run locally

Requires Node.js 20+ and npm. The `better-sqlite3` module may need build tools on unsupported platforms.

```sh
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). SQLite data is stored in `family.sqlite` by default. Set `DB_PATH` to change the database location.

## Deploy to Render

1. Push this folder to a Git repository.
2. In Render, create a Blueprint from the repository and select this folder as the root directory if the app is in a subfolder.
3. Render reads `render.yaml`, builds the Docker image, and mounts a persistent disk at `/var/data` for the SQLite database.

You can also deploy the included Dockerfile on another container platform. Set `DB_PATH` to a durable mounted volume and expose the configured `PORT`.

## What’s included

- Responsive front end served by the Node backend.
- JSON API for daily prompts, family spaces, and check-ins.
- SQLite persistence on a mounted disk.
- A share toggle; unshared check-ins are filtered to the submitting browser profile.
- No external account or analytics service.

## Privacy and safety

The family code acts as the space’s access key. Anyone with the code can submit shared check-ins, so share it only with the intended family. Unshared entries are filtered using a browser profile token; this starter does not provide verified accounts, encryption at rest, or strong private-entry access control. Do not use it for highly sensitive information without adding those protections. Little Harbor supports family conversation and is not therapy or crisis care. An adult should help a child find trusted support when a check-in raises concern.

