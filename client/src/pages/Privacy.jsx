import { Link } from "react-router-dom";
import { Logo } from "../components/ui";

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-14 leading-7 text-slate-800 [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_a]:underline">
      <Logo />
      <h1 className="mt-10 mb-6 text-4xl font-semibold">Ordyn privacy policy</h1>
      <p>Ordyn helps teams manage projects, tasks and meetings. This policy explains what happens when you use the hosted app.</p>
      <h2>Your account</h2>
      <p>Google Sign-In provides your name, verified email and Google account identifier. We store these to create and recognize your account. Email registration uses a password hash. We use essential cookies for sessions and authorization, browser storage for your selected workspace and IP-based counters to limit abuse.</p>
      <h2>Google Meet</h2>
      <p>Connecting Meet is optional. We request permission to create and manage conferences created by Ordyn. We use it to create a room and read its meeting link. We store the meeting code, who shared it and an encrypted refresh token so you can start future calls. Google handles the call. Ordyn does not collect audio, video, recordings or transcripts.</p>
      <h2>Who can see your data</h2>
      <p>Workspace members can see your name, email, shared projects, tasks and meeting links. Anyone with a copied link can request entry subject to Google's admission controls. Hosting and database providers process data to operate Ordyn. When enabled, AI features send the requested project brief or task details to Groq. We do not send Google credentials or Meet links to Groq as part of the integration. Avoid putting private information into task text.</p>
      <h2>Google API data</h2>
      <p>Ordyn's use and transfer of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements. We do not sell Google data, use it for advertising or use it to train generalized AI models.</p>
      <h2>Retention and controls</h2>
      <p>Account and workspace records persist until deleted. Shared work can remain when a member leaves. The organizer or an admin can remove a meeting link from Agenda. This does not end the call. Disconnect Google in the meeting panel to delete the stored refresh token and request revocation. You can also <a href="https://myaccount.google.com/connections">revoke access at Google</a>. Signing out alone keeps the connection.</p>
      <h2>Privacy requests</h2>
      <p>For access, correction or deletion requests, contact the developer using the support address on Ordyn's Google consent screen. Include your account email and the request. Never send passwords or tokens.</p>
      <p className="mt-10"><Link to="/">Back to Ordyn</Link></p>
    </main>
  );
}
