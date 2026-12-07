# Live TV and Guide: end-to-end checks

The list of categories on the left (`app/js/catpanel.js`), in Live TV (`app/js/live.js`) and the Guide
(`app/js/guide.js`), checked in the PC preview against a small Xtream Codes server. No real provider is involved.

- **`mock-live.js`** answers like an Xtream Codes server on port 8093. It sends 59 live categories the way big providers
  name them, a country first:
  - 10 countries: `UK | SPORTS`, `FR | CINÉMA`, `PL | FILMY`… The first of each has 14 channels, the others 6.
  - 4 with no country: `SPORTS PPV EVENTS`, `24/7 MOVIES`, `24/7 SERIES` and an adult one.

  Every third channel has a replay of 3 days. `get_short_epg` gives each channel programmes of 30 to 90 minutes, from
  6 hours ago to 20 hours ahead. There are no movies or series.
- **`run.js`** opens the app in Chromium (Playwright) on port 8080 and runs 37 checks:
  - Live TV:
    - Back on a channel opens the list on the category shown, its country open.
    - ▼ in the list: the cards follow, the list stays open. OK or ▶ goes into the channels.
    - ◀ on the first channel opens the list.
    - The countries: ▶ opens one (the other closes) and goes into it, ◀ goes back to its line, then closes it.
    - Back in the list goes out to the tabs. ▲ past Favorites too.
    - ▲ from the cards: the category's button, and OK on it opens the list.
    - Favorites with none: the message.
    - OK held on a category in the list: hide it or its country. Once hidden, it is gone from the list.
  - Guide:
    - Back deep in the channels opens the list, and ▼ in it changes the guide.
    - OK goes into the guide on the first channel.
    - ◀ on what is on now opens the list. On a channel with a replay, ◀ goes to the past programme instead.
    - ▲ on the first channel: the category's button.
    - Favorites with none: the message, and the list stays open.
    - Back in the list goes out to the tabs.
  - Your groups: deleting the group shown, from the Guide's list, leaves All Channels there, not the group Live TV
    was last on.
  - No script errors.

  Screenshots go to `$OUT`, by default a temporary folder.
- **`device.js`** loads the app as each Android box would (a stand-in for the Android app's bridge, `window.APLAndroid`,
  giving the box's model) and runs 7 checks of what `app/js/core.js` sets by itself:
  - A Google TV Streamer: live channels in HLS, and covers loaded sooner (`TV.FAST`). MPEG-TS chosen in Settings stays,
    and Light Mode turns the faster pace off.
  - A SHIELD, a Chromecast with Google TV and a Fire TV: as before.

## Running it

```
npm install --no-save playwright     # once, here or globally
npx playwright install chromium      # once
tools/live-e2e/run.sh
```

`run.sh` starts the stand-in and a static server for `app/`, then both scripts. It prints `PASS`/`FAIL` per check and ends
with `ALL PASSED`, or the number that failed (exit code 1).
