export function Credentials({ fresh }: { fresh?: boolean }) {
  return (
    <>
      <label className="label">Username<input name="username" className="input" required autoComplete="username" autoCapitalize="none" spellCheck={false} /></label>
      <label className="label">{fresh ? "New password" : "Password"}<input name="password" type="password" className="input" required minLength={fresh ? 10 : undefined} autoComplete={fresh ? "new-password" : "current-password"} />{fresh && <span className="font-normal text-soft">At least 10 characters.</span>}</label>
    </>
  );
}
