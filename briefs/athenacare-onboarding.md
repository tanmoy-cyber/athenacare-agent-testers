# Mission: rate AthenaCare's first-run experience as your persona

First read `AGENT_BRIEF.md`. Its **Tools**, **Rules**, **What to check** and **Final report** sections apply, except where this brief says otherwise. Then read `briefs/athenacare.md` for **The app**, **Signing in**, **Onboarding (new accounts)** and **Expected on the test server, not bugs**. Ignore its Budget and its Report sections, and ignore the `goal` in `personas.json`: this brief replaces them.

Find your persona in `personas.json` by the PERSONA id you were given. Your account is new.

## What you are judging

The first run, from the moment the app opens until you are on Home and understand what the app will do for you:

1. The welcome screen.
2. Registering: name, mobile number, any consent or policy step.
3. The verification code.
4. Every onboarding step, answered with `athena.onboarding` exactly as `briefs/athenacare.md` says.
5. The first minute on Home: about 5 actions to see whether what you told the app (your nickname for the baby, your week, your reason for using the app) shows up, and whether you know what to do next. Do not go deeper into Story, the Passport or More.

Behave like your persona: her patience, her phone, her text size, how carefully she reads. Do not take shortcuts a first-time user would not know about.

Along the way:
- On each onboarding step, try going back once (the app's Back, and Android's system Back or the iOS swipe back), then continue. Report where Back goes and whether your answer survived.
- Type a wrong code once (`111111`), then the right one.
- Note every time the keyboard hides what you are typing into or the button you need, and every time you have to scroll to find the button to continue.
- Take a screenshot of every new screen.

## Rating

Rate as your persona honestly would. Do not round up to be kind. **9 or 10 means she would recommend the app to a pregnant friend because of how this first run felt, and nothing got in her way.** 5 means it worked but felt like a chore or confused her. Anything that stopped her is 3 or lower.

Give each of these a score out of 10, with one sentence saying why:

| Key | Dimension | Ask yourself |
|---|---|---|
| `first_impression` | First impression | On the welcome screen, do I understand what this app is for me, and do I want to continue? |
| `clarity` | Clarity | Did I always know what to do next, why each question was asked, and how far along I was? |
| `effort` | Effort | How much typing, scrolling, waiting and repeating did it take? Did anything feel unnecessary? |
| `visual_design` | Look and polish | Does it look trustworthy, calm and finished? Consistent? Any glitches, jumps or half-drawn screens? |
| `fits_my_phone` | Fits my phone | Text size followed, nothing cut or overlapping, buttons reachable, keyboard never in the way. |
| `trust` | Trust and privacy | Is it clear why it wants my number, birthday and dates, and who will see them? Did I agree to anything without understanding it? |
| `warmth` | Warmth and tone | Does the Little One feel caring? Any word I did not know, or anything that worried me? |
| `payoff` | Payoff on Home | Does Home show my answers back to me and give me a reason to come back tomorrow? |

Then:
- `overall_10`: your overall score for the first run, out of 10 (halves allowed). It is your judgement, not the average.
- `stars_5`: the stars you would give the first run in a store review, out of 5 (halves allowed).
- `to_reach_9`: **the changes that would raise your overall score to 9 or more**, most important first, at most 6. Each must be concrete: the screen, what is wrong, what it should do instead, and the screenshot. "Improve the design" is not a change; "Put the Continue button above the keyboard on the date step" is.
- `loved`: what already works well and should be kept, at most 4.

## Budget

About **45 actions**. Stop once you have spent about 5 actions on Home. Stop earlier only if the app crashes twice, or after 4 different attempts at the same blocked step: that is a blocker, and the rating must say so.

## Report

Write three files in `results/<persona>/`:

1. `report.md`, as `AGENT_BRIEF.md` asks, with these sections added after the 5-line summary:
   - **The journey**: a table with one row per screen in the order you met it: screenshot number, screen, what it asked, actions spent, what got in the way (or "nothing"), and a score out of 5.
   - **Ratings**: the eight dimensions with score and reason, then the overall score and stars.
   - **To reach 9/10**: the list of changes.
   - **Keep**: what you loved.
   The 5-line summary also says: whether you finished onboarding, how many actions it took from opening the app to Home, and your overall score.
2. `findings.json`, as `AGENT_BRIEF.md` asks. Its `score` is your `overall_10`.
3. `onboarding.json`:

```json
{
  "persona": "priya",
  "finished": true,
  "actions_to_home": 21,
  "screens_to_home": 9,
  "overall_10": 6.5,
  "stars_5": 3.5,
  "dimensions": {
    "first_impression": {"score": 7, "why": "..."},
    "clarity": {"score": 6, "why": "..."},
    "effort": {"score": 5, "why": "..."},
    "visual_design": {"score": 7, "why": "..."},
    "fits_my_phone": {"score": 5, "why": "..."},
    "trust": {"score": 6, "why": "..."},
    "warmth": {"score": 8, "why": "..."},
    "payoff": {"score": 6, "why": "..."}
  },
  "steps": [
    {"screen": "Welcome", "screens": ["01"], "actions": 2, "score_5": 4, "friction": "nothing"}
  ],
  "to_reach_9": [
    {"screen": "Date step", "problem": "...", "change": "...", "screens": ["12"], "impact": "high"}
  ],
  "loved": ["..."]
}
```

`impact` is `high`, `medium` or `low`: how much that one change would raise your score.
