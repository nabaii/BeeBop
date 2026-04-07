-- ─────────────────────────────────────────────────────────────────────────────
-- BeeBop Housing — Seed Data (8 Abuja properties)
-- Run in Supabase SQL Editor after the housing schema migration.
-- ─────────────────────────────────────────────────────────────────────────────

-- ─── Properties ───────────────────────────────────────────────────────────────

insert into housing_properties (
  id, listing_type, status, title, address, area, city,
  lat, lng, price, price_period,
  bedrooms, bathrooms, building_size_sqm, plot_size_sqm,
  description, amenities, thumbnail_url, verified, knowledge_document
) values

-- 1. Premium Maitama shortlet
(
  'a1000000-0000-0000-0000-000000000001',
  'shortlet', 'active',
  'Luxury 3-Bedroom Apartment, Maitama',
  'Plot 12, Libreville Street, Maitama, Abuja',
  'Maitama', 'Abuja',
  9.0820, 7.4920,
  120000, 'per_night',
  3, 3, 180, null,
  'Tastefully furnished 3-bedroom apartment on the 4th floor of a serviced building in the heart of Maitama. Uninterrupted power, fast fibre internet, and a stunning city view.',
  array['wifi', 'generator', 'security', 'cctv', 'parking', 'elevator', 'air_conditioning'],
  null, true,
  E'PROPERTY: Luxury 3-Bedroom Apartment, Maitama\nADDRESS: Plot 12, Libreville Street, Maitama, Abuja\nTYPE: Short-let | PRICE: ₦120,000/night | BEDROOMS: 3 | BATHROOMS: 3\nFLOOR AREA: 180 sqm\n\nROOMS:\n- Master bedroom: 5.0m × 4.2m, 3m ceiling, marble-tile floor, ensuite, walk-in wardrobe\n- Bedroom 2: 4.0m × 3.5m, 3m ceiling, parquet floor, ensuite\n- Bedroom 3: 3.8m × 3.2m, 3m ceiling, parquet floor, ensuite\n- Living/Dining: 7.5m × 5.0m, open-plan, ceramic tile\n- Kitchen: fully fitted, granite countertops, gas + induction hobs\n\nPOWER: Estate has 24hr generator backup; apartments have dedicated inverter (4-hour autonomy). Grid power averages 18hrs/day.\n\nWATER: Mains supply supplemented by borehole. Constant water pressure.\n\nSECURITY: 24hr security guards, CCTV, access-controlled entry lobby, on-site estate management.\n\nPARKING: 2 reserved covered spaces in basement car park.\n\nINTERNET: Fibre-to-building (Spectranet + MainOne), 100Mbps dedicated line. WiFi in all rooms.\n\nFINISHES: Marble floors in common areas, POP ceilings, Italian kitchen cabinets, Grohe bathroom fittings, floor-to-ceiling windows.\n\nACCESS: Off Libreville Street, excellent tarred road, 5 mins from Hilton Hotel, no flood risk.\n\nNEIGHBOURHOOD: Walking distance to restaurants and embassies. 2km to Transcorp Hilton, 3km to Wuse Market, 8km to airport. Quiet, high-security neighbourhood.\n\nCHECK-IN: Flexible (confirm with host). Minimum stay: 1 night.'
),

-- 2. Mid-range Jahi shortlet
(
  'a1000000-0000-0000-0000-000000000002',
  'shortlet', 'active',
  'Cosy 2-Bedroom Flat, Jahi',
  '7 Yusuf Maitama Sule Road, Jahi District, Abuja',
  'Jahi', 'Abuja',
  9.0560, 7.4370,
  65000, 'per_night',
  2, 2, 110, null,
  'Clean and well-maintained 2-bedroom flat in Jahi, close to Jabi Lake Mall. Great for couples, small families, or business travellers.',
  array['wifi', 'generator', 'security', 'parking', 'air_conditioning'],
  null, true,
  E'PROPERTY: Cosy 2-Bedroom Flat, Jahi\nADDRESS: 7 Yusuf Maitama Sule Road, Jahi District, Abuja\nTYPE: Short-let | PRICE: ₦65,000/night | BEDROOMS: 2 | BATHROOMS: 2\nFLOOR AREA: 110 sqm\n\nROOMS:\n- Master bedroom: 4.5m × 3.8m, 2.8m ceiling, tiles, ensuite\n- Bedroom 2: 3.5m × 3.0m, 2.8m ceiling, tiles, shared bath\n- Living room: 5.5m × 4.0m\n- Kitchen: fitted kitchen with gas cooker, microwave\n\nPOWER: 20KVA diesel generator on estate, runs 24hrs. Inverter backup in flat (2 hours). Grid averages 12hrs/day.\n\nWATER: Borehole (80m deep), 2,000L overhead tank. Reliable supply.\n\nSECURITY: Gated estate, 24hr security, CCTV at gate. No perimeter camera inside compound.\n\nPARKING: 1 covered slot + 2 open slots in compound.\n\nINTERNET: Spectranet WiFi, 30Mbps, usually stable.\n\nFINISHES: Ceramic floor tiles, POP ceiling, standard Nigerian kitchen finishes.\n\nACCESS: Tarred road, good condition. 5-min drive to Jabi Lake Mall, 10 mins to Transcorp Hilton.\n\nNEIGHBOURHOOD: Jabi Lake Mall 1.5km, Jahi Ultra Modern Market 2km, nearest hospital 3km, quiet residential area, low noise level.'
),

-- 3. Wuse 2 shortlet (budget)
(
  'a1000000-0000-0000-0000-000000000003',
  'shortlet', 'active',
  'Smart 1-Bedroom Studio, Wuse 2',
  '14B Aminu Kano Crescent, Wuse 2, Abuja',
  'Wuse 2', 'Abuja',
  9.0698, 7.4757,
  35000, 'per_night',
  1, 1, 55, null,
  'Modern studio apartment in the business heart of Wuse 2. Ideal for solo travellers and short-term business stays.',
  array['wifi', 'generator', 'security', 'air_conditioning'],
  null, true,
  E'PROPERTY: Smart 1-Bedroom Studio, Wuse 2\nADDRESS: 14B Aminu Kano Crescent, Wuse 2, Abuja\nTYPE: Short-let | PRICE: ₦35,000/night | BEDROOMS: 1 | BATHROOMS: 1\nFLOOR AREA: 55 sqm\n\nROOMS:\n- Bedroom/Studio: 5.0m × 4.5m, combined sleeping and living area\n- Kitchenette: 2.5m × 2.0m, electric cooker, microwave, fridge\n- Bathroom: shower unit\n\nPOWER: 15KVA generator, runs from 7am–11pm. Grid power 10–14hrs/day. No dedicated inverter.\n\nWATER: Estate borehole, 1,500L overhead tank. Occasional pressure issues during peak hours.\n\nSECURITY: Secured compound, gate man 24hrs, no CCTV.\n\nPARKING: 1 open space.\n\nINTERNET: MTN fibre, 20Mbps shared.\n\nACCESS: Off Aminu Kano Crescent, one of Abuja''s main business corridors. Excellent road.\n\nNEIGHBOURHOOD: Wuse 2 Business District — banks, restaurants, and shops within walking distance. 5 mins to Banex Plaza, 10 mins to Cedarcrest Hospital.'
),

-- 4. 3-bed Wuse 2 shortlet (mid-luxury)
(
  'a1000000-0000-0000-0000-000000000004',
  'shortlet', 'active',
  'Spacious 3-Bedroom Terrace, Wuse 2',
  '21 Gana Street, Wuse 2, Abuja',
  'Wuse 2', 'Abuja',
  9.0710, 7.4800,
  85000, 'per_night',
  3, 3, 200, 350,
  'Three-storey terrace duplex in Wuse 2 with a private compound. Great for families or corporate groups needing space.',
  array['wifi', 'generator', 'inverter', 'security', 'cctv', 'parking', 'air_conditioning', 'garden'],
  null, true,
  E'PROPERTY: Spacious 3-Bedroom Terrace, Wuse 2\nADDRESS: 21 Gana Street, Wuse 2, Abuja\nTYPE: Short-let | PRICE: ₦85,000/night | BEDROOMS: 3 | BATHROOMS: 3\nFLOOR AREA: 200 sqm | PLOT: 350 sqm\n\nROOMS:\n- Master bedroom (top floor): 5.5m × 4.5m, ensuite, balcony\n- Bedroom 2: 4.0m × 3.5m, ensuite\n- Bedroom 3: 3.8m × 3.2m, ensuite\n- Large living room: 7.0m × 5.5m with dining area\n- Kitchen: semi-open, granite tops, gas + electric\n\nPOWER: 25KVA generator + 5KVA inverter. Grid 15hrs/day. Effectively uninterrupted power.\n\nWATER: Independent borehole, 2,500L tank, strong pressure.\n\nSECURITY: Private compound, 3m fence, 24hr security, CCTV at gate and driveway.\n\nPARKING: 3 open spaces in private compound.\n\nINTERNET: Fibre (Spectranet), 50Mbps dedicated.\n\nCOMPOUND: Small garden, boys quarter (1 room), lockable gate.\n\nACCESS: Gana Street — excellent road, no flooding.\n\nNEIGHBOURHOOD: Wuse 2 — central location, 5 mins to Transcorp Hilton, 3 mins to Banex Plaza.'
),

-- 5. 4-bed house for sale in Katampe Extension
(
  'a1000000-0000-0000-0000-000000000005',
  'sale', 'active',
  '4-Bedroom Detached House, Katampe Extension',
  'Plot 44, Katampe Extension, Abuja',
  'Katampe Extension', 'Abuja',
  9.0850, 7.4200,
  180000000, 'total',
  4, 4, 350, 750,
  'Brand-new 4-bedroom detached house on a 750sqm plot in the serene and rapidly developing Katampe Extension. C of O title document available.',
  array['generator', 'borehole', 'security', 'boys_quarter', 'garden', 'large_compound'],
  null, true,
  E'PROPERTY: 4-Bedroom Detached House, Katampe Extension\nADDRESS: Plot 44, Katampe Extension, Abuja\nTYPE: For Sale | PRICE: ₦180,000,000 | BEDROOMS: 4 | BATHROOMS: 4\nFLOOR AREA: 350 sqm | PLOT: 750 sqm\nTITLE: Certificate of Occupancy (C of O) — held in escrow with partner law firm\n\nROOMS:\n- Master suite (first floor): 6.0m × 5.0m, walk-in wardrobe, ensuite with soaking tub + shower\n- Bedroom 2: 4.5m × 4.0m, ensuite\n- Bedroom 3: 4.5m × 4.0m, ensuite\n- Bedroom 4: 4.0m × 3.5m, ensuite\n- Ground floor: reception (8m × 6m), formal sitting (5m × 4m), dining, kitchen, guest WC\n\nPOWER: Prepared for 30KVA generator (not included in price). Grid supply via dedicated transformer 150m away. Grid averages 14hrs.\n\nWATER: Borehole on plot (100m deep), 3,000L overhead + 5,000L underground tanks.\n\nSECURITY: Fully fenced (3.5m block fence), electric gate, prepared for CCTV installation.\n\nPARKING: 4-car garage + open compound for additional vehicles.\n\nCOMPOUND: 2-room boys quarter, large landscaped garden, paved driveway.\n\nFINISHES: Italian tiles throughout, imported kitchen cabinets, high-quality sanitary fittings (Roca/Kohler).\n\nACCESS: Estate road, well-maintained, 10 mins to Airport Road expressway, no flood history.\n\nNEIGHBOURHOOD: Quiet upscale estate, 3km from Jabi Lake Mall, 5km from American University of Nigeria, 15km from city centre. Rapidly appreciating value.\n\nNOTE: This is a sale listing. Title documents are held in escrow by our partner law firm. Site visits available via our verified agent network.'
),

-- 6. Land for sale in Lugbe
(
  'a1000000-0000-0000-0000-000000000006',
  'sale', 'active',
  '600sqm Residential Land, Lugbe Phase 2',
  'Plot 18, Lugbe Phase 2, Airport Road, Abuja',
  'Lugbe', 'Abuja',
  8.9800, 7.3800,
  18000000, 'total',
  0, 0, null, 600,
  'Prime 600sqm residential plot in Lugbe Phase 2, close to the airport. Deed of Assignment and survey plan available.',
  array['fenced'],
  null, true,
  E'PROPERTY: 600sqm Residential Land, Lugbe Phase 2\nADDRESS: Plot 18, Lugbe Phase 2, Airport Road, Abuja\nTYPE: Land for Sale | PRICE: ₦18,000,000 | SIZE: 600 sqm\nTITLE: Deed of Assignment with survey plan — held in escrow with partner law firm\n\nSITE DETAILS:\n- Plot dimensions: approx 20m frontage × 30m depth\n- Terrain: flat, no significant elevation changes\n- Setback: 6m from road (FCT standard)\n- Services at plot boundary: electricity poles, road drainage\n\nACCESS: Tarred access road, well-maintained. Main road is Airport Road, one of Abuja''s major arterials. No flooding history.\n\nSETTING: Residential area of Lugbe Phase 2. Area is actively developing — mix of completed buildings and ongoing construction. Ideal for residential build (FCT zoning: residential use).\n\nNEIGHBOURHOOD: 3km to Nnamdi Azikiwe International Airport, 5km to Kuje, 15km to city centre (Wuse). Access to Airport Road shopping area.\n\nNOTE: Title documents are held in escrow by our partner law firm pending transfer to buyer. Surveying report available for inspection. Site visits available via verified agent.'
),

-- 7. 2-bedroom apartment for rent, Gwarinpa
(
  'a1000000-0000-0000-0000-000000000007',
  'rent', 'active',
  '2-Bedroom Apartment for Rent, Gwarinpa',
  'Block C, Estate Phase 4, Gwarinpa, Abuja',
  'Gwarinpa', 'Abuja',
  9.1100, 7.3800,
  2500000, 'per_year',
  2, 2, 120, null,
  'Neat 2-bedroom apartment in Gwarinpa Estate Phase 4. Good infrastructure, quiet neighbourhood, excellent for families.',
  array['generator', 'borehole', 'security', 'parking'],
  null, true,
  E'PROPERTY: 2-Bedroom Apartment for Rent, Gwarinpa\nADDRESS: Block C, Estate Phase 4, Gwarinpa, Abuja\nTYPE: Annual Rental | PRICE: ₦2,500,000/year | BEDROOMS: 2 | BATHROOMS: 2\nFLOOR AREA: 120 sqm\n\nROOMS:\n- Master bedroom: 4.5m × 3.8m, ensuite with bath and shower\n- Bedroom 2: 3.8m × 3.2m, shared bathroom\n- Living/Dining: 6.0m × 4.5m\n- Kitchen: fitted, gas cooker, pantry space\n\nPOWER: 25KVA community generator (fee: ₦12,000/month). Grid averages 14hrs/day.\n\nWATER: Estate borehole, reliable supply, 2,000L overhead tank per unit.\n\nSECURITY: Gated estate, 24hr guards, estate management.\n\nPARKING: 2 designated spaces.\n\nINTERNET: Fibre providers available in area (connect independently).\n\nACCESS: Well-maintained internal estate roads, 2 mins to Gwarinpa main road.\n\nNEIGHBOURHOOD: Gwarinpa is Abuja''s largest residential estate. Schools (Kings College 1km, Greenfield School 2km), hospitals, markets all nearby. Family-friendly, relatively low crime.\n\nNOTE: Annual rent payable. Typically 1–2 years upfront. Agent fees apply. Lease agreement required.'
),

-- 8. 5-bed mansion for sale, Asokoro
(
  'a1000000-0000-0000-0000-000000000008',
  'sale', 'active',
  '5-Bedroom Mansion, Asokoro',
  'No. 3 Goriola Street, Asokoro, Abuja',
  'Asokoro', 'Abuja',
  9.0500, 7.5200,
  750000000, 'total',
  5, 6, 600, 1500,
  'Grand 5-bedroom mansion on 1,500sqm in prestigious Asokoro. Ultra-luxury finishes, swimming pool, staff quarters, and a triple garage. C of O title.',
  array['swimming_pool', 'generator', 'inverter', 'solar', 'borehole', 'security', 'cctv', 'elevator', 'gym', 'boys_quarter', 'garden', 'parking'],
  null, true,
  E'PROPERTY: 5-Bedroom Mansion, Asokoro\nADDRESS: No. 3 Goriola Street, Asokoro, Abuja\nTYPE: For Sale | PRICE: ₦750,000,000 | BEDROOMS: 5 | BATHROOMS: 6\nFLOOR AREA: 600 sqm | PLOT: 1,500 sqm\nTITLE: Certificate of Occupancy (C of O) — held in escrow\n\nROOMS (Ground Floor):\n- Grand entrance foyer: 6m × 5m, chandelier, marble\n- Formal reception: 10m × 8m with adjacent formal dining (8m × 6m)\n- Family lounge: 8m × 7m opening to terrace\n- Chef''s kitchen: 7m × 5m, imported units, 2 commercial gas ranges, island\n- Guest bedroom with ensuite\n- Study/home office: 4m × 4m\n\nFIRST FLOOR:\n- Master suite: 9m × 7m, walk-in wardrobe (20 sqm), 5-piece bathroom, private balcony\n- Bedroom 2: 5m × 4.5m, ensuite\n- Bedroom 3: 5m × 4.5m, ensuite\n- Bedroom 4: 4.5m × 4m, ensuite\n\nSECOND FLOOR:\n- Bedroom 5 / guest suite: 5m × 4.5m, ensuite\n- Home cinema: 8m × 6m\n- Home gym: 6m × 5m\n\nPOWER: 100KVA generator + 30KWh Tesla-equivalent battery inverter + 20 solar panels. Virtually uninterrupted power. Dedicated NEPA meter.\n\nWATER: 2 boreholes (150m deep), 10,000L underground cistern, treated water system throughout.\n\nSECURITY: 4m perimeter wall, electric fence, smart CCTV (32 cameras), biometric access, 4 security guards, panic room.\n\nCOMPOUND: Heated swimming pool (12m × 5m), manicured garden (landscape architect designed), 4-room staff quarters, triple garage with EV charging points.\n\nFINISHES: Imported Italian marble throughout, bespoke joinery, Villeroy & Boch bathrooms, Miele kitchen appliances, Lutron smart lighting.\n\nACCESS: Off Goriola Street, Asokoro — one of Abuja''s most prestigious addresses. Diplomatic zone, 5 mins from Aso Rock. No flood risk.\n\nNEIGHBOURHOOD: Asokoro is Abuja''s most exclusive neighbourhood. Embassies, five-star hotels, and government institutions nearby. Extremely high security, quiet.'
);

-- ─── Property Specifications ───────────────────────────────────────────────────

insert into housing_property_specs (property_id, power, water, security, parking, internet, finishes, compound, access, neighbourhood) values

('a1000000-0000-0000-0000-000000000001',
  '{"grid_hrs_avg": 18, "generator_kva": 40, "inverter": true, "solar": false, "avg_monthly_bill": 35000}',
  '{"source": "borehole+mains", "storage_liters": 5000, "pressure": "excellent"}',
  '{"gated_estate": true, "guards_24hr": true, "cctv": true, "perimeter_wall_m": 3}',
  '{"covered_slots": 2, "open_slots": 0}',
  '{"fibre": true, "providers": ["Spectranet", "MainOne"], "avg_speed_mbps": 100}',
  '{"wall_finish": "emulsion paint", "ceiling_type": "POP ceiling", "kitchen_fittings": "Italian cabinets + granite tops", "bathroom_fittings": "Grohe"}',
  '{"boys_quarter": false, "garden": false, "swimming_pool": false, "fence_type": "building boundary"}',
  '{"road_type": "tarred", "road_condition": "excellent", "nearest_major_road": "Libreville Street", "flood_risk": false}',
  '{"nearby_schools": ["Hillcrest School 2km"], "hospitals": ["National Hospital 3km"], "markets": ["Wuse Market 3km"], "landmarks": ["Transcorp Hilton 2km", "French Embassy 0.5km"], "noise_level": "very low"}'
),

('a1000000-0000-0000-0000-000000000002',
  '{"grid_hrs_avg": 12, "generator_kva": 20, "inverter": true, "solar": false, "avg_monthly_bill": 18000}',
  '{"source": "borehole", "borehole_depth_m": 80, "storage_liters": 2000, "pressure": "good"}',
  '{"gated_estate": true, "guards_24hr": true, "cctv": false, "perimeter_wall_m": 2.5}',
  '{"covered_slots": 1, "open_slots": 2}',
  '{"fibre": false, "providers": ["Spectranet wireless"], "avg_speed_mbps": 30}',
  '{"wall_finish": "emulsion paint", "ceiling_type": "POP ceiling", "kitchen_fittings": "standard fittings", "bathroom_fittings": "standard"}',
  '{"boys_quarter": false, "garden": true, "swimming_pool": false, "fence_type": "block fence"}',
  '{"road_type": "tarred", "road_condition": "good", "nearest_major_road": "Jabi Road", "flood_risk": false}',
  '{"nearby_schools": ["Jahi School 1.5km"], "hospitals": ["Nizamiye Hospital 3km"], "markets": ["Jabi Lake Mall 1.5km"], "landmarks": ["Jabi Lake Mall 1.5km", "NBA Hotel 2km"], "noise_level": "low"}'
),

('a1000000-0000-0000-0000-000000000005',
  '{"grid_hrs_avg": 14, "generator_kva": 0, "inverter": false, "solar": false, "avg_monthly_bill": 0}',
  '{"source": "borehole", "borehole_depth_m": 100, "storage_liters": 8000, "pressure": "excellent"}',
  '{"gated_estate": false, "guards_24hr": false, "cctv": false, "perimeter_wall_m": 3.5, "electric_fence": true}',
  '{"covered_slots": 4, "open_slots": 4}',
  '{"fibre": false, "providers": ["MTN fibre (available in area)"], "avg_speed_mbps": null}',
  '{"wall_finish": "POP paint", "ceiling_type": "coffered POP", "kitchen_fittings": "imported Italian", "bathroom_fittings": "Roca/Kohler"}',
  '{"boys_quarter": true, "bq_rooms": 2, "garden": true, "swimming_pool": false, "fence_type": "block fence 3.5m"}',
  '{"road_type": "estate tarred", "road_condition": "good", "nearest_major_road": "Airport Road 10mins", "flood_risk": false}',
  '{"nearby_schools": ["American University of Nigeria 5km"], "hospitals": ["National Hospital 12km"], "markets": ["Jabi Lake Mall 3km"], "landmarks": ["Jabi Lake 3km"], "noise_level": "low"}'
),

('a1000000-0000-0000-0000-000000000007',
  '{"grid_hrs_avg": 14, "generator_kva": 25, "inverter": false, "solar": false, "avg_monthly_bill": 12000}',
  '{"source": "borehole", "borehole_depth_m": 80, "storage_liters": 2000, "pressure": "good"}',
  '{"gated_estate": true, "guards_24hr": true, "cctv": false, "perimeter_wall_m": 2.5}',
  '{"covered_slots": 0, "open_slots": 2}',
  '{"fibre": false, "providers": ["various available"], "avg_speed_mbps": null}',
  '{"wall_finish": "emulsion paint", "ceiling_type": "POP ceiling", "kitchen_fittings": "standard", "bathroom_fittings": "standard"}',
  '{"boys_quarter": false, "garden": false, "swimming_pool": false, "fence_type": "estate boundary"}',
  '{"road_type": "estate road", "road_condition": "fair", "nearest_major_road": "Gwarinpa Main Road 2mins", "flood_risk": false}',
  '{"nearby_schools": ["Kings College 1km", "Greenfield School 2km"], "hospitals": ["Dantata Hospital 2km"], "markets": ["Gwarinpa Market 1km"], "landmarks": [], "noise_level": "low"}'
);
