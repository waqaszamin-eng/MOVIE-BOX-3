# MOVIE BOX 3

A simple black-and-red movie library website with an admin upload panel, movie posters, categories, search, and in-browser video playback.

## Run locally
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Set a strong `ADMIN_PASSWORD` environment variable, then run `npm start`.
4. Open `http://localhost:3000`.

## Deploy online (Render)
1. Create a Render Web Service from this GitHub repository.
2. Build command: `npm install`
3. Start command: `npm start`
4. Set `ADMIN_PASSWORD` to a strong private password.
5. Attach a persistent disk mounted at `/var/data`.
6. Set `UPLOAD_DIR=/var/data/uploads` and `DATA_DIR=/var/data/data`.

The persistent disk stores uploaded videos and the movie catalogue. Hosting providers may impose upload-size, bandwidth, and storage limits.

Only upload or distribute films you own or have permission to share. Respect copyright and local laws.
