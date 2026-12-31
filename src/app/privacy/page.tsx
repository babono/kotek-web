import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/layout/legal-page";
import { siteConfig } from "@/content/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What the Kotek app and website keep about you, why, who can see it, and how to delete it.",
};

const email = siteConfig.email;

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      updated="31 December 2026"
      summary={
        <>
          <p className="font-semibold text-foreground">The short version</p>
          <ul>
            <li>
              Kotek keeps your gangsa, its photo and recorded sounds, the kotekan
              you make and your practice history{" "}
              <strong>on our server</strong>, so they can follow you to another
              device. This also happens when you play as a guest.
            </li>
            <li>
              <strong>Only you can see them.</strong> The one exception is a
              kotekan you choose to share by link.
            </li>
            <li>
              There are no ads, no analytics and no tracking, and we never sell
              your data. Voice commands are understood on your device.
            </li>
            <li>
              You can{" "}
              <Link href="/delete-account" className="font-medium text-accent underline underline-offset-2">
                delete your account and everything in it
              </Link>{" "}
              at any time.
            </li>
            <li>
              On this website, we only keep what you choose to send us through
              the feedback wall, the support form or the photobooth.
            </li>
          </ul>
        </>
      }
    >
      <p>
        This policy explains how {siteConfig.name} (&ldquo;we&rdquo;,
        &ldquo;us&rdquo;) handles information when you use the {siteConfig.name}{" "}
        app for iPhone, iPad and Android (the &ldquo;App&rdquo;) and the website at{" "}
        <a href={siteConfig.url}>{siteConfig.url.replace("https://", "")}</a> (the
        &ldquo;Website&rdquo;). {siteConfig.name} is made by a small team at the
        Apple Developer Academy Bali.
      </p>

      <h2 id="app">The App</h2>

      <h3>Your account</h3>
      <p>You can use the App as a guest or sign in.</p>
      <ul>
        <li>
          <strong>As a guest</strong>, you get an account under a random ID, with
          no name or email needed. What you save is still sent to our server
          under that ID, but only the device you started on can open it.
        </li>
        <li>
          <strong>With Apple</strong> (iPhone and iPad), we receive an ID for
          your account and the name you choose to share. We don&rsquo;t ask Apple
          for your email address.
        </li>
        <li>
          <strong>With Google</strong>, we receive an ID for your account, your
          name, your email address and the address of your profile picture. We
          never see your password.
        </li>
      </ul>
      <p>
        On iPhone and iPad you can link both to the same account. We then
        receive what is listed above from each.
      </p>
      <p>
        You can also type a name and pick one of our drawn avatars. We use all of
        this only to sign you in and to show you your own profile.
      </p>

      <h3>What we keep in your account</h3>
      <ul>
        <li>
          <strong>Your gangsa:</strong> its name, its number of bilah, and its
          photo if you add one. The photo is made smaller first, which also
          removes any location stored in it.
        </li>
        <li>
          <strong>Bilah sounds:</strong> the short recordings you make of each
          bilah, if you record them. They can also pick up other sounds in the
          room.
        </li>
        <li>
          <strong>Your sensor controller:</strong> its ID, name, version and
          which sensor sits under which bilah.
        </li>
        <li>
          <strong>Kotekan you make</strong>, or add from a link.
        </li>
        <li>
          <strong>Practice history:</strong> what you played, when, for how long,
          and how well it went.
        </li>
      </ul>
      <p>
        This is there so your gangsa and progress are on every device you sign in
        to. Other players can&rsquo;t see it. The App also keeps a copy on your
        device, along with settings such as tempo and sound.
      </p>

      <h3>Sharing a kotekan</h3>
      <p>
        When you share a kotekan, anyone with the link can see its name,
        description and notes in the App, and add their own copy. The link does
        not show who you are or which gangsa you play. If you delete the kotekan,
        the link stops working, but copies others have already added stay with
        them.
      </p>

      <h3>Permissions the App asks for</h3>
      <ul>
        <li>
          <strong>Microphone:</strong> to record your bilah when you choose to,
          and to hear voice commands when you turn them on. Voice commands are
          understood on your device. That sound is not saved or sent anywhere.
        </li>
        <li>
          <strong>Bluetooth:</strong> to connect to the sensors on your gangsa.
        </li>
        <li>
          <strong>Location, only on Android 11 and older:</strong> those versions
          require it to find Bluetooth devices. The App never uses or keeps your
          location.
        </li>
      </ul>
      <p>
        The App only gets the photo you pick, not the rest of your photos. You can
        turn permissions off at any time in your device&rsquo;s settings. Without
        them, only the features that need them stop working.
      </p>

      <h3>No advertising or tracking</h3>
      <p>
        The App does not contain advertising or analytics, and does not track you
        across other companies&rsquo; apps or websites. On iPhones with Apple
        Intelligence, the overview after a session is written on your device.
      </p>

      <h3>Crash reports</h3>
      <p>
        If you have chosen in your device&rsquo;s settings to share this with app
        developers, Apple or Google may send us crash reports and usage
        statistics. They do not name you, and you can turn this off in your
        device&rsquo;s settings.
      </p>

      <h3>Beta versions</h3>
      <p>
        If you install a beta version through Apple&rsquo;s TestFlight, Apple
        shares some information with us as part of that program, such as your
        name or email used to join, your device model, crash logs, and any
        feedback or screenshots you choose to send through TestFlight. This is
        handled under{" "}
        <a
          href="https://www.apple.com/legal/privacy/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Apple&rsquo;s privacy policy
        </a>
        , and we use it only to improve the beta. Google does the same for test
        versions from Google Play, under{" "}
        <a
          href="https://policies.google.com/privacy"
          target="_blank"
          rel="noopener noreferrer"
        >
          Google&rsquo;s privacy policy
        </a>
        .
      </p>

      <h2 id="website">The Website</h2>

      <h3>Feedback wall</h3>
      <p>
        When you post on the{" "}
        <Link href="/feedback">feedback wall</Link>, we store the note and the
        name you enter (if any). Notes are <strong>public</strong> and shown to
        other visitors, so please don&rsquo;t include anything personal.
      </p>

      <h3>Support form</h3>
      <p>
        When you use the <Link href="/support">support form</Link> or email us,
        we receive your email address, your message and any optional details
        you give us, such as your name and device model. We use this only to
        answer you and to fix the problem you report.
      </p>

      <h3>Photobooth</h3>
      <p>
        Photos taken in our photobooth stay in the browser of the device they
        were taken on. If you ask for one by QR code, we upload that photo and
        its short video to a private page that anyone with the link can open. It
        closes after one hour, and the files are deleted within about a day.
      </p>

      <h3>Technical data</h3>
      <p>
        Like any website, our hosting provider processes your IP address and
        basic request information to deliver pages and protect the site. We
        also use your IP address briefly, in memory, to stop the same visitor
        submitting forms many times in a row. The Website does not use
        analytics, advertising cookies or tracking pixels.
      </p>

      <h2 id="processors">Who we share data with</h2>
      <p>
        We do not sell or rent personal data, and we do not share it for
        advertising. These service providers store or process it on our behalf,
        and their servers may be in another country than yours:
      </p>
      <ul>
        <li>
          <strong>Supabase</strong>, which runs the server your App account and
          everything in it is stored on.
        </li>
        <li>
          <strong>Apple and Google</strong>, when you sign in with them.
        </li>
        <li>
          <strong>Notion</strong>, where feedback notes and support messages are
          stored.
        </li>
        <li>
          <strong>Vercel</strong>, which serves the Website and holds shared
          photobooth photos.
        </li>
      </ul>
      <p>
        We may also disclose information if required by law.
      </p>

      <h2 id="retention">How long we keep it</h2>
      <p>
        What is in your App account stays until you delete it. You can delete a
        single gangsa or kotekan in the App, or{" "}
        <Link href="/delete-account">your whole account</Link>. Deleting the App
        from your device does not delete your account. Deleted data may remain in
        our provider&rsquo;s backups for a short time.
      </p>
      <p>
        Support messages are kept for as long as we need them to help you, and
        deleted within 24 months of the conversation ending. Feedback notes stay
        on the wall until we remove them or you ask us to. You can ask us to
        delete anything you have sent at any time.
      </p>

      <h2 id="rights">Your choices and rights</h2>
      <p>
        Depending on where you live, you may have the right to access, correct,
        or delete personal data we hold about you, or to object to how we use
        it. You can see and change most of it in the App. For anything else,{" "}
        <Link href="/support">contact us</Link> and choose &ldquo;Privacy or data
        request&rdquo;, or email <a href={`mailto:${email}`}>{email}</a>.
      </p>

      <h2 id="children">Children</h2>
      <p>
        Learners of all ages can play as a guest, without giving a name or an
        email address. Signing in and the Website&rsquo;s forms are not meant for
        children under 13 without a parent&rsquo;s help. If you believe a child
        has sent us personal information, let us know and we will delete it.
      </p>

      <h2 id="changes">Changes to this policy</h2>
      <p>
        If we change how the App or Website handles data, we will update this
        page and the date at the top. If the App is going to collect a new
        kind of data, we will say so in the App before it happens.
      </p>

      <h2 id="contact">Contact</h2>
      <p>
        Questions about privacy? Use the <Link href="/support">support form</Link>{" "}
        or email <a href={`mailto:${email}`}>{email}</a>.
      </p>
    </LegalPage>
  );
}
