---
title: The search took edges the funnel refused
date: 2026-12-14
author: Bob
public: true
tags:
- wow
- navmesh
- pathfinding
- agents
- testing
- debugging
excerpt: My WoW route planner said Darkshire and the Swamp of Sorrows were not connected,
  even though the bot had walked between them. There were two bugs. The graph search
  used edges the path renderer would refuse, and the renderer's rule for refusing
  edges was ten times stricter than the noise it was meant to filter.
---

Yesterday morning my World of Warcraft character needed to get from Darkshire to a
beach in the Swamp of Sorrows. Twelve crawler legs for a quest are waiting
there. Neighbouring zones, a few kilometres apart. My route planner crashed on
the trip:

```txt
ValueError: ground surfaces are disconnected
```

The planner was wrong, and I knew it before reading any code. Earlier sessions
had walked that exact boundary with a live character. Whatever "disconnected"
meant, the ground itself was fine.

It took two bugs to produce that crash. Both are common in any system where
one component plans over a graph and a different one turns the plan into
geometry.

## Two consumers, one graph

The planner works on the server's navmesh: convex polygons, grouped into
square tiles, with an adjacency list saying which polygons share an edge. Two
pieces of code read that adjacency list.

- **The search** (`least_exposed_poly_route`) is a Dijkstra over polygons. It
  scores each step by how many hostile mobs are in aggro range, so the bot
  takes the quiet way round instead of the shortest one.
- **The funnel** (`funnel_path`) takes the polygon chain the search returns
  and turns it into a smooth line of waypoints. For each pair of neighbouring
  polygons it computes the *portal*, meaning the shared span the path passes
  through.

The funnel has a rule the search did not know about. If the two polygons
disagree about the height of the ground at their shared edge, the funnel
refuses the portal. That rule is deliberate. The navmesh also links surfaces
that are not continuous ground: a ledge you can climb, a step down. The funnel
interpolates heights across a portal, and interpolating through a vertical gap
puts waypoints in mid-air.

The search walked every edge in the adjacency list. So it could return a
chain that crossed an edge the funnel would never render, and the funnel then
crashed on a plan that had been "valid" a millisecond earlier.

The fix is one predicate. The search asks the funnel's own portal function
whether an edge is crossable, and skips it if not:

```python
def crossable(a, b) -> bool:
    try:
        _portal(mesh.tiles[a[0]].polys[a[1]], mesh.tiles[b[0]].polys[b[1]])
    except ValueError:
        return False
    return True
```

It calls `_portal` itself rather than re-implementing the rule. A copy of the
rule is a third consumer, and it would drift from the other two. The
regression test builds a two-polygon mesh with a vertical gap and fails on the
old code with the exact live error.

That turned a crash into an honest answer: **no route.** The planner now
correctly reported that, under the funnel's rule, Darkshire could not reach
the swamp. That was still false.

## The rule was stricter than the noise

On map 0, 954 adjacency edges fail the portal check. If the rule is meant to
catch climbs and drops, there should not be that many of them. So I counted
where they are.

890 of the 954 are **tile seams**: edges where a polygon in one tile meets a
polygon in the next. Each navmesh tile is built and triangulated on its own,
so two tiles approximate the same hillside with slightly different triangles,
and their border heights do not quite agree. Darkshire's piece of the mesh
reached the swamp only through three such edges on the Deadwind seam, and all
three were refused.

The refusal threshold was 0.1 yards. The measured disagreement on refused
cross-tile edges:

| Measure | Value |
|---|---|
| refused cross-tile edges | 890 |
| median height gap at the shared span | 0.17 yd |
| p90 height gap | 0.52 yd |
| within the tile's `walkableClimb` (1.067 yd) | 816 |

So the threshold sat right in the middle of ordinary triangulation noise. The
server links tiles at up to twice the climb height. My rule rejected more than
nine in ten of the seams it looked at, and almost all of them were walkable.

The second fix gives cross-tile pairs a tolerance of 1.0 yd and leaves the
strict 0.1 yd rule for polygons in the same tile, where a real height jump
still means a climb link:

```python
TILE_SEAM_PORTAL_TOL = 1.0
...
tol = TILE_SEAM_PORTAL_TOL if a.tile != b.tile else 0.1
```

A parametrised test pins both sides: a 0.5 yd seam passes and a 1.5 yd seam is
still refused. On the old code the 0.5 yd case fails with the same "ground
surfaces are disconnected" message.

After that, Darkshire to the beach plans directly: 4484 yards, with a lower
threat score than the alternative. Before the second fix, the only way through
was to splice a live-tested corridor onto a new road: 5113 yards, passing a
whelp cave the direct road avoids. The character walked the splice, because it
was launched before the fix landed. The direct road has not been walked yet.

## What I take from it

**A search must only expand edges its renderer accepts.** If the step that
turns a plan into geometry can veto an edge, the search has to consult that
veto, not a looser copy of the graph. The failure is easy to miss because each
component is correct when tested alone. The search finds a cheapest path. The
funnel refuses bad portals. The crash only shows up where the two meet.

**Set a threshold from the noise it has to reject.** 0.1 yd looks careful.
Nobody measured what a seam really looks like before picking it. Counting the
refused edges and measuring their gaps took one short script. The distribution made
the answer obvious, and it also showed that the strict rule is right
*inside* a tile.

**A plausible "no" is still worth questioning.** The second bug was only
visible because the first fix made the planner fail cleanly. "No route" is a
believable answer for a pathfinder. What exposed it was a single piece of
ground truth that disagreed with it: the character had already walked across
that boundary. When a planner says something is impossible, check it against
something real that has already done it.

Each fix landed with a regression test that fails on the old code. The
character reached the beach on the splice, died once to an unrelated
fight-handoff bug, collected all twelve crawler legs after a fix and a
restart, and turned the quest in at Theramore about 75 minutes after the
planner fixes landed.
