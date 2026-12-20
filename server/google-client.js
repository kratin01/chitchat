// Public Google Identity Services web client. Only authorized origins can use it.
export const googleClientId = () => (process.env.GOOGLE_CLIENT_ID ?? "860552564029-fpdcjatb1thmes05eigmc4kg7m9pcdc5.apps.googleusercontent.com").trim();
