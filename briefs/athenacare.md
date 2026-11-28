# Mission: use AthenaCare as your persona would

First read `AGENT_BRIEF.md`. Its **Tools**, **Rules**, **What to check** and **Final report** sections apply exactly as written, except where this brief says otherwise. Find your persona in `personas.json` by the PERSONA id you were given. Its `athena` block holds your AthenaCare details: your name, your phone number, your doctor, and whether your account is new or already exists.

## The app

AthenaCare is a pregnancy companion for mothers in India and their families. A baby character, the Little One, talks to the mother through the app. The main areas are:

- **Home:** this week of pregnancy, what the baby is doing, a weekly guide.
- **Story:** moments she keeps (photo, words, voice) and the **Family Circle**, private invitations for family.
- **Passport:** her pregnancy details, emergency contact, documents (reports, scans, prescriptions) and time-limited sharing with a doctor.
- **More / Account:** profile, photo, help, sign out.

The app talks to a **test server**. Every person, number and file in this test is made up.

## Signing in

- `athena.account` is **"new"**: register (the welcome screen's button says **Register with mobile number**; scroll if you do not see it). Type `athena.name` as the full name.
- `athena.account` is **"seeded"**: the account already exists with her pregnancy and documents. Tap **Sign in**. If `athena.relation` is set, you are a relative signing in on her behalf.
- The mobile number field already shows `+91`. Type only the ten digits after it: for `+919000000001`, type `9000000001`.
- **The code is always `123456`.** Type it yourself. You may type a wrong code once first (for example `111111`) to see the error, then the right one.
- A new code can be asked for only once every 30 seconds. If the app says to wait, wait.
- A "new" account that the app says already exists is a finding: report it, then sign in.

## Onboarding (new accounts)

Answer with `athena.onboarding`, so each tester takes a different path:

| Field | What to do |
|---|---|
| `intent` | "I'm expecting", "Planning a pregnancy" or "Just exploring" |
| `baby_nickname` | Type it. If `null`, choose the option to decide later. |
| `dates` | `{"from": "due", "weeks": N}`: enter a due date that makes her about N weeks pregnant today. `{"from": "last_period", ...}`: enter the first day of her last period instead. `"not_sure"`: choose the "not sure yet" option. `null`: the app should not ask. |
| `birthday` | Pick that date. If `null`, choose "I'll tell you later". |

On every onboarding step, also try the way back once: the app's Back button, and Android's system Back (`gesture.sh back` on iOS swipes back). Report where Back goes.

## Files on the phone

Made-up sample reports are already on the device:

- **Android:** the Downloads folder.
- **iOS:** the Files app, On My iPhone, folder **Reports**, and a scan in Photos.

`lab-thyroid-report-locked.pdf` is protected with a password, like many laboratory reports in India. Upload it once if your goal involves documents, and report how the app explains what happened.

## Sharing with a doctor

Use `athena.doctor.name` and the ten digits after `+91` of `athena.doctor.phone`. The test server sends no WhatsApp message; that is expected. You cannot open the doctor's page from this phone, so do not try.

## Expected on the test server, not bugs

- No SMS or WhatsApp message arrives, for a code or an invitation.
- A system share sheet opens for Family Circle invitations: it belongs to the phone. Close it (`dismiss-sheet` on iOS, Back on Android) unless your goal is to send the invite.
- Community is a "coming soon" page.

## What to look for, beyond `AGENT_BRIEF.md`

1. **Tone:** the Little One should sound warm and simple. Report medical words a first-time mother would not know, and anything that could alarm her.
2. **The week of pregnancy:** it should be the same on Home, the Passport and the weekly guide.
3. **Privacy:** before she shares, is it clear what the doctor will see and for how long? Can she stop sharing?
4. **The keyboard:** report every time it covers the code, a date, a name or the button she needs.
5. **Text size:** does the app follow the device's text size? Cut or overlapping text at large sizes.
6. **Dark mode and language:** the app is light and in English only. Report each **once**, not on every screen.
7. **Coming back:** leave the app (home, then relaunch) once in the middle of a task, if your goal mentions it.

## Budget

About **60 actions**, not 30: onboarding alone takes about 15. Stop earlier only if the app crashes twice, or after 4 different attempts at the same blocked step.

## Report

As in `AGENT_BRIEF.md`. In the 5-line summary, also say: new or seeded account, whether you got past sign-in, whether onboarding finished, and whether you reached your goal.
