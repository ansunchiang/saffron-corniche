// The three-race Grand Prix cup: points per finishing place, running totals, cup standings and
// the reversed grid for the next race. Pure.

import { GP_POINTS, TRACKS } from './track-data.js';

export function createCup(playerDriver) {
  return { playerDriver, round: 0, totals: [0, 0, 0, 0, 0, 0], history: [] };
}

export function pointsForPlace(place) {
  return GP_POINTS[place - 1] || 0;
}

/** Adds a race's results (sorted best first, each with .driver) to the cup and moves to the next round. */
export function recordCupRace(cup, results) {
  const awarded = results.map((r, i) => ({ driver: r.driver, place: i + 1, points: pointsForPlace(i + 1) }));
  for (const a of awarded) cup.totals[a.driver] += a.points;
  cup.history.push(awarded);
  cup.round++;
  return awarded;
}

export function cupStandings(cup) {
  return cup.totals.map((points, driver) => ({ driver, points }))
    .sort((a, b) => b.points - a.points || lastPlace(cup, a.driver) - lastPlace(cup, b.driver));
}

function lastPlace(cup, driver) {
  const last = cup.history[cup.history.length - 1];
  const row = last && last.find((a) => a.driver === driver);
  return row ? row.place : 9;
}

export const cupFinished = (cup) => cup.round >= TRACKS.length;

/** Next race grid: the cup leader starts at the back, the last starts on pole. */
export function cupGridOrder(cup) {
  return cupStandings(cup).map((s) => s.driver).reverse();
}
