// First Rider's rules. No drawing and no browser in here: the game, the tests and the
// simulation (tools/sim.mjs) all play through this one Week class.
export const PARTS = ["motor", "belt", "cog", "bearing", "chain", "brake"];
export const OWNERS = ["palm", "greta", "twins", "odd", "nils"];
export const KINDS = ["carousel", "ferris", "ghost", "waltzer", "comet"];
// LISTEN narrows a fault to the two parts that make the same noise.
export const SOUND = { bearing: "squeal", belt: "squeal", cog: "tick", chain: "tick", motor: "hum", brake: "hum" };
export const COST = { look: 1, listen: 3, repair: 1 };
export const SLIP = 0.12; // from night three an owner sometimes breaks his habit
export const NIGHTS = [
  { rides: 2, minutes: 7, town: "Lower Muckle" },
  { rides: 3, minutes: 7, town: "Damp Norton" },
  { rides: 3, minutes: 6, town: "Great Soaking" },
  { rides: 4, minutes: 8, town: "Nether Wobbling" },
  { rides: 4, minutes: 7, town: "Upper Regret" },
  { rides: 5, minutes: 9, town: "Little Hope" },
  { rides: 5, minutes: 8, town: "World's End" },
];
export const MONEY = { start: 200, ticket: 60, repair: 40, upkeep: 100, crash: 90 };
export const FAULTY = { palm: 0.7, greta: 0.35, twins: 0.6, odd: 0.5, nils: 0.6 };

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = (r, xs) => xs[Math.floor(r() * xs.length)];
export function shuffle(r, xs) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const nextPart = (p, by) => PARTS[(PARTS.indexOf(p) + by + 6) % 6];

// What an owner says. Each misleads in one steady way that a player can learn.
// `tell` marks a night on which he breaks the habit; the game shows it in how he behaves.
export function makeRide(r, owner, slip = 0, forceFault = false) {
  let fault = forceFault || r() < FAULTY[owner] ? pick(r, PARTS) : null;
  if (owner === "nils" && fault) fault = pick(r, ["cog", "chain"]);
  const claim = fault ?? pick(r, PARTS);
  if (r() < slip) {
    return { owner, fault: fault ? null : pick(r, PARTS), says: owner === "twins" ? [claim, claim] : [], tell: true };
  }
  const other = pick(r, PARTS.filter((x) => x !== claim));
  const says = {
    palm: () => [claim], // brags about the very part he botched
    greta: () => (fault ? [fault] : []), // tells the truth
    twins: () => (r() < 0.5 ? [claim, other] : [other, claim]), // one of the two is right
    odd: () => [nextPart(claim, -1)], // always one part off
    nils: () => (fault || r() < 0.3 ? ["bucket"] : []), // bolts behind his back
  }[owner]();
  return { owner, fault, says, tell: false };
}

// The parts worth a LOOK once you know the owner.
export function suspects({ owner, says, tell }) {
  if (tell) return [];
  if (owner === "odd") return [nextPart(says[0], 1)];
  if (owner === "nils") return says.length ? ["cog", "chain"] : [];
  return [...says];
}

export class Week {
  constructor(seed, { first = false } = {}) {
    Object.assign(this, {
      seed, first, night: 0, fund: MONEY.start, trust: 1, crashes: 0, hats: 0,
      closes: {}, grudged: {}, over: null, history: [],
    });
  }
  static load(data) { return Object.assign(new Week(data.seed), data); }
  save() {
    const { rides, minutes, spent, ...rest } = this;
    return JSON.parse(JSON.stringify(rest));
  }
  startNight() {
    const n = NIGHTS[this.night];
    const r = rng((this.seed * 7919 + this.night * 104729) >>> 0);
    const lesson = this.first && this.night === 0; // the first night ever: Palm, with a botch, and Greta
    const owners = lesson ? ["palm", "greta"] : shuffle(r, OWNERS);
    let kinds = shuffle(r, KINDS.slice(0, 4));
    if (lesson) kinds = ["carousel", "ferris"];
    if (n.rides === 5) kinds = [...kinds, "comet"]; // the Comet stands last in the row
    this.minutes = n.minutes;
    this.spent = 0;
    this.rides = Array.from({ length: n.rides }, (_, k) => {
      const ride = makeRide(r, owners[k], this.night >= 2 ? SLIP : 0, lesson && k === 0);
      const grudge = (this.closes[ride.owner] ?? 0) >= 2 && !this.grudged[ride.owner] && !ride.tell;
      if (grudge) this.grudged[ride.owner] = true;
      return {
        ...ride, kind: kinds[k], truth: ride.fault, grudge,
        looked: {}, heard: undefined, repaired: [], stamp: null, crashed: false,
      };
    });
    return this.rides;
  }
  can(what) { return this.minutes >= COST[what]; }
  // Each check returns null when there is no time left for it.
  look(ride, part) {
    if (!this.can("look")) return null;
    this.minutes -= COST.look;
    return (ride.looked[part] = ride.fault === part ? "bad" : "ok");
  }
  listen(ride) {
    if (!this.can("listen")) return null;
    this.minutes -= COST.listen;
    return (ride.heard = ride.fault ? SOUND[ride.fault] : "fine");
  }
  repair(ride, part) {
    if (!this.can("repair")) return null;
    this.minutes -= COST.repair;
    this.spent += MONEY.repair;
    ride.repaired.push(part);
    ride.looked[part] = "new";
    const hit = ride.fault === part;
    if (hit) { ride.fault = null; ride.heard = undefined; }
    return hit ? "fixed" : "wasted";
  }
  stamp(ride, open) { ride.stamp = open ? "open" : "closed"; }
  ready() { return this.rides.every((x) => x.stamp); }
  // Everything the morning brings. Call once, after the last stamp.
  settle() {
    let open = 0;
    for (const ride of this.rides) {
      if (ride.stamp !== "open") { this.closes[ride.owner] = (this.closes[ride.owner] ?? 0) + 1; continue; }
      if (ride.fault) {
        ride.crashed = true;
        this.crashes++;
        this.trust = Math.max(0.4, this.trust - 0.15);
      } else open++;
    }
    const crashed = this.rides.filter((x) => x.crashed).length;
    const bill = {
      night: this.night, before: this.fund, open, crashed, trust: this.trust,
      tickets: Math.round(open * MONEY.ticket * this.trust), repairs: this.spent,
      damages: crashed * MONEY.crash, upkeep: MONEY.upkeep,
    };
    this.fund += bill.tickets - bill.repairs - bill.damages - bill.upkeep;
    bill.after = this.fund;
    this.history.push(bill);
    if (this.fund < 0) this.over = "lost";
    else if (this.night === NIGHTS.length - 1) this.over = "won";
    else this.night++;
    this.trust = Math.min(1.2, this.trust + 0.05);
    return bill;
  }
}
