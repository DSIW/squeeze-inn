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
feedback, phone and desktop.

**Not in version 1:** daily puzzle, bonus rules (client wishes), accounts,
leaderboards, multiplayer, Duett mode.

## Challenges

Each level adds one idea. Proposed ladder:

| Level | New idea | Flat | Cards |
|---|---|---|---|
| 1 | Placing and turning | One small room, no walls to draw | about 4 |
| 2 | Squares that must stay free | One room, no walls to draw | about 5 |
| 3 | Drawing walls and a door | One room plus hallway | about 5 |
| 4 | A shared hallway | Two rooms | about 8 |
| 5 | Irregular outline, little space | Three rooms | about 12 |

Aim: two challenges per level. A challenge has a fixed outline, rooms, cards and
card order, and the room order is fixed. It can be replayed; the best score is
kept on the device.

Each challenge has two target scores: reaching the first **completes** it, the
second marks it **mastered**. Targets are set per challenge from test play.

Choosing between the two variants should matter through space and shape: flats
are designed tight, so a bigger piece costs room needed later. Playtests check
this.

**A flat is no larger than its cards need.** Either every piece just fits, or
nothing more can be added. Tests check it on the best game known for each
challenge: at most three unused squares per room, and no skipped card that
still fits. Free squares count as used. In a flat with walls, hallway that
the walks from the front door to each room door do not need counts as unused.
The check proves a tight game exists; it cannot prove that no looser one does,
because the search for games is not exhaustive.

## Rules for version 1

Kept from the prototype:

- Cards appear one at a time, each with two variants; you place one or skip.
- Front door first; after a room's cards you draw its walls and door.
- Whatever is outside all rooms is the hallway and stays connected.

Changed:

- **No mirroring** for now; pieces can only be turned.
- **Only the impossible is refused:** overlaps, covering a square that must stay
  free, pieces outside the flat or in a finished room, the square inside the
  front door, the hallway square in front of a finished room's door. Every door
  keeps the square on both sides of it free of furniture.
- **Only pieces that require free space need to be reachable,** such as a sofa
  or a bed: all their free squares must be reachable from the room's door.
  Pieces without free squares, such as plants, always score, even boxed in.
  From level 2 on, everything you use has a free square. Only decoration and
  clutter (plants, globe, cat things, speaker, offcuts) have none.
- **An unreachable piece of that kind is allowed.** It turns grey, says why, and
  scores nothing. The mark is provisional until the room's walls are drawn.
- **Walls must be valid,** with live feedback on what is wrong.
- **No prediction of dead ends.** A room with no pieces, or for which no valid
  walls can be drawn, is left out and costs 3 points. Leaving a room out is
  always possible, so nobody gets stuck.
- **Undo** reaches any step in the current room. Finished rooms stay finished.
- Score is furniture squares that count, minus 3 per room left out. No wishes.

## Requirements

### Must

| ID | Requirement | Done when |
|---|---|---|
| M1 | Every refusal and grey piece says what is wrong | No message without a cause |
| M2 | The squares that cause it are highlighted | Visible on the board for every case |
| M3 | The preview explains itself | It shows before the click whether a piece is refused or would score nothing, and why |
| M4 | Undo | Any placement or skip in the current room can be taken back |
| M5 | Level introduction | Each new rule is shown once, with an example, and can be reopened |
| M6 | Challenge list | Levels, completed, mastered and best score are visible |
| M7 | Comfortable on a phone | Names are readable; all controls work by touch and are explained for touch |
| M8 | Cards still to come are counted | The number of pieces left in this room and in later rooms is shown, never which pieces |

### Should

| ID | Requirement |
|---|---|
| S1 | Only offer door positions that are allowed |
| S2 | Label finished rooms and mark the reserved square inside the front door |
| S3 | A score breakdown, including when the total is cut off at 0 |
| S4 | Drag a piece onto the board as an alternative to tapping |

## Status

M1 to M6, M8 and S4 (dragging) are built: explanations, highlights, preview, undo, level
introductions and the challenge list, with ten challenges. M7 (phone) still
needs testing by hand.

To check by playtesting:

- Target scores come from a computer search, not from players: completing is 70%
  of the best game found, mastering 90%.
- The level 5 flats are not tight enough: in Family flat the best game found
  places the larger piece on every card.

### Rules to review

| Question | Why it matters |
|---|---|
| Should rooms have a size or shape limit? | A room may be any connected shape and size |
| Which pieces require free space? | It now decides both space and reachability; set per piece |

## Open decisions

| Decision | Proposal |
|---|---|
| Language of the first release | English first, German later |
| Levels 1 and 2 have no walls: where is the door? | The challenge gives a ready-made room with a door |
| Can undo move the front door? | No, not for now; "New attempt" does |

## Success check

With five new players: each finishes level 1 without help, can say why a move
was refused, and wants to try the next level.

## Later

- Furniture that must stand against a wall, as a new idea for a later level
- Player chooses the room order (fixed for now)
- Mirroring pieces
- **Duett mode:** two players compete on the same flat; the higher score wins.
  First version asynchronous (each plays when they like, then compare); the
  vision is playing at the same time. Each player fills their own copy of the
  flat with the same cards.
- Daily puzzle with a generator and a shareable result
- Bonus rules: client wishes, clients with personalities (cat owner, gamer)
- "Moving day": furniture must fit through the doors in the order it arrives
- Live rounds for 2 to 6 players; same-room companion app
- Scenario campaign; friend groups or leaderboards

## Specification and game

[`../squeeze-inn.allium`](../squeeze-inn.allium) matches this document. The
game does not yet; see [`../game/README.md`](../game/README.md).
