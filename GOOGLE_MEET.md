# One-click Google Meet

1. In [Google Cloud](https://console.cloud.google.com/apis/library/meet.googleapis.com), select a project and enable the Google Meet REST API.
2. Configure Google Auth Platform branding and audience. For an external app in testing, add organizers as test users. Under Data Access add only `https://www.googleapis.com/auth/meetings.space.created`. Review [sensitive scope verification](https://developers.google.com/workspace/meet/api/guides/authenticate-authorize) before public release.
3. Create a [Web application OAuth client](https://console.cloud.google.com/auth/clients). Add the exact authorized redirect URI for each environment you use.

| Environment | Redirect URI |
| --- | --- |
| Running temporary demo | `http://localhost:5197/google/callback` |
| Default npm run dev | `http://localhost:5173/google/callback` |
| Production example | `https://your-domain.com/google/callback` |

4. Generate a private encryption key once per environment.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

5. Set these variables in the project root .env or server hosting settings. Keep existing settings. CLIENT_URL must match the website origin exactly, without a trailing slash. The running temporary demo already sets CLIENT_URL and loads the three Google values once when saved. Refresh the page. For regular development restart the API, or redeploy in production.

```dotenv
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_TOKEN_KEY=
```

Keep secrets out of chat, Git, screenshots and browser variables. Use the generated 64 hex characters for GOOGLE_TOKEN_KEY. Keep it stable so existing grants remain readable.

6. Open a project and choose **Meet → Connect Google & create**. Approve access. Ordyn returns to the board and shares a Join button. Check with another workspace member on the dashboard or same board within seven seconds in a foreground tab. Multiple meetings appear under Join with a count. Google controls admission.

Remove the pinned link from Agenda before starting another call. Removing it leaves the call running. The organizer's encrypted refresh token persists across logout. Choose **Disconnect Google** in the meeting panel to remove it and request revocation. If Google revocation fails, remove access in [Google Account](https://myaccount.google.com/connections).

See [Google OAuth](https://developers.google.com/identity/protocols/oauth2/web-server) and [Meet space creation](https://developers.google.com/workspace/meet/api/reference/rest/v2/spaces/create).
