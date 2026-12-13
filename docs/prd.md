# Squeeze Inn: product requirements (rough draft)

Squeeze Inn (working title) is an original room-furnishing puzzle. You fit
furniture cards onto a grid, then draw rooms around them so everything stays
reachable.

## Where we are

The prototype points in the right direction but is far from production:
refusals are not explained or are hard to understand, the screen has usability
problems, and several rules need another look.

## Goal of version 1

A small set of **fixed challenges** with rising complexity that a new player can
learn and finish without help.

**In:** fixed challenges, a short introduction to each new rule, undo, clear
explanations, phone and desktop.

**Not in version 1:** daily puzzle, bonus rules (client wishes), accounts,
leaderboards, multiplayer, Duett mode.

## Challenges

Each level adds one idea. Proposed ladder:

| Level | New idea | Flat | Cards |
|---|---|---|---|
| 1 | Placing, turning, mirroring | One small room, no walls to draw | about 4 |
| 2 | Squares that must stay free | One room, no walls to draw | about 5 |
| 3 | Drawing walls and a door | One room plus hallway | about 5 |
| 4 | A shared hallway | Two rooms | about 8 |
| 5 | Irregular outline, little space | Three rooms | about 12 |

Aim: two challenges per level. A challenge has a fixed outline, rooms, cards and
card order. It can be replayed; the best score is kept on the device.

## Rules for version 1

Kept from the prototype:

- Cards appear one at a time, each with two variants; you place one or skip.
- Front door first; after a room's cards you draw its walls and door.
- Whatever is outside all rooms is the hallway and stays connected.
- A move that breaks a rule is refused.

Changed:

- Score is furniture squares, minus 3 per empty room. No wishes.
- Undo is added.

## Requirements

### Must

| ID | Requirement | Done when |
|---|---|---|
| M1 | Every refusal says what is wrong and what to do | Each message below is replaced; no generic "try another spot" |
| M2 | The offending squares are highlighted | Every refusal marks them on the board |
| M3 | The preview explains itself | A red preview shows its reason before the click |
| M4 | Undo | The last placement or skip in the current room can be taken back |
| M5 | Level introduction | Each new rule is shown once, with an example, and can be reopened |
| M6 | Challenge list | Levels, completion and best score are visible |
| M7 | Comfortable on a phone | Names are readable; all controls work by touch and are explained for touch |

### Should

| ID | Requirement |
|---|---|
| S1 | Live feedback while drawing walls: what is still missing |
| S2 | Only offer door positions that are allowed |
| S3 | Label finished rooms and mark the reserved square inside the front door |
| S4 | A score breakdown, including when the total is cut off at 0 |
| S5 | Drag a piece onto the board as an alternative to tapping |

## Known problems in the prototype

Found by reading the code and screenshots. Playtest findings still need adding.

### Explanations

| Today | Problem | Proposed |
|---|---|---|
| "No legal room could be drawn around that. Try another spot." | Gives no reason | Name the cause: hallway cut off, door blocked, no space for later rooms, piece unreachable |
| "These walls would cut the hallway in two." | Does not show where | Highlight the cut-off squares |
| "The remaining rooms would no longer fit." | Unclear how much space is needed | "Leave space for 2 more rooms of at least 4 squares" and highlight what is free |
| "Keep the square inside the front door free." | The square is not marked beforehand | Mark it from the start |
| "That square has to stay free for another piece." | Does not say which piece | Name and highlight it |

### Usability

- If several things are wrong with a placement, only the last one found is reported.
- An old message stays on screen after turning a piece or changing variant.
- A piece is positioned by its top-left corner, which may be an empty square.
- Skip cannot be taken back.
- Instructions say "click", and the two-tap placing on touch is not explained.
- Furniture names are tiny and overflow on a phone.

### Rules to review

| Question | Why it matters |
|---|---|
| Should empty rooms still be drawn? | They become tiny 4-square rooms squeezed into corners |
| Should rooms have a size or shape limit? | A room may be any connected shape and size |
| Without wishes, is choosing a variant still interesting? | Bigger scores more; the only cost is space |
| Is "one free square beside it" enough access? | A large piece counts as reachable from one corner |
| May the dead-end check refuse a legal move? | The search is limited, so it sometimes does; players will see it as a bug |

Fixed challenges help with the last one: each can be checked in advance, and
the search can be made exhaustive for small levels.

## Open decisions

| Decision | Proposal |
|---|---|
| How far does undo reach? | Any step in the current room, unlimited. Closed rooms stay closed |
| Does undo conflict with "one card at a time"? | Accept it: replays already reveal the order |
| Keep "Suggest walls"? | Keep as an optional hint, not on levels 1 to 3 |
| Target scores per challenge (for example three stars)? | Decide after the first playtest |
| Language of the first release | English first, German later |

## Success check

With five new players: each finishes level 1 without help, can say why a move
was refused, and wants to try the next level.

## Later

- **Duett mode:** two players. Still to be defined: one shared flat or two,
  cooperative or competing, same device or online.
- Daily puzzle with a generator and a shareable result
- Bonus rules: client wishes, clients with personalities (cat owner, gamer)
- "Moving day": furniture must fit through the doors in the order it arrives
- Live rounds for 2 to 6 players; same-room companion app
- Scenario campaign; friend groups or leaderboards

## Not yet reflected elsewhere

[`../squeeze-inn.allium`](../squeeze-inn.allium) still describes the daily
puzzle with wishes and without undo. It is updated once this draft is agreed.
