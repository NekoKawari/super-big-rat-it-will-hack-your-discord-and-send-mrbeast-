# TimDLC — UI recreation

A pixel-faithful, animated recreation of the TimDLC Minecraft client UI from the reference TikTok clip.

## Run

Open `index.html` directly in a browser. No build step or local server is required.

- Click anywhere on the splash screen to enter.
- Press **Right Shift** to open or close the menu.
- Press **Escape** to close the menu.
- Use the splash dots or **Settings → Accent color** to switch themes.

The app is built on a fixed 1600 × 1000 stage and scales to fit the browser window.

## Screenshots

Final captures are in `screenshots/` at 1600 × 1000:

| File | Scene |
| --- | --- |
| `01-splash.png` | Splash screen, cyan accent |
| `02-home-toast.png` | Menu opening with the TimDLC toast |
| `03-home.png` | Home dashboard, purple accent |
| `04-visuals.png` | Visuals module grid, green accent |
| `05-visuals-expanded.png` | Expanded Jump Circles options |
| `06-settings.png` | Settings, cyan accent |
| `07-search.png` | Search for “glow”, orange accent |
| `08-profile.png` | Profile and playtime, pink accent |
| `09-friends.png` | Friends list, pink accent |
| `10-hud-closed.png` | Closed menu, in-game HUD only |

Debug captures and the screenshot/interaction scripts live in `shots/`.

## Source

| File | Contents |
| --- | --- |
| `index.html` | Page skeleton, HUD, menu shell, splash |
| `styles.css` | Layout, themes, transitions, responsive scaling |
| `app.js` | Data, rendering, navigation, settings, splash/menu flow, interactions |
| `icons.js` | SVG icon sprite, logo, avatars, full-body player |
| `assets/` | Background image and self-hosted Manrope/Poppins fonts |

## Deep links

Append a hash to open a page directly without the splash:

`index.html#home`, `#visuals`, `#settings`, `#search`, `#profile`, `#friends`

Category pages also work: `#combat`, `#movement`, `#player`, `#world`, `#hud`, `#skin`.

## Notes

- Time, FPS, ping, CPS, and session duration are simulated for the live HUD feel.
- Active module counts intentionally follow the reference UI’s counters.
- Screenshot script: `node shots/capture.mjs`
- Interaction test: `node shots/e2e.mjs`
