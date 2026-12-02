# Deployment (GitHub Pages)
1. On github.com click **New repository**, name it (e.g. `ledgerline`), leave it empty, **Create**.
2. Click **uploading an existing file**. Extract the ZIP and drag the **contents** of the `ledgerline` folder (not the folder itself) so `index.html` sits at the repository root. Include the hidden `.github` folder; if the browser upload skips it, use GitHub Desktop or `git push` instead.
3. Click **Commit changes** on the `main` branch.
4. Go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
5. Open the **Actions** tab; the “Deploy to GitHub Pages” run publishes the site. It runs `npm test` first.
6. Site URL: `https://<your-username>.github.io/<repository-name>/`
7. To update: edit or upload files and commit to `main`; the workflow redeploys.

All asset paths are relative, so the project-subpath URL works. Alternative without Actions: Source = “Deploy from a branch”, branch `main`, folder `/ (root)`.
