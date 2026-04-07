import type { HousingPropertyWithSpecs } from "@/types/housing";
import { formatPrice } from "./properties";

/**
 * Builds a human-readable AI knowledge document from a property + its specs.
 * This document is injected into every property-chat system prompt so the AI
 * can answer questions accurately without hallucinating.
 *
 * Improvement over the plan: rather than injecting raw JSON, we format it as
 * structured prose that LLMs comprehend more reliably.
 */
export function buildKnowledgeDocument(property: HousingPropertyWithSpecs): string {
  const specs = property.specs;
  const lines: string[] = [];

  // Header
  lines.push(`PROPERTY: ${property.title}`);
  lines.push(`ADDRESS: ${property.address}`);
  lines.push(`TYPE: ${formatListingType(property.listing_type)} | PRICE: ${formatPrice(property)} | BEDROOMS: ${property.bedrooms} | BATHROOMS: ${property.bathrooms}`);

  if (property.building_size_sqm) lines.push(`FLOOR AREA: ${property.building_size_sqm} sqm`);
  if (property.plot_size_sqm) lines.push(`PLOT SIZE: ${property.plot_size_sqm} sqm`);
  lines.push(`VERIFIED BY BEEBOP: ${property.verified ? "Yes" : "No"}`);

  if (property.description) {
    lines.push(`\nOVERVIEW:\n${property.description}`);
  }

  if (!specs) {
    lines.push("\nFull specifications not yet available for this property.");
    return lines.join("\n");
  }

  // Rooms
  if (specs.rooms && specs.rooms.length > 0) {
    lines.push("\nROOMS:");
    for (const room of specs.rooms) {
      const dims = room.width_m && room.length_m
        ? ` ${room.width_m}m × ${room.length_m}m`
        : "";
      const height = room.height_m ? `, ${room.height_m}m ceiling` : "";
      const floor = room.flooring ? `, ${room.flooring} floor` : "";
      lines.push(`- ${room.name}:${dims}${height}${floor}${room.notes ? " — " + room.notes : ""}`);
    }
  }

  // Power
  if (specs.power) {
    const p = specs.power;
    const parts: string[] = [];
    if (p.grid_hrs_avg != null) parts.push(`grid ${p.grid_hrs_avg}hrs/day`);
    if (p.generator_kva) parts.push(`${p.generator_kva}KVA generator`);
    if (p.inverter) parts.push("inverter backup");
    if (p.solar) parts.push("solar panels");
    if (p.avg_monthly_bill) parts.push(`avg bill ₦${p.avg_monthly_bill.toLocaleString("en-NG")}/month`);
    if (parts.length) lines.push(`\nPOWER: ${parts.join(", ")}.`);
  }

  // Water
  if (specs.water) {
    const w = specs.water;
    const parts: string[] = [];
    if (w.source) parts.push(w.source);
    if (w.borehole_depth_m) parts.push(`borehole ${w.borehole_depth_m}m deep`);
    if (w.storage_liters) parts.push(`${w.storage_liters}L storage tank`);
    if (w.pressure) parts.push(`${w.pressure} pressure`);
    if (parts.length) lines.push(`\nWATER: ${parts.join(", ")}.`);
  }

  // Security
  if (specs.security) {
    const s = specs.security;
    const parts: string[] = [];
    if (s.gated_estate) parts.push("gated estate");
    if (s.guards_24hr) parts.push("24hr security guards");
    if (s.cctv) parts.push("CCTV");
    if (s.perimeter_wall_m) parts.push(`${s.perimeter_wall_m}m perimeter wall`);
    if (s.electric_fence) parts.push("electric fence");
    if (parts.length) lines.push(`\nSECURITY: ${parts.join(", ")}.`);
  }

  // Parking
  if (specs.parking) {
    const pk = specs.parking;
    const covered = pk.covered_slots ?? 0;
    const open = pk.open_slots ?? 0;
    lines.push(`\nPARKING: ${covered} covered + ${open} open = ${covered + open} spaces total.`);
  }

  // Internet
  if (specs.internet) {
    const i = specs.internet;
    const parts: string[] = [];
    if (i.fibre) parts.push("fibre internet available");
    if (i.providers?.length) parts.push(`providers: ${i.providers.join(", ")}`);
    if (i.avg_speed_mbps) parts.push(`${i.avg_speed_mbps}Mbps`);
    if (!i.fibre) parts.push("no fibre, mobile internet only");
    if (parts.length) lines.push(`\nINTERNET: ${parts.join(", ")}.`);
  }

  // Finishes
  if (specs.finishes) {
    const f = specs.finishes;
    const parts: string[] = [];
    if (f.wall_finish) parts.push(f.wall_finish);
    if (f.ceiling_type) parts.push(f.ceiling_type);
    if (f.kitchen_fittings) parts.push(`kitchen: ${f.kitchen_fittings}`);
    if (f.bathroom_fittings) parts.push(`bathrooms: ${f.bathroom_fittings}`);
    if (parts.length) lines.push(`\nFINISHES: ${parts.join(", ")}.`);
  }

  // Compound
  if (specs.compound) {
    const c = specs.compound;
    const parts: string[] = [];
    if (c.boys_quarter) parts.push(`boys quarter (${c.bq_rooms ?? 1} room${(c.bq_rooms ?? 1) > 1 ? "s" : ""})`);
    if (c.garden) parts.push("garden");
    if (c.swimming_pool) parts.push("swimming pool");
    if (c.fence_type) parts.push(c.fence_type);
    if (parts.length) lines.push(`\nCOMPOUND: ${parts.join(", ")}.`);
  }

  // Access
  if (specs.access) {
    const a = specs.access;
    const parts: string[] = [];
    if (a.road_type) parts.push(`${a.road_type} road`);
    if (a.road_condition) parts.push(`condition: ${a.road_condition}`);
    if (a.nearest_major_road) parts.push(`near ${a.nearest_major_road}`);
    if (a.flood_risk === false) parts.push("no flood risk");
    if (a.flood_risk === true) parts.push("some flood risk in rainy season");
    if (parts.length) lines.push(`\nACCESS: ${parts.join(", ")}.`);
  }

  // Neighbourhood
  if (specs.neighbourhood) {
    const n = specs.neighbourhood;
    const parts: string[] = [];
    if (n.nearby_schools?.length) parts.push(`schools: ${n.nearby_schools.join(", ")}`);
    if (n.hospitals?.length) parts.push(`hospitals: ${n.hospitals.join(", ")}`);
    if (n.markets?.length) parts.push(`markets/malls: ${n.markets.join(", ")}`);
    if (n.landmarks?.length) parts.push(`landmarks: ${n.landmarks.join(", ")}`);
    if (n.noise_level) parts.push(`noise level: ${n.noise_level}`);
    if (parts.length) lines.push(`\nNEIGHBOURHOOD: ${parts.join(" | ")}.`);
  }

  // Amenities quick list
  if (property.amenities?.length) {
    lines.push(`\nKEY AMENITIES: ${property.amenities.join(", ")}.`);
  }

  return lines.join("\n");
}

function formatListingType(type: string): string {
  switch (type) {
    case "shortlet": return "Short-let";
    case "sale": return "For Sale";
    case "rent": return "For Rent";
    default: return type;
  }
}
