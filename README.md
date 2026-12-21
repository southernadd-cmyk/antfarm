# AntFarm!

A turn-based game for Switch Game Hub. Look through the glass at a colony under a garden lawn. A line of workers is hauling crumbs into a pantry that is already full. Do you spend today's pheromone points on a dry store near the surface, dig towards food, or save them for tomorrow's rain?

The player sets priorities. Individual ants choose jobs and routes. The colony waits as long as the player needs. The humour comes from ants taking office politics very seriously. “The committee has agreed to stop storing lunch in the corridor.”

## Play Backyard Lawn

Keep index.html, colony.js, farm.js and the vendor directory together. Open index.html. Enter selects. Choose automatic scanning or manual stepping with Space. In automatic mode Space pauses and resumes. Pick one of four local slots on the opening screen. The game saves orders and completed days when browser storage is available.

Finish the seventh day with everyone fed that night, at least four crumbs in reserve and morale of 70 or more. Check Advisor for forecasts, tips and a confirmed restart. Each project uses two workers for one day and takes effect that same day. Review Orders to refund the last decision before ending the day.

- Days 1–3 bring rain and then a spider. A sap trap blocks both invaders for the week. An infirmary protects morale from bites but workers still lose foraging time.
- Days 4–5 bring a beetle that can take six stored crumbs. A fungus garden produces two crumbs daily. A dormitory adds three morale daily.
- Days 6–7 give one day to stock up before the storm stops outdoor gathering. A lower granary can lose four crumbs in the storm. The upper bank stays dry.
- Continue in free play after either result. The week result stays available under Advisor. Existing saves beyond day seven without a result stay in free play.

Run `node test.cjs` for simulated switch journeys and seeded simulation checks.

## Watch colony

Choose Colony → Watch colony for a closer look on larger displays. The illustration shows the last shift. Foragers carry gold crumbs inwards and workers shelter during the storm. Buildings appear after the turn resolves. Watching never changes jobs, food or time.

The cutaway combines Canvas 2D soil, chambers and tunnels with original procedural Three.js insects. No downloaded insect assets are included. Three.js r160 is bundled locally under the MIT licence in vendor/THREE-LICENSE.txt. The classic build allows offline use without a module server.

Reduced motion starts the view still. Toggle motion in Settings or Watch colony. Without WebGL the farm uses a static 2D drawing refreshed on game changes. Menus and reports work independently.

## Development sequence

1. **AF00 · Scan Lab** — Try one day with sample data. Build → Food → Granary → site → Confirm. Test cancelling, undoing, hearing the report and ending the day. Count selections and advances separately. Record missed stops, waiting, fatigue and whether players can recover unaided. Test real switches before committing to the menu structure.
2. **AF01 · Colony rules** — Implement a seeded graph of chambers and tunnels. Forecast → plan → resolve → report. Validate and log orders, refund undo, bank unused points up to a cap and save locally per profile. Resolution must give identical results with animations skipped. Explain changes in food, brood and morale in words.
3. **AF02 · Backyard Lawn** — Try seven days with a queen, nursery, granary, fungus garden, dormitory and infirmary. Prepare for rain and a spider. Compare a short exposed food route with a longer sheltered one. Offer advisor suggestions and let the player continue after setbacks. Check whether different plans can keep the brood fed through the final storm.
4. **AF03 · Glass farm** — Render the same graph in Three.js. Show ants carrying food, resting and moving brood. Keep the whole game operable through HTML and a text summary. Check individual [Mint insect assets](https://mint.gg/free-3d-insect-models) for provenance, mesh cost and rigging before importing. Test instanced workers on low-end devices.
5. **AF04 · Hub integration** — Verify preference inheritance, selected voice, parking, brake, keyboard access, reduced motion, save isolation and return to Hub against the [Hub specification](https://github.com/southernadd-cmyk/switch/blob/main/accessibility.md). Test with switch players and assistive technology before listing.

Research, seasonal campaigns, extra gardens and asynchronous shared colonies can follow once solo play works.

## Status

Playable AF03 prototype with animated insects. Physical switch testing and Hub integration remain open. No live Hub release or accessibility certification.
