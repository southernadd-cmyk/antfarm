# Following a worker

End a day. Choose Colony → Worker log to read each worker’s most recent shift. Next and Previous wrap. Trail map reports food and alarm strength on a 0–100 scale. Bright mint markers indicate stronger food signals. Red means alarm dominates. The numbers remain available without colour, animation or WebGL.

## Who decides what?

The player sets the priority and commissions rooms. The colony reserves labour for essential tasks and limits recruitment using brood demand, fatigue, hunger, morale, facilities and threats. Workers claim these openings in a seeded order. The remaining ants are free to forage or shelter. This keeps a funded chamber from being abandoned halfway through construction.

Inside a shift, workers act on a shared event queue. A worker can read an earlier worker’s trail before the day ends. Each job has a bounded route through the executable graph in colony.js. The game saves the latest trace per worker alongside stamina and the three shared pheromone fields. The 3D view repeats travel along the selected routes. It does not advance time or replay every event.

```mermaid
flowchart TD
  Sense --> Claim
  Claim --> Excavate --> Brace["Shore up"] --> Finish["Finish chamber"] --> Return
  Claim --> Fetch["Fetch meal"] --> Carry["Carry meal"] --> Feed["Feed brood"] --> Return
  Claim --> Rest["Seek bed"] --> Recover --> Return
  Claim --> Respond
  Respond --> Guard["Guard gate"] --> Signal["Signal danger"] --> Return
  Respond --> Treat["Treat bites"] --> Return
  Claim --> Cultivate --> Harvest --> Store["Store crop"] --> Return
  Claim --> Cover["Take cover"] --> Huddle --> Return
  Claim --> Explore --> Check["Inspect patch"]
  Claim --> Follow["Follow trail"] --> Check
  Check --> Warn
  Warn --> Reroute --> Check
  Warn --> Retreat
  Check --> Retreat --> Return
  Check --> Collect --> Lay["Lay trail"] --> Haul
  Haul --> Wait --> Unload
  Haul --> Unload --> Return
  Return --> Done
```

## Feedback rules

Fuzzy membership functions map needs to the interval 0–1. Minimum combines simultaneous requirements and maximum selects strongest competing needs. Workers rank actions by drive, aptitude, previous role and stamina. The best available action wins. Balancing these weights is ongoing.

Each patch has a limited supply. Recruitment favours safe, well-marked, quiet paths. Exploration favours quiet paths with weak food signals. A successful collector reinforces the route and a warning suppresses it. Both signals decay each tick. Congestion makes later workers spread out. One retry is allowed before retreat. Strong trails on the log route can help guarded workers evade a spider. The lower tunnel bonus requires actual deliveries from the log.

Run node test.cjs for action coverage, trail interventions, fatigue, deterministic saves, switch journeys and scenario outcomes. Run review.cjs with Playwright and Chrome to capture the visual checks used by the pull request.
