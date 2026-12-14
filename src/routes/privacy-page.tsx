import type { ReactNode } from "react";
import { Link } from "react-router";
import { PageHead } from "../components/page.tsx";
import { useTitle } from "../lib/use-title.ts";

export const OPERATOR = "Nikolay Danailov";
export const CONTACT = "n.m.danailov@gmail.com";
export const UPDATED = "14 December 2026";

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-heading font-bold uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}

const Mail = () => <a href={`mailto:${CONTACT}`}>{CONTACT}</a>;

export function PrivacyPage() {
  useTitle("Privacy - Guessdle");
  return (
    <div className="privacy mx-auto max-w-2xl">
      <PageHead
        title="Privacy"
        lede={`What Guessdle stores about you, why, for how long, and what you can do about it. Last updated ${UPDATED}.`}
      />
      <div className="space-y-8 leading-relaxed [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
        <Section id="who" title="Who runs Guessdle">
          <p>
            Guessdle is a hobby site run by {OPERATOR}, a private individual in
            Bulgaria, who is the controller of your data under the GDPR. For
            anything about your data, email <Mail />.
          </p>
        </Section>

        <Section id="what" title="What is stored and why">
          <ul>
            <li>
              <strong>Your account</strong>, if you sign in: your email address,
              the username you pick, when you joined, and your email
              notification switches. We need the email to send sign-in links, so
              the account cannot work without it.
            </li>
            <li>
              <strong>What you play</strong>: your guesses, hints, give-ups,
              wins, times and quiz scores, to keep your board across devices and
              to show each day&apos;s statistics.
            </li>
            <li>
              <strong>What you make</strong>: games, entries, pictures and
              playlists you create, and your friends and friend requests,
              including email addresses you invite.
            </li>
            <li>
              <strong>Guests</strong>: if you play without signing in, the
              browser keeps your progress and a random token, and the server
              stores your result under that token for the day&apos;s statistics.
              It is not linked to your name or email.
            </li>
            <li>
              <strong>Parties</strong>: the nickname you join with and your
              answers in that party.
            </li>
            <li>
              <strong>Technical data</strong>: the server logs each request with
              your IP address and the page asked for, and keeps a one-way hash
              of your IP with each sign-in request, to stop abuse and fix
              problems.
            </li>
          </ul>
          <p>
            The legal basis is running the service you asked for (GDPR article
            6(1)(b)) and, for logs, abuse limits and backups, the legitimate
            interest of keeping the site safe and working (article 6(1)(f)).
            There are no ads, no analytics and no tracking, and your data is
            never sold.
          </p>
        </Section>

        <Section id="public" title="What other people see">
          <ul>
            <li>
              Anyone can see your username, your public profile, your approved
              games and your public playlists.
            </li>
            <li>
              Your friends see your username (or your email, if you have not
              picked a username) and your first try at each day&apos;s game.
            </li>
            <li>
              Admins can see accounts and emails to approve games and stop
              abuse.
            </li>
          </ul>
        </Section>

        <Section id="cookies" title="Cookies and browser storage">
          <p>
            Guessdle uses one cookie, <code>sid</code>, to keep you signed in.
            The browser&apos;s local storage keeps your guesses, your theme and
            your party seat. All of it is needed for the site to work, so there
            is no consent banner, and none of it is shared with anyone.
          </p>
        </Section>

        <Section id="processors" title="Who helps run it">
          <ul>
            <li>
              The site runs on a server at the operator&apos;s home in Bulgaria.
            </li>
            <li>
              Cloudflare carries all traffic to that server through its network,
              so it handles your IP address and requests. Cloudflare may process
              data outside the EU under the EU-US Data Privacy Framework and
              standard contractual clauses.
            </li>
            <li>An email provider delivers the sign-in and notice emails.</li>
          </ul>
        </Section>

        <Section id="retention" title="How long it is kept">
          <ul>
            <li>Your account and what you made: until you delete it.</li>
            <li>Sign-in sessions: 30 days after you last use the site.</li>
            <li>
              Sign-in links and the IP hash with them: a few hours after the
              link expires.
            </li>
            <li>Parties: 30 days after the party ends.</li>
            <li>
              Friend invites to an email with no account: 30 days, then they are
              deleted.
            </li>
            <li>
              Server logs: rotated away after a few megabytes, usually within
              weeks.
            </li>
            <li>
              Backups: daily copies for 14 days and weekly copies for 8 weeks,
              so deleted data is gone from them within about 2 months.
            </li>
          </ul>
        </Section>

        <Section id="rights" title="Your rights">
          <p>
            You can see, correct, download or delete your data, and object to or
            limit how it is used.
          </p>
          <ul>
            <li>
              Signed in, open <Link to="/settings">Settings</Link> to download
              all your account data as a file or delete your account. Deleting
              removes your account, games, playlists, results and friends at
              once.
            </li>
            <li>
              For anything else, or for guest and party data, email <Mail />.
              You will get an answer within a month.
            </li>
            <li>
              You can also complain to the Bulgarian Commission for Personal
              Data Protection at{" "}
              <a href="https://www.cpdp.bg" rel="noreferrer">
                cpdp.bg
              </a>{" "}
              or the authority where you live.
            </li>
          </ul>
        </Section>

        <Section id="changes" title="Changes">
          <p>If this page changes, the date at the top changes too.</p>
        </Section>
      </div>
    </div>
  );
}
