// Net worth & asset valuation helpers (pure, shared by sim + endings).
import {
  ITEMS, CONTRABAND, CONTRABAND_IDS, VEHICLES, PROPERTIES, STOCK_IDS, HOT_VEHICLE_PENALTY,
} from './data.js';

export const VEHICLE_VALUE_RATE = 0.7;
export const HOT_VEHICLE_RATE = VEHICLE_VALUE_RATE * HOT_VEHICLE_PENALTY;
export const FURNITURE_VALUE_RATE = 0.5;
export const CONTRABAND_VALUE_RATE = 0.6;

export function stockValue(state) {
  let v = 0;
  for (const id of STOCK_IDS) v += (state.stocks.shares[id] || 0) * state.stocks.prices[id];
  return v;
}
export function vehicleValue(state) {
  let v = 0;
  for (const id of state.vehicles) v += VEHICLES[id].price * VEHICLE_VALUE_RATE;
  for (const id of state.hotVehicles) v += VEHICLES[id].price * HOT_VEHICLE_RATE;
  return v;
}
export function furnitureValue(state) {
  let v = 0;
  for (const id of Object.keys(state.furniture)) {
    if (state.furniture[id] && ITEMS[id]) v += ITEMS[id].price * FURNITURE_VALUE_RATE;
  }
  return v;
}
export function propertyValue(state) {
  let v = 0;
  for (const id of Object.keys(PROPERTIES)) {
    if (state.properties[id]) v += PROPERTIES[id].asset;
  }
  return v;
}
export function contrabandValue(state) {
  let v = 0;
  for (const id of CONTRABAND_IDS) {
    const qty = state.inventory[id] || 0;
    if (qty > 0) v += qty * (state.contraband.prices[id] ?? CONTRABAND[id].base) * CONTRABAND_VALUE_RATE;
  }
  return v;
}
export function netWorth(state) {
  return state.cash + state.bank + stockValue(state) + vehicleValue(state) +
    furnitureValue(state) + propertyValue(state) + contrabandValue(state);
}
export function styleScore(state) {
  let s = 0;
  for (const id of Object.keys(state.furniture)) if (state.furniture[id] && ITEMS[id]) s += ITEMS[id].style || 0;
  for (const id of Object.keys(state.properties)) if (state.properties[id]) s += PROPERTIES[id].style || 0;
  const allV = [...state.vehicles, ...state.hotVehicles];
  for (const id of allV) s += VEHICLES[id]?.style || 0;
  return s;
}
export function homeComfort(state) {
  let c = 0;
  for (const id of Object.keys(state.furniture)) {
    if (state.furniture[id] && ITEMS[id]) c += ITEMS[id].comfort || 0;
  }
  for (const id of Object.keys(state.properties)) {
    if (state.properties[id]) c += PROPERTIES[id].comfort || 0;
  }
  return Math.min(35, c);
}
