# NeuroPeak Privacy Policy

**Last updated:** 7 December 2026

NeuroPeak: IQ Arena (the "app") offers mini games and tests for mental
exercise and entertainment. This document explains what the app
collects, why, and how long it is kept.

In short: **there is no account, and we never ask for your name or
email.** The app knows you by a random identifier generated on your
device the first time you open it. That identifier exists only to keep
your own progress consistent; it is not tied to a person, a phone, or
an advertising identifier.

## What we collect

### 1. Stays on your device

The following is kept in your device's own storage. It is not sent to
any server and disappears when you delete the app.

- Your language preference
- Your onboarding answers (a copy may also go to the server, below)
- XP, level, stars, streak, daily tasks
- Brain map scores and the last seven days of activity
- League standing and weekly XP
- A local copy of your test results

### 2. Sent to the server

When the app is connected to a Supabase database, the following is
sent together with your random identifier:

| Data               | What it contains                                                                                                                                                                                                                                                                                                                       | Why                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Push token         | If you turned notifications on: your device's push token, platform and language                                                                                                                                                                                                                                                        | To send reminders                                        |
| Onboarding answers | Age **range** (not a date of birth), focus areas, daily goal, the area you struggle with, exercise habit, notification permission                                                                                                                                                                                                      | To build your daily plan and starting difficulty         |
| Test results       | Test id, raw score, IQ score, percentile, correct/answered counts, sub-dimension scores, duration, date                                                                                                                                                                                                                                | To show your history and compare with your age group     |
| Country            | The two-letter country code read from your device's region setting (TR, DE and so on) — no location service is used and no location permission is asked for                                                                                                                                                                            | To show the country leaderboard                          |
| Subscription       | Which product you bought, the state of the subscription, its expiry date, and whether it is a trial                                                                                                                                                                                                                                    | So PRO access is recognised on the server too            |
| Progress           | XP, level, current streak, longest streak, last active day, streak freezes left                                                                                                                                                                                                                                                        | So your progress survives a change of device             |
| Usage events       | Event name (app open, onboarding, test start/finish, game start/finish, paywall view/dismiss, purchase start/complete, ad watched, badge earned, league promotion, notification tapped), the fields that come with it (game id, category, difficulty, level, test id, IQ score, correct count), platform (iOS/Android) and a timestamp | To see which games get played and where people get stuck |

None of these records contain a name, email, phone number, contacts,
photos, or a device identifier. The only place information stored is
the country code above; location at street, city or coordinate level
is never collected.

### 3. Third-party services

- **Google AdMob** — when ads are on. Google collects its own data to
  serve and measure ads (device type, approximate location derived
  from your IP address, device identifier and similar). **Ads are
  always requested without personalisation**, so no advertising
  profile that follows you between apps is built. That is why iOS
  never asks you for tracking permission (App Tracking
  Transparency). In the European Economic Area, the United Kingdom
  and regulated US states, the only thing that decides whether ads
  are requested is your answer in Google's consent form; without
  consent, no ad is requested. Google's policy:
  <https://policies.google.com/privacy>
- **RevenueCat** — when subscriptions are on. Processes the
  subscription information that comes from the store to verify your
  purchase, and tells our server when that state changes; we then
  store the state of the subscription, no more than the table above
  describes. Your card details and the amount you paid never reach
  us. <https://www.revenuecat.com/privacy>
- **Apple App Store / Google Play** — you buy through the store; we
  never see your card details.
- **Supabase** — the database provider that stores the data above.
  <https://supabase.com/privacy>

### 4. Notifications

Notifications are off by default. When you turn them on in Settings —
and only then — your device is asked for notification permission, and
if you grant it your device's **push token** is stored on our server.
What is stored is a string that addresses the device; it contains
neither your name, nor your email, nor your location.

When you turn notifications off the record is not deleted but
deactivated, so the same device is recognised if you turn them back
on. If you want the record gone entirely, deleting your account
removes the push token with it.

When we do send a reminder, we record whether it reached you and
whether you tapped it. What is recorded is that notification's id and
the time; not its content and not what you did next. We keep it only
to avoid sending notifications nobody wants.

## What we do not do

- We do not sell your data.
- We do not share it with anyone other than the ad network above.
- We do not build a profile to advertise to you outside the app.
- This is not an app for children, and we do not knowingly collect
  data from anyone under 13.

## How long we keep it

Test results and progress are kept for at most 24 months after you
stop using the app. Usage events are deleted after 14 months. Data on
your device goes when you delete the app.

## Exercising your rights

Because there is no account, we find your data by your random
identifier. Write to <digitalsepa@gmail.com> to request a copy or
deletion; the **Settings → Email support** row in the app opens that
address. We answer within 30 days. If we do not know your random
identifier we may not be able to match the data — and if you have
already deleted the app, the identifier is gone with it.

## These tests are not a diagnosis

The IQ tests and measures such as "brain age" in this app are for
entertainment and mental exercise. They are not a clinical or
psychometric diagnostic tool and should not be used for any health
decision.

## Changes

If this policy changes, the date at the top is updated. For a
significant change we will also tell you inside the app.

## Contact

<digitalsepa@gmail.com>
