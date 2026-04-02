export function FirebaseSetupScreen() {
  return (
    <div className="screen screen-narrow firebase-setup-screen">
      <h1 className="screen-title">Firebase not configured</h1>
      <p className="screen-lead">
        The app needs your Firebase web app keys to run. Create a{" "}
        <code className="inline-code">.env</code> file in the project root (copy{" "}
        <code className="inline-code">.env.example</code>) and paste the values
        from Firebase Console → Project settings → Your apps → Web app.
      </p>
      <p className="muted">
        At minimum, set <code className="inline-code">VITE_FIREBASE_API_KEY</code>{" "}
        and <code className="inline-code">VITE_FIREBASE_PROJECT_ID</code>, plus
        the other variables from the example. Then restart the dev server (
        <code className="inline-code">npm run dev</code>).
      </p>
    </div>
  );
}
