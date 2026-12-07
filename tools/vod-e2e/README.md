# Movies and Series pages: end-to-end checks

APL TV's Movies and Series tabs (`app/js/vod.js`) checked in the PC preview, against a small Xtream Codes server.
No real provider is involved.

- **`mock-xtream.js`** answers like an Xtream Codes server on port 8092. It sends 20 movie categories the way providers
  name them, 6 movies in each:
  - Languages: `EN | ACTION`, `FR | ACTION`, `PL | FILMY AKCJI`.
  - Quality: `4K | ACTION`, `4K | UHD MOVIES`.
  - Services and collections: `NETFLIX MOVIES`, `DISNEY+ MOVIES`, `MARVEL COLLECTION`, `ROCKY SAGA`.
  - Kids, adult, and one that fits nowhere (`EN | MISC`).

  It also sends 6 series categories. Three films are in both `EN | ACTION` and `4K | ACTION`, so they are one title with
  two versions.
- **`run.js`** opens the app in Chromium (Playwright) on port 8080 and runs 86 checks:
  - The browse page's sections and their order. A genre gathers every language and quality, and a provider's
    category can be in several sections. Every category also appears as the provider sends it, with its count.
  - Moving with the remote: Down from the tabs, Up back to them, and the tile right under the one you were on.
  - A genre's page:
    - Two versions of a film show as one cover.
    - The 4K Only and Language filters, and the message when nothing matches.
    - Sort.
    - Left/Right on the title to the next genre, keeping the filters.
    - A title's page, then Back to the same cover.
    - Back, then Back again deep in the covers.
  - A collection's page and a provider category's page, which keeps the provider's order.
  - OK held on a provider's category:
    - The menu opens.
    - Hiding the category takes it out of the page and out of its genre.
  - A title you hide gives no cover to its genre's tile.
  - Adult categories only appear when turned on.
  - The Series tab.
  - No script errors.

  Screenshots go to `$OUT`, by default a temporary folder.
- **`pause.js`** plays a movie with a stand-in for the Android app's player (a fake `window.APLAndroid`, as
  `app/js/android.js` sees ExoPlayer) and moves the page's clock on by hand. It runs 7 checks:
  - Paused for 3 minutes, then played again: the movie goes on from where it was and is not opened again. Before
    1.4.22, the stall watchdog took the pause for a frozen picture ("no picture for 180 s") and reloaded the stream.
  - The same while the player was buffering during the pause.
  - A picture that really freezes for 25 s while playing is still opened again.

## Running it

```
npm install --no-save playwright     # once, here or globally
npx playwright install chromium      # once
tools/vod-e2e/run.sh
```

`run.sh` starts the stand-in and a static server for `app/`, then both scripts. It prints `PASS`/`FAIL` per check and
ends with `ALL PASSED`, or the number that failed (exit code 1).
