# Chrome Web Store API workflow

`scripts/cws-publish.mjs` talks to the Chrome Web Store API v2. It
authenticates through gcloud service-account impersonation, so no key file
exists on disk or in the repository.

## One-time setup

1. A Google Cloud project with the Chrome Web Store API enabled and a service
   account with no project roles.
2. The publisher's Google account holds
   `roles/iam.serviceAccountTokenCreator` on that service account.
3. The service account email is added under **Account → Service accounts** in
   the Chrome Web Store Developer Dashboard. A publisher accepts only one.
4. A local config outside the repository, `~/.config/tagwarden/cws.json`:

   ```json
   {
     "gcloudAccount": "publisher@example.com",
     "serviceAccount": "name@project.iam.gserviceaccount.com",
     "publisherId": "from Developer Dashboard → Publisher → Settings",
     "itemId": "32-character extension ID from the Package tab"
   }
   ```

## Release

```bash
npm run build:chrome && bash scripts/package-release.sh
node scripts/cws-publish.mjs --status    # read current state
node scripts/cws-publish.mjs --upload    # upload dist/tagwarden-chrome-<version>.zip
node scripts/cws-publish.mjs --publish   # submit the draft for review
```

The API cannot create a new item or edit the Store listing and Privacy tabs.
Change those in the Developer Dashboard.
