# Continue with Google and Continue with Apple: setup

The code for both buttons is in the repo and **off by default**. Nothing here is switched on until the manual steps below
are done in the Google Cloud, Apple Developer and Supabase dashboards and the two flags are set. This file lists those
steps. Every value is a placeholder: never put a real key, secret or `.p8` file in the repo, a pull request or a chat.

Do the steps on a **staging or preview Supabase project first**, then repeat them on production when you are ready.

## What the code does

- **Website:** `signInWithOAuth` sends the person to Google or Apple, then to `/auth/callback`, which exchanges the code
  for a session. A first social sign-in goes on to `/auth/onboarding`; the dashboard also redirects any Google or Apple
  account that still has no date of birth, so it cannot be skipped.
- **Phone app:** native Sign in with Apple (`expo-apple-authentication`) and Google (`@react-native-google-signin`), each
  followed by `supabase.auth.signInWithIdToken`. A new account is shown an onboarding screen before the app.
- **Safeguarding:** the date of birth is never taken from Google or Apple. Onboarding asks for roles and a date of birth;
  under 18s must give a parent or guardian email, the same guardian confirmation email is sent as for an email sign-up,
  and the under-18 account lock (when `UNDER_18_LOCK_ENABLED=true`) holds the account until a parent says yes.
- **Linking:** if the provider's verified email matches an existing email account, Supabase links the provider to that
  account and the person signs into it. No second account is made. An unverified provider email is refused.

## Flags (both off unless exactly `true`)

| Flag | Where | Effect |
| --- | --- | --- |
| `NEXT_PUBLIC_SOCIAL_LOGIN` | Vercel environment variables | Shows the Apple button on `/auth/sign-in`, and both buttons on `/auth/sign-up`. The sign-in Google button is always shown. |
| `EXPO_PUBLIC_SOCIAL_LOGIN` | EAS build environment | Shows both buttons in the app. Needs a new build to change. |

The existing "Continue with Google" button on the sign-in page stays visible whatever this flag says, so current Google users are not locked out. Only the new Apple button and the sign-up buttons are behind the flag. A first-time Google sign-in from that button now goes through onboarding like any other social account.

Phone app client IDs (public identifiers, not secrets): `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and
`EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`. Set them in the EAS build environment, not in `eas.json`.

## Redirect URLs to register

Replace `<SUPABASE_PROJECT_REF>` with the project reference of the Supabase project you are configuring, and the site
with the matching site (production `https://www.shiftup.club`, or the preview URL).

| Where | URL |
| --- | --- |
| Supabase callback (given to Google and Apple) | `https://<SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback` |
| Supabase Authentication > URL Configuration > Redirect URLs | `https://www.shiftup.club/auth/callback` and, for previews, `https://<PREVIEW_HOST>/auth/callback` |
| Google, Authorised JavaScript origins (web client) | `https://www.shiftup.club` and `https://<PREVIEW_HOST>` |
| Google, Authorised redirect URIs (web client) | `https://<SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback` |
| Apple Services ID, Website URLs: domain | `<SUPABASE_PROJECT_REF>.supabase.co` |
| Apple Services ID, Return URL | `https://<SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback` |

## 1. Google Cloud: OAuth clients

In the Google Cloud console, create or choose a project, then **APIs & Services > OAuth consent screen**: set the app
name SHIFTUP, a support email, the privacy policy `https://www.shiftup.club/privacy`, and the authorised domain
`shiftup.club`. Scopes needed: `openid`, `email`, `profile`. Publish the consent screen before launch, or only test users
can sign in.

Then **APIs & Services > Credentials > Create credentials > OAuth client ID** three times:

1. **Web application** (used by the website and as the audience for the phone apps).
   - Authorised JavaScript origins and redirect URI: from the table above.
   - Note the **Client ID** (`<GOOGLE_WEB_CLIENT_ID>`) and **Client secret** (`<GOOGLE_WEB_CLIENT_SECRET>`).
2. **iOS**
   - Bundle ID: `com.clubpulse.app`.
   - Note the **Client ID** (`<GOOGLE_IOS_CLIENT_ID>`) and its **reversed client ID**
     (`com.googleusercontent.apps.<GOOGLE_IOS_CLIENT_ID_NUMBER>`).
3. **Android**
   - Package name: `com.clubpulse.app`.
   - SHA-1 certificate fingerprint: from `eas credentials` for each build profile (and the Play App Signing key once the
     app is on Google Play). Add each fingerprint as its own Android client.

In the repo: set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` in the EAS environment, and
replace the placeholder `iosUrlScheme` (`com.googleusercontent.apps.REPLACE_WITH_IOS_CLIENT_ID`) in the
`@react-native-google-signin/google-signin` plugin entry in `expo/app.json` with the reversed iOS client ID.

## 2. Apple Developer: Services ID and key

In the Apple Developer account (Certificates, Identifiers & Profiles):

1. **App ID** `com.clubpulse.app`: turn on the **Sign In with Apple** capability. (`expo-apple-authentication` adds the
   matching entitlement to the iOS build.)
2. **Services ID** (used by the website): create one, for example `<APPLE_SERVICES_ID>` such as `club.shiftup.web`.
   Turn on Sign In with Apple, configure it with the primary App ID above, and add the domain and Return URL from the
   table. This identifier is the "Client ID" Supabase asks for.
3. **Key**: create a key with **Sign in with Apple** enabled for the primary App ID. Download the `.p8` once and keep it
   in the team password manager. Note the **Key ID** (`<APPLE_KEY_ID>`) and your **Team ID** (`<APPLE_TEAM_ID>`).
4. Supabase wants a **client secret that is a signed JWT**, made from the `.p8`, Key ID, Team ID and Services ID. Apple
   limits it to 6 months, so put a reminder in the calendar to generate and paste a new one before it expires. Sign-in
   with Apple stops working on the website the day it expires; the phone app is unaffected.
5. Apple's private email relay: if someone chooses "Hide My Email", the address is a `privaterelay.appleid.com` relay
   address. It will not match an existing account, so that person gets a new account. Register an email source for the
   relay under **Services > Sign in with Apple for Email Communication** if SHIFTUP emails these people.

## 3. Supabase dashboard

Authentication > Providers. Do this on staging first. **Do not change production until you mean to switch it on.**

**Google**
- Enable it. Client IDs: `<GOOGLE_WEB_CLIENT_ID>`, `<GOOGLE_IOS_CLIENT_ID>` (comma separated, web first). Client secret:
  `<GOOGLE_WEB_CLIENT_SECRET>`.
- Turn on **Skip nonce checks** for the iOS sign-in (the native Google SDK on iOS does not pass the nonce Supabase
  expects).

**Apple**
- Enable it. Client IDs: `<APPLE_SERVICES_ID>,com.clubpulse.app` (the Services ID for the website, the bundle ID for the
  native app). Secret key: the signed JWT from step 2.4.

**URL Configuration**
- Site URL: the live site. Redirect URLs: from the table above.

**Account linking**
- Keep **Allow manual linking** as is. Automatic linking of identities with the same verified email is Supabase's
  default and is what gives the "sign into the existing account" behaviour. Do not turn off **Confirm email** for the
  email provider: linking by email is only safe when that email was verified.

## 4. Turn it on, in this order

1. Staging: providers enabled and tested with the checks below.
2. Set `NEXT_PUBLIC_SOCIAL_LOGIN=true` on the **Preview** environment in Vercel and test there.
3. Build the phone app with the new native modules (build 14 or later) on a preview profile with
   `EXPO_PUBLIC_SOCIAL_LOGIN=true` and the Google client IDs. Test it on a real iPhone and an Android phone.
4. Production: enable the providers in the production Supabase project, then set the flags on production and ship the
   app build that contains the native modules. The app build must be out before `EXPO_PUBLIC_SOCIAL_LOGIN` is turned on
   in a store build.

## Checks before launch

- New Google account: lands on onboarding, cannot reach the dashboard without it, date of birth is typed in.
- Same with Apple, including "Hide My Email".
- A 15 year old: onboarding asks for a parent or guardian email, the guardian email arrives, the account stays locked
  until the parent confirms (with `UNDER_18_LOCK_ENABLED=true`).
- An existing email account signs in with Google using the same verified address: it opens the existing account and the
  profile list still shows one profile.
- On iOS, Google never appears without Apple.
- With both flags off, the sign-up page and the app look exactly as they did before, and the sign-in page still shows only its Google button.
