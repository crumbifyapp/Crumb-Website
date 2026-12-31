import type { Metadata } from "next";
import { LegalShell } from "@/components/legal/LegalShell";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  path: "/privacy",
  title: "Privacy Policy - Crumbify",
  description: "How Crumbify handles your data. GDPR compliant.",
});

const headingStyle: React.CSSProperties = {
  fontSize: 20,
  fontWeight: 700,
  color: "var(--color-crumb-text)",
  marginBottom: 12,
  marginTop: 0,
  lineHeight: 1.3,
  letterSpacing: 0,
};

const bodyStyle: React.CSSProperties = {
  color: "var(--color-crumb-text-soft)",
  fontSize: 16,
  lineHeight: 1.65,
  marginBottom: 12,
};

const listStyle: React.CSSProperties = {
  paddingLeft: 20,
  marginTop: 8,
  marginBottom: 0,
  display: "flex",
  flexDirection: "column" as const,
  gap: 8,
};

const strongStyle: React.CSSProperties = {
  color: "var(--color-crumb-text)",
  fontWeight: 700,
};

const linkStyle: React.CSSProperties = {
  color: "var(--color-crumb-teal)",
  textDecoration: "underline",
  textUnderlineOffset: 3,
};

const sectionStyle: React.CSSProperties = {
  marginBottom: 32,
};

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" updated="31 December 2026">
      <section style={sectionStyle}>
        <h2 style={headingStyle}>1. Introduction</h2>
        <p style={bodyStyle}>
          Crumbify (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;) is committed to protecting your privacy.
          This Privacy Policy explains how we collect, use, and safeguard your
          information when you use our mobile application (&quot;the App&quot;) and website
          at crumbify.co.uk (&quot;the Site&quot;). Crumbify is operated by Crumbify LTD, a
          company registered in England and Wales (company number 17288992), registered
          office 60 Millmead Business Centre, Millmead Road, London, United Kingdom,
          N17 9QU. Crumbify LTD is the data controller for personal data processed
          through the Crumbify app and this website.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>2. Information We Collect</h2>
        <p style={{ ...bodyStyle, marginBottom: 8 }}>When you use Crumbify, we may collect:</p>
        <ul style={listStyle}>
          <li>
            <span style={strongStyle}>Account information:</span>{" "}
            Name, email address, and username when you create an account via
            Apple Sign In, Google Sign In, or email OTP, plus a profile photo if
            you choose to upload one. Signing in
            with Apple or Google shares your name and email address with us so we
            can create your account; it does not give us access to anything else
            in your Apple or Google account.
          </li>
          <li>
            <span style={strongStyle}>Date of birth:</span>{" "}
            Your month and year of birth, collected at sign-up to confirm you are
            old enough to use Crumbify and to set private defaults for under 18s.
            Other users cannot see it: it is never shown on your profile or shared
            with other users or advertisers. If your account was created before
            we started asking, we did not ask you; we recorded January 2000 as a
            placeholder, and you can contact us to correct it.
          </li>
          <li>
            <span style={strongStyle}>Restaurants you add:</span>{" "}
            When you share a TikTok or Instagram post into Crumbify, paste in a
            Google Maps list link, or search and add a place manually, we resolve
            the shared link to a restaurant and store that restaurant, your
            Visited and Saved status, and any score or note you attach. For a
            TikTok share, we read the caption via TikTok&apos;s public oEmbed
            service, and TikTok photo posts may be fetched from TikTok&apos;s embed
            pages; if a caption does not identify a place, the post&apos;s images
            are run through Google Vision text detection instead. For an Instagram
            share, the caption is extracted by our processor, Supadata. We store
            only the source (TikTok, Instagram, or Google Maps), the link you
            shared, the resolved restaurant, and the import status; we never store
            the caption text or the text read from an image. Crumbify does not
            connect to delivery-platform accounts or APIs, and it does not read
            your order history from screenshots.
          </li>
          <li>
            <span style={strongStyle}>Reviews and private notes:</span>{" "}
            Scores out of 10 and personal notes you write about places you have
            been to.
          </li>
          <li>
            <span style={strongStyle}>Profile photo:</span>{" "}
            If you upload an avatar, it is resized and re-encoded before upload
            and normally scanned by Google Vision SafeSearch to detect
            inappropriate content before being stored (see Content Moderation
            below).
          </li>
          <li>
            <span style={strongStyle}>Posts and photos:</span>{" "}
            When you post about a place to your profile wall or the Home feed,
            with an optional photo, we store it and normally run automated safety
            screening (Google Vision SafeSearch) before it is shown to others
            (see Content Moderation below). You
            can also choose, post by post, to share it to the public Trending
            tab as well.
          </li>
          <li>
            <span style={strongStyle}>Social activity:</span>{" "}
            Reactions and comments on posts, friend connections and requests,
            groups you create or join and their shared lists, photos, comments,
            and reactions, and leaderboard participation.
          </li>
          <li>
            <span style={strongStyle}>Contacts you choose to match:</span>{" "}
            If you use the optional find-friends step, and only with your
            permission, we read the phone numbers and email addresses in your
            device contacts; we never read names or photos. Each value is
            converted to a one-way SHA-256 hash on your device before anything
            leaves it, and only those hashes (up to 2000 at a time) are sent to
            check for matching Crumbify accounts. The hashes from your contacts
            are used only for that check and are not stored; we keep only a
            record that a check happened (your account and the time) to limit
            how often it can run. Up to 200 matches are returned, and blocked
            users are excluded. So that other people can find you, a one-way
            hash of your own sign-up email is kept while your account exists.
            This step is optional and can be skipped.
          </li>
          <li>
            <span style={strongStyle}>Location:</span>{" "}
            With your permission, we read your device location while you use the
            App, to show the Discover map and to find places near you. When you
            search for places, browse the map or start a Group Pick, the App can
            send a position to our server: your device location, or the spot or
            place you are looking at. It can be as exact as your device reports
            it. Our server passes it on to Google Places to run the
            search. We do not store that position with your account. A Group Pick saves the places it offers and who started it.
            Your group can see those places, which may be near where you were.
            Others can learn a rough or exact place too. Your phone&apos;s own map
            and address services (Apple or Google) can get your position, to show
            the map and to turn a position into a town or city. Our ad and usage
            services work out your rough area from the internet address, and
            Google may use it to choose ads. The places returned by a
            stored search can still show roughly where you looked (see Searches
            below). Our server may keep Google&apos;s list of places for a map
            area, with nothing that says who asked. Your town or city and country
            can be saved on your profile. The last location fix is cached on your
            device for up to 7 days. The App asks for this permission when it needs
            it, for example during sign up, on Home or for a Group Pick. You can say
            no and still use the App.
          </li>
          <li>
            <span style={strongStyle}>Searches:</span>{" "}
            When you search for places in Discover with a position, or the App looks
            up similar places, we store the search with your account ID: the
            search text (what you typed, or the words the App searched for, such
            as a cuisine), the places returned, how they were ordered, and the
            date and time. We use this to compare ways of finding and ordering
            results, so we can improve search. A daily clean up deletes each of
            these records once it is more than 31 days old, and deleting your
            account removes them.
          </li>
          <li>
            <span style={strongStyle}>Advertising identifiers:</span>{" "}
            We show ads via Google AdMob and, with your consent, use your device
            advertising identifier to personalise them. You can decline via the
            in-app consent prompt and, on iOS, the App Tracking Transparency prompt.
          </li>
          <li>
            <span style={strongStyle}>Usage analytics:</span>{" "}
            Device and usage analytics about screens visited and features used in
            the App, collected via PostHog against a pseudonymous account ID
            only (no names, emails, or review content), and EU-hosted. When an
            event arrives, PostHog works out your rough area from the internet
            address, such as country, city, postcode area and a rough point on the
            map. The address itself is not kept. The
            website separately collects anonymous performance metrics via
            Vercel Speed Insights.
          </li>
          <li>
            <span style={strongStyle}>Push notifications:</span>{" "}
            If you enable notifications, we store a push token on your profile
            so we can deliver them. Notifications can include first-party
            content such as a friend&apos;s display name, a group name, or a
            place name. Turning notifications off removes the stored token.
          </li>
          <li>
            <span style={strongStyle}>Founding-member checkout:</span>{" "}
            If you buy a founding-member place through the website, Stripe
            processes the payment and we store your email address to grant the
            tier to your account. We never see or store your card details.
          </li>
          <li>
            <span style={strongStyle}>Referral and invite link visits:</span>{" "}
            See section 9 below.
          </li>
        </ul>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>3. What We Do NOT Collect</h2>
        <ul style={listStyle}>
          <li>We never access, store, or see your delivery-platform or other third-party account passwords.</li>
          <li>We do not connect to delivery-platform accounts or APIs, and we do not read order history from screenshots. Places are added by sharing a TikTok or Instagram post into the app, pasting a Google Maps list link, or manual search.</li>
          <li>We never upload your contacts&apos; names, photos, or readable phone numbers or email addresses; contact matching uses one-way hashes computed on your phone.</li>
          <li>We never share your personal data with third parties for their own marketing purposes.</li>
          <li>We do not sell your data to advertisers or data brokers.</li>
          <li>We do not track or display what you spend on food - Crumbify&apos;s stats are counts and percentages only. (Subscription pricing is shown at purchase, as any store requires.)</li>
        </ul>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>4. How We Use Your Information</h2>
        <ul style={listStyle}>
          <li>Run the Home feed: showing friends&apos; posts, reactions, comments, and leaderboards, plus the public Trending tab for posts you choose to share there.</li>
          <li>Power Discover: the map, nearby places, and taste-matched recommendations.</li>
          <li>Maintain your Reviews history: your Visited and Saved lists, scores, and private notes.</li>
          <li>Enable Social features: friends, groups, shared lists, and shared photos.</li>
          <li>Run your Profile wall: posts, achievements, and tiers, and the monthly Challenge.</li>
          <li>Moderate uploaded content (avatars, post photos) for safety.</li>
          <li>Process reports submitted by users about inappropriate content or behaviour.</li>
          <li>Show ads to free-tier users via Google AdMob, personalised only if you consent (see the Advertising section).</li>
          <li>Grant and manage Crumbify Premium and founding-member access.</li>
          <li>Measure creator links and credit invite links (see section 9).</li>
          <li>Improve and maintain the App and Site.</li>
        </ul>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>5. Data Storage and Security</h2>
        <p style={bodyStyle}>
          Cloud data is stored with our cloud database provider, using row-level
          security (RLS) policies that enforce per-user data isolation. All API
          communication uses HTTPS with TLS.
        </p>
        <ul style={listStyle}>
          <li>Auth tokens are stored on-device only using secure storage.</li>
          <li>Passwords are never stored - authentication uses Apple/Google Sign In or email OTP.</li>
          <li>
            Every photo you upload (avatars, post photos, group photos, review
            photos, collection covers) is resized and re-encoded before upload,
            which removes embedded photo metadata such as location tags.
          </li>
          <li>
            Avatars and feed-post photos are stored at public links, meaning
            anyone with the link can view the image. Group photos and private
            review photos are private and served through short-lived signed
            links. Collection covers are stored privately and shown according to
            the collection&apos;s visibility.
          </li>
          <li>Avatar and post-photo moderation logs are automatically deleted after 30 days.</li>
          <li>
            Account deletion removes your cloud data as described on our{" "}
            <a href="/delete-account" style={linkStyle}>
              delete-account page
            </a>
            .
          </li>
        </ul>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>6. Third-Party Services</h2>
        <ul style={listStyle}>
          <li>
            <span style={strongStyle}>Supabase:</span>{" "}
            Provides the database, authentication, and storage for the App and website.
          </li>
          <li>
            <span style={strongStyle}>Google Places:</span>{" "}
            Used to search for and fetch restaurant details (photos, ratings, addresses) when you add a place or use Discover. It receives the search text and, when there is one, a position.
          </li>
          <li>
            <span style={strongStyle}>Google Vision API:</span>{" "}
            SafeSearch moderation for uploaded avatar images and post photos, and text detection used as a fallback over a shared TikTok post&apos;s thumbnail or slide images when its caption does not identify a place. Instagram posts are never sent to Google Vision.
          </li>
          <li>
            <span style={strongStyle}>TikTok:</span>{" "}
            When you share a TikTok post into Crumbify, we read the caption via TikTok&apos;s public oEmbed service, and photo posts may be fetched from TikTok&apos;s embed pages, solely to resolve the place you shared.
          </li>
          <li>
            <span style={strongStyle}>Supadata:</span>{" "}
            A third-party processor we use to extract the caption from an Instagram post you share, solely to resolve the place you shared.
          </li>
          <li>
            <span style={strongStyle}>Resend:</span>{" "}
            Sends our transactional emails: sign-in codes, founding-member verification codes, and trial-ending reminders. We do not send marketing email, other than the single launch notification waitlist members signed up for.
          </li>
          <li>
            <span style={strongStyle}>Expo:</span>{" "}
            Delivers push notifications using the token stored on your profile while notifications are enabled.
          </li>
          <li>
            <span style={strongStyle}>PostHog:</span>{" "}
            Product analytics, EU-hosted, keyed to a pseudonymous account ID only, never your name, email, or review content.
          </li>
          <li>
            <span style={strongStyle}>RevenueCat:</span>{" "}
            Manages Crumbify Premium subscriptions. Receives an anonymous account ID only, never your email, name, or advertising identifiers.
          </li>
          <li>
            <span style={strongStyle}>Google AdMob:</span>{" "}
            Displays ads to free-tier users. Shows the Google consent (UMP) prompt and, on iOS, the App Tracking Transparency prompt; ads are non-personalised unless both consents are given, and you can decline and still use the App. Premium users see no Google ads.
          </li>
          <li>
            <span style={strongStyle}>Stripe:</span>{" "}
            Processes founding-member payments on the website only. We never see or store your card details.
          </li>
          <li>
            <span style={strongStyle}>Sentry:</span>{" "}
            Error monitoring for the App and website, EU-hosted, to help us find and fix bugs. Configured to send no personal details, with automatic redaction of emails and tokens; the user reference attached is your account ID only. Sentry session replay records a masked visual replay of the screens, taps, and navigation in your session. It records every session in which an error occurs and one in ten other sessions. All text, images, and vector graphics are masked on your device before the recording leaves it, so the replay never contains what you typed or looked at. We use replays to reproduce crashes and bugs. Sentry is EU-hosted and keeps replays for 90 days, then deletes them.
          </li>
          <li>
            <span style={strongStyle}>Vercel:</span>{" "}
            Hosts the website and collects anonymous performance metrics via Speed Insights.
          </li>
        </ul>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>7. Social Features and Visibility</h2>
        <p style={{ ...bodyStyle, marginBottom: 8 }}>Crumbify includes social features with the following visibility controls:</p>
        <ul style={listStyle}>
          <li>You can set your profile to private. A private profile still appears in search and on leaderboards, where anyone signed in can see your name, username, photo, bio, friend and Visited counts and rank, and send you a friend request. Your posts, reviews, achievements, lists and map are visible only to friends you accept.</li>
          <li>If you are under 18, your profile starts as private. You can make it public in your privacy settings, and the app asks you to confirm first.</li>
          <li>If you are under 18, you do not appear in &quot;People who eat like you&quot; suggestions or contact matches for people who are not already your friends.</li>
          <li>You can choose who can comment on your posts: everyone or friends only. For under 18s the default is friends only.</li>
          <li>Friend requests require mutual acceptance.</li>
          <li>You can block or report any user. Blocked users cannot see your profile or send requests.</li>
          <li>Group membership and shared group content are visible to other group members only.</li>
          <li>A post you make goes to your Home feed by default, where friends see it in the Friends tab. You can choose, per post, to also share it to the public Trending tab, where it is visible to any signed-in Crumbify user.</li>
          <li>You can unfriend, leave groups, or delete your account at any time.</li>
        </ul>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>8. Content Moderation</h2>
        <p style={bodyStyle}>
          We run automated SafeSearch screening (Google Vision) on uploaded
          avatars and post photos and reject images it flags as adult, violent,
          or racy. Automated screening is not perfect and may occasionally be
          unavailable, so you can also report any content or user in the app;
          reports are reviewed and actioned. Moderation logs are retained for 30
          days, then automatically deleted.
        </p>
        <p style={bodyStyle}>
          If we permanently ban an account for abuse, we keep one-way SHA-256 hashes of that account&apos;s email
          address and device identifier for as long as the ban stands, and a hash of the IP address used
          at the time of the ban for 30 days, so the same person cannot immediately re-register. The raw email address,
          device identifier and IP address are not stored for this purpose, and all of these hashes are deleted
          when a ban is lifted.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>9. Referral and Invite Links</h2>
        <p style={bodyStyle}>
          Some creators share tracking links in the form crumbify.co.uk/referral?code=CODE.
          When someone visits such a link, we record the referral code and the visitor&apos;s
          device platform (iOS, Android, or other), store a salted SHA-256 hash of the
          visitor&apos;s IP address, and redirect them to the relevant app store. The raw
          IP address is never stored, only the hash, and only one record is kept per unique
          visitor per code. We use this solely for creator links, to measure how many people
          a creator&apos;s link brings in, on the basis of our legitimate interest in
          measuring marketing effectiveness.
        </p>
        <p style={bodyStyle}>
          Crumbify users can also share an invite link in the form
          crumbify.co.uk/ref?u=USERNAME. When someone opens one on this website, we record
          the username in the link, the kind of device, the time, and a scrambled code made
          from the internet address. If someone joins within 24 hours using the same
          internet connection, we may show them the username and photo of the person whose
          link it was and ask whether that person invited them. If they say yes, we link
          the two accounts and the inviter may get a reward. We do this on the basis of our
          legitimate interest in crediting invites. The internet address itself is never
          stored.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>10. Cookies on This Site</h2>
        <p style={bodyStyle}>
          The website at crumbify.co.uk uses one essential cookie: a login session
          cookie for the admin area, valid for one hour and never set for
          ordinary visitors. We also use cookieless Vercel Speed Insights for
          performance metrics and the salted IP hash described in section 9 for
          referral and invite links. We do not use any advertising or tracking
          cookies on the website, and we do not send marketing email, other
          than the single launch notification waitlist members signed up for.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>11. Advertising</h2>
        <p style={bodyStyle}>
          Free-tier users see ads via Google AdMob: banners on the Home and
          Social tabs, native ads in the Discover scroll, and an occasional
          full-screen ad in the collections story viewer. We show the Google
          consent (UMP) prompt and, on iOS, the App Tracking Transparency
          prompt; ads are non-personalised unless you give both consents, and
          you can decline and still use the App. If you are under 18, or we do
          not yet know your age, ads are always non-personalised, and we tell Google AdMob to treat
          your ad requests as coming from someone under the age of consent. We
          never share your date of birth itself. Crumbify
          Premium removes all Google ads.
        </p>
        <p style={bodyStyle}>
          Separately, clearly labelled &quot;Sponsored&quot; restaurant cards may appear
          in the App. These are not personalised; they are chosen by simple
          rotation from a campaign list rather than from your data, carry a
          &quot;Sponsored&quot; label, and involve no per-user tracking. They appear
          for everyone, about half as often for Crumbify Premium members.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>12. GDPR and Your Rights</h2>
        <p style={{ ...bodyStyle, marginBottom: 8 }}>
          We rely on different legal bases depending on the processing: your
          contract with us to provide the App, your consent for optional
          features such as contacts matching, location, and personalised ads,
          and our legitimate interests for security, moderation, measuring
          marketing effectiveness, crediting invites, improving search, and
          understanding how the App is used and fixing it. Under GDPR and UK data protection law, you
          have the right to:
        </p>
        <ul style={listStyle}>
          <li>Access all data we hold about you.</li>
          <li>Request correction of inaccurate data.</li>
          <li>
            Ask us to delete your account and its data. Some records are kept, as
            our{" "}
            <a href="/delete-account" style={linkStyle}>
              delete account page
            </a>{" "}
            says.
          </li>
          <li>Object to processing of your data.</li>
          <li>Withdraw consent for optional data collection at any time.</li>
          <li>Request that we restrict processing of your data in certain circumstances.</li>
          <li>Receive a copy of your data in a portable, machine-readable format (the in-app export described below).</li>
        </ul>
        <p style={{ ...bodyStyle, marginTop: 12 }}>
          You can withdraw contacts and location permissions at any time in
          your device settings, and change your advertising choices via the
          in-app privacy options and, on iOS, in Settings under Privacy and
          Security, Tracking.
        </p>
        <p style={{ ...bodyStyle, marginTop: 12 }}>
          To exercise any of these rights, use the in-app account settings,
          where you can request a JSON export of your data through the device
          share sheet (very large exports are truncated, with an email route
          for the full copy), or contact us at the email below. You also have
          the right to complain to the Information Commissioner&apos;s Office at{" "}
          <a
            href="https://ico.org.uk"
            style={linkStyle}
            target="_blank"
            rel="noopener noreferrer"
          >
            ico.org.uk
          </a>
          .
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>13. International Transfers</h2>
        <p style={bodyStyle}>
          Sentry and PostHog are EU-hosted. Some of the providers listed in
          section 6, including Google, RevenueCat, Expo, Stripe, Supadata, and
          TikTok, may process data outside the UK. Where that happens, we rely
          on UK data protection safeguards for the transfer, such as adequacy
          regulations or standard contractual clauses and the UK International
          Data Transfer Addendum.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>14. Data Retention</h2>
        <ul style={listStyle}>
          <li>Account data is retained until you delete your account.</li>
          <li>Date of birth: kept for as long as your account exists, deleted with your account.</li>
          <li>Import history (the shared link, the resolved place, and the status): while your account exists.</li>
          <li>Stored place searches (the search text, the places returned, how they were ordered and the time, with your account ID): deleted by a daily clean up once more than 31 days old, or when you delete your account.</li>
          <li>Request limit records (your account ID, the kind of request and the time): about 3 days, also after you delete your account. Daily totals: up to 400 days, or until you delete your account.</li>
          <li>Contact hashes sent during the find-friends check: not stored; only a record that a check happened (your account and the time) is kept, to limit how often it can run. A one-way hash of your own sign-up email is kept while your account exists so other people can find you.</li>
          <li>Push notification token: while notifications are enabled, removed when you turn them off.</li>
          <li>Notification history (a record of notifications we sent you): while your account exists.</li>
          <li>Avatar and post-photo moderation logs: 30 days.</li>
          <li>Ban records: hashed email address and device identifier for as long as the ban stands; hashed IP address for 30 days.</li>
          <li>Pre-launch waitlist sign-up IP address and browser details: deleted 30 days after sign-up (the email itself is covered below).</li>
          <li>Trial-ending reminder scheduling records: 30 days.</li>
          <li>Founding-member emails: retained while the founding benefit exists, so the tier can unlock when you sign up with that email, or be restored by verifying it if you signed up with Apple&apos;s Hide My Email.</li>
          <li>Pre-launch waitlist emails: kept until you ask us to delete them; contact us any time to be removed.</li>
          <li>Referral and invite link records: kept with a scrambled code made from the internet address, which we do not turn back into an address, for up to 12 months from the most recent click, then deleted.</li>
          <li>Usage statistics: up to 12 months.</li>
          <li>Sentry session replays (masked): 90 days.</li>
          <li>
            When you delete your account, your cloud data is removed as
            described on our{" "}
            <a href="/delete-account" style={linkStyle}>
              delete-account page
            </a>
            .
          </li>
        </ul>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>15. Children&apos;s Privacy</h2>
        <p style={bodyStyle}>
          Crumbify is for people aged 13 and over. We do not knowingly collect
          personal information from children under 13. If someone gives a
          month and year of birth that shows they are under 13, the App stops
          sign-up and deletes any account they have just created, with its data.
          If we learn that someone under 13 has created an account, we will
          delete the account and its data. Accounts
          for people aged 13 to 17 start as private, and we only use their date
          of birth to check their age and apply the under 18 protections
          described in this policy. If you are a parent or
          guardian and think your child under 13 has an account, contact us at
          support@crumbify.co.uk.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>16. Changes to This Policy</h2>
        <p style={bodyStyle}>
          We may update this Privacy Policy from time to time. We will notify
          you of any material changes via in-app notification or email. Your
          continued use of the App after changes constitutes acceptance of the
          updated policy.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>17. Contact Us</h2>
        <p style={bodyStyle}>
          If you have questions about this Privacy Policy, or want to reach our
          data protection contact, email us at{" "}
          <a
            href="mailto:support@crumbify.co.uk"
            style={linkStyle}
          >
            support@crumbify.co.uk
          </a>
          .
        </p>
      </section>
    </LegalShell>
  );
}
