# Gift Finder

**Remember. Discover. Delight.** A personal gifting assistant: add the people you love, get reminded before every occasion, and get gift ideas that fit who they are, in under a minute.

## What it does

- **People profiles.** Relationship, birthday and anniversary (with age and years together), Eid, Diwali, Christmas, Mother's and Father's Day, your own occasions, interests, style, likes, things to avoid, budget, and city.
- **Smart reminders.** Home shows what's next with a countdown and a planning stage (Explore → Choose → Order now → Deliver). *Add to my calendar* exports an `.ics` file with alarms 30, 14, 7 and 2 days before each date (you can change these). It works in Google, Apple and Outlook calendars. Browser notifications are optional.
- **Things they mentioned.** Save what someone said they wanted. It comes back on Home before their next occasion, and matching ideas move to the top of the list.
- **Gift finder.** Scores 100+ gift ideas against the person, the occasion, your budget and the lead time. It shows its reasons for each idea. It never repeats a gift you already gave, skips anything on their avoid list, keeps the top results varied, and learns from 😍 / 😐 reactions.
- **Honest shopping.** Ideas show a *typical* price range. "Find it" opens real shop searches (Daraz, Amazon, noon, Etsy, Google Shopping, or local searches for flowers, cakes and experiences). Save a listing you checked and it is marked **Verified**. Once it is old, it becomes **Last checked**. The app never invents stock, reviews or prices.
- **Notes.** Gift messages for each occasion in a warm, romantic, playful or formal tone, with one-tap copy or WhatsApp.
- **Profiles that improve over time.** Small questions, one at a time. A ring on each avatar fills up as a just-because gift becomes due.
- **Private by default.** Everything stays on the device (localStorage). You can back up and restore with a JSON file. It installs as an app (PWA) and works offline.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine, dates, calendar and message tests
npm run build    # static site in dist/ — deploy to Vercel, Netlify or any static host
```

## Code map

| Path | What's there |
| --- | --- |
| `src/data/gifts.ts` | Gift idea catalogue: interests, vibes, relationships, price range, lead time |
| `src/lib/engine.ts` | Recommendation scoring and shop links |
| `src/lib/dates.ts` | Occasions, holidays (lunar dates are approximate), planning stages |
| `src/lib/ics.ts` | Calendar export with reminders |
| `src/lib/messages.ts` | Gift note generator |
| `src/store.ts` | Local state and actions |
| `src/views/*` | Home, People, Person, Editor, Finder, History, Calendar, Settings |

## Next steps (from the business plan)

1. Accounts and sync (Supabase) plus email reminders (Resend), so reminders arrive even when the app is closed.
2. A curated catalogue of real merchant products with `lastChecked` dates, then affiliate feeds.
3. AI ideas and notes on top of the engine, still backed by verified listings for prices.
4. Free and paid plans (for example, 3 people free, unlimited on Plus).
