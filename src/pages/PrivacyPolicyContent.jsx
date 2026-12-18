import React from "react";

// The complete policy wording, factored out of PrivacyPolicyPage.jsx so it
// can also render inside PrivacyPolicyModal.jsx without a second copy of
// the text. The version of record is docs/privacy-policy.md; this
// component is what people actually read, and the two must say the same
// thing. If you change the meaning of any wording here, change it there
// and move the version string in both.
//
// The version below is stamped against an account at sign-up, so it stays
// possible to tell which wording a person agreed to after the policy is
// revised. RegisterPage passes it into the sign-up details, and the
// complete_signup database function writes it to profiles.privacy_version.
//
// Bumped 19 December 2026: the database and sign-in moved from Supabase to
// Neon. The data still sits in Sydney, Australia, but the named service
// provider changed, so the version string moves with it.
//
// Bumped 9 September 2026: Microsoft Clarity was added to every page, so
// there is a fifth service provider, it holds data in the United States,
// and both account holders and participants have to be told that their
// interactions are recorded. Adding a recorder without saying so is the
// kind of change this version string exists to make visible. S-9.9.
//
// Bumped 8 September 2026, migration 022: an administrator can no longer
// read the contents of other accounts' tests or any response to them. The
// old wording said the opposite, and said it deliberately and plainly, so
// leaving it would have been a false statement rather than a stale one.
//
// A paragraph dating the change and describing what was true before it was
// written and then removed the same day, by the operator's decision. This
// document states what is true now. What changed, when, and why belongs in
// harness-docs/decision-log.md, S-9.8, which is where it now lives. The
// version string above is what tells a reader the wording moved.
//
// Bumped 5 September 2026, PLAN-account-deletion.md Step 4: "How long it
// is kept" previously said Studier could not delete an account itself,
// which stopped being true the moment the account page grew a delete
// button. Existing accounts keep whichever version string they already
// have; there is no re-consent flow, and none was asked for.
export const PRIVACY_POLICY_VERSION = "2026-12-19";

export default function PrivacyPolicyContent() {
  return (
    <>
      <h1>Studier Privacy Policy</h1>
      <p className="muted-text">Version {PRIVACY_POLICY_VERSION}</p>

      <p>
        This policy covers two groups. <strong>Account holders</strong> create and run
        tests. <strong>Participants</strong> answer them, without an account and without
        being identified. What Studier holds about each is different, and each section below
        says which group it applies to.
      </p>

      <h2>Who runs Studier</h2>
      <p>
        Studier is operated by Henex Studio, a sole trader business based in New Zealand.
        Under the Privacy Act 2020, Henex Studio is the agency responsible for the personal
        information described in this policy, and acts as its own privacy officer. You can
        reach us at <a className="text-link" href="mailto:privacy@henex.uk">privacy@henex.uk</a>.
      </p>
      <p>
        Studier is currently in invite-only testing. An account can only be created with an
        invite code, and it is offered to a small number of people so that problems can be
        found before it is opened more widely.
      </p>

      <h2>What Studier is for</h2>
      <p>
        Studier is a research tool. Account holders use it to test whether people can find
        things in a website's navigation, and to test how wording reads before it is
        published. It exists to improve content and structure, not to learn about the people
        answering.
      </p>
      <p>
        Studier is not a production service and does not replace any privacy, ethics,
        security, research or business approval an organisation requires.
      </p>

      <h2>What Studier collects from account holders</h2>
      <p>
        <strong>Your account:</strong> your email address, your password (stored only as a
        cryptographic hash, so nobody including us can read it), the display name you choose,
        the invite code you signed up with, and the date and time you agreed to this policy
        and to the use conditions.
      </p>
      <p>
        <strong>What you create:</strong> the tests you build, including the questions and
        wording you write, and the results of those tests.
      </p>
      <p>
        Our hosting and database providers keep standard server and authentication logs,
        which include IP addresses and sign-in times. These are used to run and secure the
        service and for nothing else.
      </p>
      <p>
        Studier stores your sign-in session in your browser. It is not sent anywhere else and
        is not used to identify you across other websites.
      </p>
      <p>
        Studier uses Microsoft Clarity to see how the app is used. It records which parts of a
        page you click, how far you scroll, how long a screen takes, and where people give up.
        It stores its own identifier in your browser for this. All text on the page is masked
        before anything is sent, so Clarity holds a record of where you clicked and not of
        what you read or wrote.
      </p>

      <h2>What Studier collects from participants</h2>
      <p>
        If you are answering a test, you do not have an account, you are not asked for your
        name or contact details, and you are not asked to sign in.
      </p>
      <p>
        Studier gives your browser a random identifier such as <code>P4K2M9XQ</code> and
        stores it in that browser. Its only purpose is to keep your answers together and let
        you return to an unfinished test on the same device. It is not linked to any account,
        is not shared with anyone, and cannot be traced back to you.
      </p>
      <p>
        Attached to that identifier, Studier records <strong>your answers</strong>, when you
        started and finished, and, in a tree test, how you moved through the navigation:
        which items you clicked, in what order, how many clicks you made, how long you took,
        and whether you retraced your steps. The account holder running the test chooses
        which of these are recorded.
      </p>
      <p>
        Studier uses Microsoft Clarity on the test pages as well. It records which parts of
        the page you click, how far you scroll, and where people give up, so that confusing
        screens can be found and fixed. All text is masked before anything is sent, and what
        you type into a box is never sent at all, so it holds where you clicked and not what
        you wrote. It does not receive the identifier described above and cannot connect what
        it sees to any account.
      </p>
      <p>
        In a tone test, what is recorded is the role you chose to answer as, which version
        of the wording you were shown, your ratings, any risk gate judgements, and anything
        you typed in your own words. No navigation behaviour is recorded, because a tone
        test has none.
      </p>
      <p>
        <strong>
          The questions are written by the account holder running the test, not by Studier.
        </strong>{" "}
        The use conditions require them not to ask for names, contact details, case details
        or anything else that could identify a person. Studier does not check what they
        write. Do not enter personal information about yourself or anyone else in a free text
        answer.
      </p>

      <h2>Who can see your information</h2>
      <p>
        <strong>If you are an account holder:</strong> you can see everything in your own
        tests, including every response to them. You cannot see anyone else's tests. This is
        enforced by the database, not only by the app.
      </p>
      <p>
        <strong>If you are a participant:</strong> your answers are visible to the account
        holder who ran the test you answered. They are not visible to other participants and
        not visible to anyone browsing the internet. A visitor who is not signed in has no
        access to any response.
      </p>
      <p>
        <strong>The person operating Studier</strong> can see that an account exists, who it
        belongs to, how many tests it has, what type each one is, whether it is a draft,
        published or closed, when it was created, and how many people took part. They cannot
        see the title of your test, its wording, its questions, or any answer given to it.
        This is enforced by the database, not only by the app.
      </p>
      <p>
        Once you publish a test, its questions and the wording being tested can be read by
        anyone who has its link. This is how a participant takes part without an account.
        Before you publish, only you can read them.
      </p>
      <p>
        We do not sell your information, share it for advertising, or give it to anyone else
        except the service providers listed below, who process it on our behalf in order to
        run Studier.
      </p>

      <h2>Where your information is stored</h2>
      <p>Studier uses five service providers.</p>
      <ol>
        <li>
          <strong>Neon</strong> stores the database and handles sign-in. Your information
          is held on servers in Sydney, Australia.
        </li>
        <li>
          <strong>Vercel</strong> hosts and delivers the app itself.
        </li>
        <li>
          <strong>Resend</strong> sends the confirmation and password reset emails for
          account holders. Your email address passes through it. Resend stores account data,
          email metadata and delivery logs in the United States, regardless of which region
          the message is sent from. The contents of your tests and responses never pass
          through it.
        </li>
        <li>
          <strong>Cloudflare</strong> forwards email sent to privacy@henex.uk before it
          reaches us.
        </li>
        <li>
          <strong>Microsoft</strong> provides Clarity, the usage analytics described above. It
          receives interaction data, an identifier it sets in your browser, and the technical
          details any web request carries, such as your IP address, browser and approximate
          location. Microsoft stores this in the United States. Text on the page is masked
          before it is sent, so the contents of tests and responses do not reach it.
        </li>
      </ol>
      <p>
        Participants are never sent email, because Studier does not have their address.
      </p>
      <p>
        Because information is held outside New Zealand, principle 12 of the Privacy Act 2020
        applies. Australia has privacy laws providing safeguards comparable to New Zealand's,
        and each provider above is subject to privacy obligations in its own jurisdiction.
      </p>

      <h2>How long it is kept</h2>
      <p>
        Information is kept for as long as the account or the test it belongs to exists.
      </p>
      <p>
        An account holder can clear all responses to one of their tests at any time, or
        delete the test entirely, which permanently removes its responses. Doing either
        cannot be undone.
      </p>
      <p>
        You can permanently delete your own account from the account page, at any time,
        without contacting us. This deletes your account, every test you own, and every
        response those tests have collected, including responses from participants who never
        had an account here. There is no recovery once this is done.
      </p>
      <p>
        If you cannot sign in, email <a className="text-link" href="mailto:privacy@henex.uk">privacy@henex.uk</a>{" "}
        from the address on the account and we will delete it by hand. We will respond within
        20 working days.
      </p>
      <p>
        Because Studier is in testing, we may end the test and close all accounts. If that
        happens we will tell account holders first and give a reasonable chance to export any
        results.
      </p>

      <h2>Your rights</h2>
      <p>
        Under the Privacy Act 2020 you can ask for a copy of the personal information we hold
        about you, and you can ask us to correct anything that is wrong.
      </p>
      <p>
        Account holders can export the results of any of their tests as a CSV file from
        within the app, and can edit or delete their tests and their responses directly.
      </p>
      <p>
        For anything the app cannot do for you, such as correcting your account email, email{" "}
        <a className="text-link" href="mailto:privacy@henex.uk">privacy@henex.uk</a> from the address on your
        account.
      </p>
      <p>
        Participants are not identified, so we cannot find or return your answers on request.
        We have no way to tell which anonymous responses are yours. To have an answer
        removed, contact the person who sent you the test link. They can identify and remove
        it.
      </p>
      <p>
        You can withdraw your agreement to this policy at any time by deleting your account,
        from the account page or by asking us to do it for you.
      </p>

      <h2>Security</h2>
      <p>
        Your connection to Studier is encrypted. Passwords are hashed and never stored in a
        readable form. Access to tests and responses is restricted at the database level to
        the account that owns them, with no exception for administrators. Participants submit
        answers through a restricted entry point that gives them no ability to read or alter
        anything. The usage analytics described above run with all text masked, so no test
        content passes to them.
      </p>
      <p>
        No system is completely secure. Choose a password you do not use anywhere else, and
        do not share your account details.
      </p>

      <h2>If something goes wrong</h2>
      <p>
        If a privacy breach happens and it is likely to cause serious harm, the Privacy Act
        2020 requires us to notify the Office of the Privacy Commissioner and the people
        affected. We will do this as soon as we reasonably can.
      </p>
      <p>
        If you are not satisfied with how we have handled your information, you can complain
        to the Office of the Privacy Commissioner at{" "}
        <a className="text-link" href="https://www.privacy.org.nz" target="_blank" rel="noreferrer">
          www.privacy.org.nz
        </a>
        .
      </p>

      <h2>Information about participants</h2>
      <p>
        If you are an account holder, you choose who receives the link, what the questions
        ask, and what is done with the results. Studier limits what it collects, but it
        cannot prevent you writing a question that asks for something it should not. Send
        tests only to people who expect them, and check exported results before sharing
        them.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        If we change this policy in a way that affects what we do with your information, we
        will tell you and ask you to agree again before you continue using Studier. Smaller
        corrections will be published here with a new version date.
      </p>

      <h2>Contact</h2>
      <p>
        <a className="text-link" href="mailto:privacy@henex.uk">privacy@henex.uk</a>
      </p>
    </>
  );
}
