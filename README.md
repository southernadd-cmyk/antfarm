# AntFarm!

A turn-based game for Switch Game Hub. Look through the glass at a colony under a garden lawn. A line of workers is hauling crumbs into a pantry that is already full. Do you spend today's pheromone points on a dry store near the surface, dig towards food, or save them for tomorrow's rain?

The player sets priorities. Individual ants choose jobs and routes. The colony waits as long as the player needs. The humour comes from ants taking office politics very seriously. “The committee has agreed to stop storing lunch in the corridor.”

## Play Backyard Lawn

Keep index.html, colony.js, farm.js and the vendor directory together. Open index.html. Enter selects. Choose automatic scanning or manual stepping with Space. In automatic mode Space pauses and resumes. Pick one of four local slots on the opening screen. The game saves orders and completed days when browser storage is available.

Finish the seventh day with everyone fed that night, at least four crumbs in reserve and morale of 70 or more. Check Advisor for forecasts, tips and a confirmed restart. Each project uses two workers for one day and takes effect that same day. Review Orders to refund the last decision before ending the day.

- Days 1–3 bring rain and then a spider. A sap trap blocks both invaders for the week. An infirmary protects morale from bites but workers still lose foraging time.
- Days 4–5 bring a beetle that can take six stored crumbs. A fungus garden produces two crumbs daily. A dormitory adds three morale daily.
- Days 6–7 give one day to stock up before the storm stops outdoor gathering. A lower granary can lose four crumbs in the storm. The upper bank stays dry.
- After the week, continue to the [40-day royal charter campaign](MANAGEMENT.md). Use Train & defend to recruit specialists or Expeditions for supplies. Settings are under Colony, Advisor and Orders.

Run `node test.cjs` for simulated switch journeys and seeded simulation checks.

## Watch colony

Choose Colony → Watch colony for a closer look on larger displays. The illustration shows the last shift. Foragers carry gold crumbs inwards and workers shelter during the storm. Buildings appear after the turn resolves. Watching never changes jobs, food or time.

The habitat uses a 3D terrain mesh with excavated chambers, tunnels, plants and original procedural Three.js insects. No downloaded insect assets are included. Three.js r160 is bundled locally under the MIT licence in vendor/THREE-LICENSE.txt. The classic build allows offline use without a module server.

Reduced motion starts the view still. Toggle motion in Settings or Watch colony. Without WebGL the farm uses a static 2D drawing refreshed on game changes. Menus and reports work independently.

