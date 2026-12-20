# ChitChat

[Open ChitChat](https://chitchat-g8ts.onrender.com/) for one-to-one messages, online status, typing indicators and read receipts.

![A sample conversation between two fictional accounts](./docs/messages.png)

## Sign in

Use a username and password or continue with Google. First-time Google visitors choose a display name and a unique handle before the app creates an account. Sharing a Google photo is optional.

If you already have a ChitChat account, sign in with your password first. Select your profile at the bottom of the inbox, then **Connect Google account**. This keeps your account ID and conversation history. ChitChat never merges accounts by name or email.

The profile picker offers 12 built-in characters. Older accounts get a stable local avatar. A failed photo request falls back to the same illustration.

## Messaging

- Filter by unread or online, or search by name or username. Press Enter to open the first match.
- Use Enter to send on desktop and Shift+Enter for a new line. On mobile the send arrow sends the message.
- Drafts stay in memory while switching conversations. A single check means the server saved the message. A double check means the other account opened the conversation.
- Open older messages in batches of 50. Dark mode and sound preferences are stored on this device.

## Local development

Use Node.js 22 and an isolated MongoDB database. Set `MONGO_URI`, a unique `JWT_SECRET` and optionally `PORT` in an untracked root `.env`. Run `npm ci` and `npm start` from the root. The install step builds the Vite client. The default server is [localhost:5000](http://localhost:5000).

For a separate hot-reloading client use `npm run dev --prefix client` and set `DEV_API_TARGET` if the backend uses another port. The client proxies API calls and Socket.IO to the server.

## Google Identity Services

The production web client ID is public. Override it with `GOOGLE_CLIENT_ID` or set the variable to an empty value to turn off Google sign-in. Never provide a client secret in frontend code. Only the production origin is enabled by default. For another deployment or development, configure your own Google web client, allow its exact JavaScript origin and build with `VITE_GOOGLE_LOCAL=true`. The popup flow requires no redirect route.

The backend verifies ID token signatures, issuer, expiry and audience with Google's Node library. It checks the browser challenge and verified email, then matches the Google subject. The app uses an HttpOnly cookie for its own session.

## Checks

Run `npm test` for profile and sign-in behavior with simulated verified identities, `npm run lint --prefix client` for lint and `npm run build --prefix client` for the frontend. Test the provider popup on an approved HTTPS origin.

The stack uses React, React Router, Socket.IO, Express and MongoDB with Mongoose. The public health route is `/api/health`.
