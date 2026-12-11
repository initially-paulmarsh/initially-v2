# Initially Christmas edition

## Review build

Run `npm ci`, `npm run lint`, `node --test tests/christmas.test.js`, and `npm run build` from the repository root. Set the two public Vite values from `.env.example` for a connected run. Use a staging Supabase project and a staging Netlify deployment to check the release before changing production.

## Web and shared puzzle access

1. In Supabase, verify that production already has the `is_free` column and its original partial unique index. Check the migration on staging first, then run `add_christmas_puzzle_access.sql` in the production SQL Editor before publishing the new scheduled function. The migration alone leaves current access unchanged.
2. Keep the existing Netlify client and function variables. Optionally set `CHRISTMAS_START_DATE` and `CHRISTMAS_END_DATE` in the Functions scope before deploying. These are inclusive London calendar dates. The defaults are 10 December 2026 and 31 January 2027. If a previous deployment explicitly set `CHRISTMAS_END_DATE`, remove that override or update it to `2027-01-31`.
3. Publish the approved Git commit on Netlify. Run the new `rotate-daily-puzzle` function from the Netlify site’s Functions interface if available, or wait for its next hourly invocation. The updated function applies the promotion to rows already created for the current London day. It does not need a separate data backfill.
4. Check the function log for four names in `free_categories`. Check the live website and a signed-out installed iPhone app after each has fetched today’s puzzle rows. Reopen the app or refresh the website to trigger a fresh fetch if needed. The installed app should pick up the access change on its next fetch if its version reads `is_free`. The app’s new interface requires a new build.
5. The first run outside the configured window assigns one free category for that London day. To end the offer early, change the end date to a past date on or after the configured start date and run the current scheduler again. If the promotion starts and must be canceled on that same date, set both dates to a past day and rerun. Keep the new scheduler deployed so it can safely handle dates with several promotional free flags.

## iPhone interface update

On a Mac with Xcode, use the same approved commit and the production Vite variables. Run `npm ci`, `npm run build`, `npx cap sync ios`, and `npx cap open ios`. In Xcode, confirm signing against the Initially development team and choose a marketing version and build number higher than the ones already in App Store Connect. Test the dashboard, keyboard, share sheet, and four signed-out puzzles on a device or via TestFlight. Archive and upload the build when approved, then submit the selected build in App Store Connect.

## App Store copy

**Christmas promotional text**

All four daily puzzles are free through 31 January. Guess movies, songs, books and proverbs from their initials. Four guesses per puzzle.

Use this version only while the free offer is active.

**Year-round promotional text**

Guess movies, songs, books and proverbs from their initials. Four guesses per puzzle. Play a free puzzle every day and unlock more categories by inviting friends.

**First screenshot**

Use the redesigned board with the sample movie initials **T N B C**. Headline: **Guess the movie.** Caption: **Four guesses. A fresh puzzle every day.** Leave the answer off the image. Keep the letters and headline large enough to read in App Store search results. The sample answer is *The Nightmare Before Christmas*.

## All-time leaderboard

After the existing invite and leaderboard migration, apply `add_all_time_leaderboard.sql` before publishing this build. The new screen opens on the all-time top 50, with separate weekly and friends views. All-time totals reuse weekly point values, take the best recorded solve per player and daily puzzle, and include historical signed-in scores. Equal point totals share a rank. The board remains behind sign-in, and existing display-name moderation applies. Verify the all-time and weekly boards with an existing account before release.
