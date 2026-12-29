import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/layout/legal-page";
import { siteConfig } from "@/content/site";

export const metadata: Metadata = {
  title: "Delete your account",
  description:
    "How to delete your Kotek account and everything in it, from the app or by email.",
};

const email = siteConfig.email;

/** Google Play asks for this page's address: a way to delete an account that doesn't need the app. */
export default function DeleteAccountPage() {
  return (
    <LegalPage
      eyebrow="Help"
      title="Delete your account"
      updated="29 December 2026"
      summary={
        <p>
          You can delete your {siteConfig.name} account in the app, on iPhone,
          iPad or Android. It happens straight away and can&rsquo;t be undone.
        </p>
      }
    >
      <h2 id="app">In the app</h2>
      <ol>
        <li>
          Open {siteConfig.name}, then <strong>Settings</strong>.
        </li>
        <li>
          Choose <strong>Account</strong>.
        </li>
        <li>
          Choose <strong>Delete account</strong> and confirm. If you use Apple to
          sign in, Apple asks you to confirm too.
        </li>
      </ol>

      <h2 id="guest">If you play as a guest</h2>
      <p>
        On Android, the steps above work for guests too. On iPhone and iPad, sign
        in first, in <strong>Settings &rsaquo; Account</strong>: your guest data
        moves into that account, and you can then delete it all. If that Apple
        account already has a {siteConfig.name} account, the guest data can&rsquo;t
        move, so delete your gangsa and kotekan in the app first.
      </p>
      <p>
        Do this before you remove the app. A guest account has no name or email,
        so afterwards we can&rsquo;t tell which one was yours.
      </p>

      <h2 id="without-app">Without the app</h2>
      <p>
        Email <a href={`mailto:${email}?subject=Delete%20my%20account`}>{email}</a>{" "}
        from the address you sign in with, or use the{" "}
        <Link href="/support">support form</Link> and choose &ldquo;Privacy or data
        request&rdquo;. If you sign in with Apple, we don&rsquo;t have your email
        address, so tell us the name on your profile and the names of your gangsa.
        We may ask a question to make sure the account is yours, and we delete it
        within 30 days.
      </p>

      <h2 id="what">What is deleted</h2>
      <ul>
        <li>your profile and your sign-in;</li>
        <li>your gangsa, with their photos, bilah sounds and sensor setup;</li>
        <li>the kotekan you made, and links to them;</li>
        <li>your practice history and records.</li>
      </ul>
      <p>
        Copies of a kotekan that other players added from your link stay with
        them, without your name. Deleted data may remain in our provider&rsquo;s
        backups for a short time.
      </p>

      <h2 id="part">Only part of it</h2>
      <p>
        You can keep your account and delete a single gangsa in{" "}
        <strong>Settings</strong>, or a kotekan you made where you choose what to
        play. For anything else, write to us as above. Our{" "}
        <Link href="/privacy">Privacy Policy</Link> says what we keep and why.
      </p>
    </LegalPage>
  );
}
