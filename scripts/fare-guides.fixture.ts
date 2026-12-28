// The printed rows of the LTFRB fare guides of the route table, for tests.
// The guides themselves are local files, so a test can't read them. The km,
// the names and the fares are as printed, effective 3 October 2022. A route
// build adds its guides here, and to GUIDES at the end.
import type { FareGuide, GuideRow } from "./guide-fares.mts";

type Row = [km: number, landmark: string, regular: string, discounted: string];

const rows = (list: Row[]): GuideRow[] =>
  list.map(([km, landmark, regular_printed, discounted_printed]) => ({
    km,
    landmark,
    regular_printed,
    discounted_printed,
  }));

const TRADITIONAL = [
  "REGULAR",
  "First Four (4) kilometers = P 12.00",
  "Succeeding kilometers = Additional P 1.80 per kilometer",
  "STUDENT/ELDERLY/DISABLED ( 20% Discount )",
  "First Four (4) kilometers = P 9.60",
  "Succeeding kilometers = Additional P 1.44 per kilometer",
  "NOTE: Fares are rounded off to the nearest 25 centavos",
];
const AIRCON_MODERN = [
  "REGULAR",
  "First Four (4) kilometers = P 14.00",
  "Succeeding kilometers = Additional P 2.20 per kilometer",
  "STUDENT/ELDERLY/DISABLED ( 20% Discount )",
  "First Four (4) kilometers = P 11.20",
  "Succeeding kilometers = Additional P 1.76 per kilometer",
  "NOTE: Fares are rounded off to the nearest 25 centavos",
];
const NON_AIRCON_MODERN = [
  "REGULAR",
  "First Four (4) kilometers = P 14.00",
  "Succeeding kilometers = Additional P 1.80 per kilometer",
  "STUDENT/ELDERLY/DISABLED ( 20% Discount )",
  "First Four (4) kilometers = P 11.25",
  "Succeeding kilometers = Additional P 1.44 per kilometer",
  "NOTE: Fares are rounded off to the nearest 25 centavos",
];

export const guide1: FareGuide = {
  plate: "HVU734",
  lptrp_no: 1,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Cor Justice Romualdez St & Sto Niño St", "0.00", "0.00"],
        [1, "Tacloban Fish Port / Bagsakan", "12.00", "9.50"],
        [2, "MV Eva Jocelyn Shrine", "12.00", "9.50"],
        [3, "JE Mondejar College", "12.00", "9.50"],
        [4, "Kassel Homes", "12.00", "9.50"],
        [5, "Re Phil Gas Station (Abucay)", "13.75", "11.00"],
        [6, "Kassel City", "15.50", "12.50"],
      ]),
    },
    {
      rows: rows([
        [0, "Kassel City", "0.00", "0.00"],
        [1, "Re Phil Gas Station (Abucay)", "12.00", "9.50"],
        [2, "JE Mondejar College", "12.00", "9.50"],
        [3, "MV Eva Jocelyn Shrine", "12.00", "9.50"],
        [4, "Cosmic Marketing", "12.00", "9.50"],
        [5, "GV Hotel", "13.75", "11.00"],
        [6, "Cor Justice Romualdez St & Sto Niño St", "15.50", "12.50"],
      ]),
    },
  ],
};

/** Prints ₱16.20 at km 5 one way, and ₱16.25 the other way. */
export const airconGuide1: FareGuide = {
  plate: "GAT7368",
  lptrp_no: 1,
  vehicle_class: "aircon_modern_puj",
  computation: AIRCON_MODERN,
  directions: [
    {
      rows: rows([
        [0, "Cor Justice Romualdez St & Sto Niño St", "0.00", "0.00"],
        [1, "Tacloban Fish Port / Bagsakan", "14.00", "11.25"],
        [2, "MV Eva Jocelyn Shrine", "14.00", "11.25"],
        [3, "JE Mondejar College", "14.00", "11.25"],
        [4, "Kassel Homes", "14.00", "11.25"],
        [5, "Re Phil Gas Station (Abucay)", "16.20", "13.00"],
        [6, "Kassel City", "18.50", "14.75"],
      ]),
    },
    {
      rows: rows([
        [0, "Kassel City", "0.00", "0.00"],
        [1, "Re Phil Gas Station (Abucay)", "14.00", "11.25"],
        [2, "JE Mondejar College", "14.00", "11.25"],
        [3, "MV Eva Jocelyn Shrine", "14.00", "11.25"],
        [4, "Cosmic Marketing", "14.00", "11.25"],
        [5, "GV Hotel", "16.25", "13.00"],
        [6, "Cor Justice Romualdez St & Sto Niño St", "18.50", "14.75"],
      ]),
    },
  ],
};

/**
 * Prints ₱20.75 discounted at km 10.2, where its rate gives ₱18.50
 * (KNOWN_PRINT_ERRORS). Its way out starts at Gomez St Junction, 1 km before
 * Savemore, where its way in ends (ADR 0028). Page 29 (900807) prints the
 * same rows.
 */
export const guide3: FareGuide = {
  plate: "AXA9498",
  lptrp_no: 3,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Gomez St Junction", "0.00", "0.00"],
        [1, "Savemore", "12.00", "9.50"],
        [2, "EVSU", "12.00", "9.50"],
        [3, "Mother of Mercy Hospital", "12.00", "9.50"],
        [4, "Nitrofuel Gasoline Station", "12.00", "9.50"],
        [5, "Angelicum Learning Center", "13.75", "11.00"],
        [6, "Calanipawan Road Junction", "15.50", "12.50"],
        [7, "Janrey Subdivision Junction", "17.50", "14.00"],
        [8, "Cogon Road Junction", "19.25", "15.25"],
        [9, "Villa Rita", "21.00", "16.75"],
        [10, "St Roch Parish Church", "22.75", "18.25"],
        [10.2, "Rainbow Village Junction", "23.25", "20.75"],
      ]),
    },
    {
      rows: rows([
        [0, "Rainbow Village Junction", "0.00", "0.00"],
        [1, "Red Doorz Hotel", "12.00", "9.50"],
        [2, "Police Station", "12.00", "9.50"],
        [3, "Shell Gasoline Station Burayan", "12.00", "9.50"],
        [4, "Ford Tacloban", "12.00", "9.50"],
        [5, "Picas Road Junction", "13.75", "11.00"],
        [6, "Rodlor General Services", "15.50", "12.50"],
        [7, "Utap", "17.50", "14.00"],
        [8, "Leyte Sports Development Center/Grandstand", "19.25", "15.25"],
        [9, "Sto Niño St Junction", "21.00", "16.75"],
        [10, "Paterno St Junction", "22.75", "18.25"],
        [10.7, "Savemore", "24.00", "19.25"],
      ]),
    },
  ],
};

const route7Rows = {
  outbound: rows([
    [0, "Savemore", "0.00", "0.00"],
    [1, "Corner Sto Niño St", "12.00", "9.50"],
    [2, "Redemptorist Church", "12.00", "9.50"],
    [3, "Kalipayan Road", "12.00", "9.50"],
    [4, "AEP Signshop", "12.00", "9.50"],
    [5, "Robinsons", "13.75", "11.00"],
    [6, "Mikyu Mart", "15.50", "12.50"],
    [7, "NIA", "17.50", "14.00"],
  ]),
  inbound: rows([
    [0, "NIA", "0.00", "0.00"],
    [1, "Mikyu Mart", "12.00", "9.50"],
    [2, "Robinsons", "12.00", "9.50"],
    [3, "AEP Signshop", "12.00", "9.50"],
    [4, "Kalipayan Road", "12.00", "9.50"],
    [5, "Redemptorist Church", "13.75", "11.00"],
    [6, "Sto Niño Church", "15.50", "12.50"],
    [7, "Savemore", "17.50", "14.00"],
  ]),
};

export const guide7: FareGuide = {
  plate: "HVU429",
  lptrp_no: 7,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [{ rows: route7Rows.outbound }, { rows: route7Rows.inbound }],
};

/** Prints ₱16.20 at km 5 one way, and ₱16.25 the other way. */
export const airconGuide7: FareGuide = {
  plate: "HAG4664",
  lptrp_no: 7,
  vehicle_class: "aircon_modern_puj",
  computation: AIRCON_MODERN,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Corner Sto Niño St", "14.00", "11.25"],
        [2, "Redemptorist Church", "14.00", "11.25"],
        [3, "Kalipayan Road", "14.00", "11.25"],
        [4, "AEP Signshop", "14.00", "11.25"],
        [5, "Robinsons", "16.20", "13.00"],
        [6, "Mikyu Mart", "18.50", "14.75"],
        [7, "NIA", "20.50", "16.50"],
      ]),
    },
    {
      rows: rows([
        [0, "NIA", "0.00", "0.00"],
        [1, "Mikyu Mart", "14.00", "11.25"],
        [2, "Robinsons", "14.00", "11.25"],
        [3, "AEP Signshop", "14.00", "11.25"],
        [4, "Kalipayan Road", "14.00", "11.25"],
        [5, "Redemptorist Church", "16.25", "13.00"],
        [6, "Sto Niño Church", "18.50", "14.75"],
        [7, "Savemore", "20.50", "16.50"],
      ]),
    },
  ],
};

export const guide8: FareGuide = {
  plate: "HVU899",
  lptrp_no: 8,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Quezon Blvd", "12.00", "9.50"],
        [2, "New Bus Terminal", "12.00", "9.50"],
      ]),
    },
    {
      rows: rows([
        [0, "New Bus Terminal", "0.00", "0.00"],
        [1, "Quezon Blvd", "12.00", "9.50"],
        [2, "St. Paul's Hospital", "12.00", "9.50"],
        [3, "Plaza Rizal", "12.00", "9.50"],
        [3.9, "Savemore", "12.00", "9.50"],
      ]),
    },
  ],
};

export const guide9: FareGuide = {
  plate: "HVN980",
  lptrp_no: 9,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Corner Sto Niño St", "12.00", "9.50"],
        [2, "Redemptorist Church", "12.00", "9.50"],
        [3, "Kalipayan Road", "12.00", "9.50"],
        [4, "AEP Signshop/Show & Go Autoshop", "12.00", "9.50"],
        [5, "Robinsons Marasbaras", "13.75", "11.00"],
      ]),
    },
    {
      rows: rows([
        [0, "Robinsons Marasbaras", "0.00", "0.00"],
        [1, "AEP Signshop/Show & Go Autoshop", "12.00", "9.50"],
        [2, "Kalipayan Road", "12.00", "9.50"],
        [3, "Redemptorist Church", "12.00", "9.50"],
        [4, "Sto Niño Church", "12.00", "9.50"],
        [5, "Savemore", "13.75", "11.00"],
      ]),
    },
  ],
};

export const guide10: FareGuide = {
  plate: "HVP458",
  lptrp_no: 10,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Sto Niño St Junction", "12.00", "9.50"],
        [2, "Redemptorist Church", "12.00", "9.50"],
        [3, "Kalipayan Rd Junction", "12.00", "9.50"],
        [4, "AEP Signshop", "12.00", "9.50"],
        [5, "Shell Gas Station (Burayan)", "13.75", "11.00"],
        [6, "Police Station", "15.50", "12.50"],
        [7, "Tea Cup Café", "17.50", "14.00"],
        [8, "Old Terminal", "19.25", "15.25"],
        [8.8, "DZR Airport", "20.75", "16.50"],
      ]),
    },
    {
      rows: rows([
        [0, "DZR Airport", "0.00", "0.00"],
        [1, "Fisherman's Village", "12.00", "9.50"],
        [2, "Pacific Point Resort", "12.00", "9.50"],
        [3, "Cogon Rd Junction", "12.00", "9.50"],
        [4, "Villa Corazon (Burayan)", "12.00", "9.50"],
        [5, "JVO Dynamic Security Training Academy", "13.75", "11.00"],
        [6, "Landbank Real", "15.50", "12.50"],
        [7, "Lukban St Junction/Petron Gas Station", "17.50", "14.00"],
        [8, "Real St. - Justice Romualdez St Junction", "19.25", "15.25"],
        [8.8, "Savemore", "20.75", "16.50"],
      ]),
    },
  ],
};

export const guide12: FareGuide = {
  plate: "HVU793",
  lptrp_no: 12,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Sto Niño St Junction", "12.00", "9.50"],
        [2, "Redemptorist Church", "12.00", "9.50"],
        [3, "Kalipayan Road Junction", "12.00", "9.50"],
        [4, "Sagkahan National High School", "12.00", "9.50"],
        [5, "Puregold/Talipapa", "13.75", "11.00"],
        [6, "Dona Gorgonia Ave. corner Caimito St.", "15.50", "12.50"],
        [7, "Melon St.", "17.50", "14.00"],
      ]),
    },
    {
      rows: rows([
        [0, "Melon St.", "0.00", "0.00"],
        [1, "V&G Dela Cruz Memorial School", "12.00", "9.50"],
        [2, "Remedios Trinidad Romualdez Hospital", "12.00", "9.50"],
        [3, "Kingdom Hall of Jejova's Witness (Sagkahan)", "12.00", "9.50"],
        [4, "Chooks To Go (Real St.)", "12.00", "9.50"],
        [5, "Hotel Estrella (Real St.)", "13.75", "11.00"],
        [6, "Big Bear Pizza Chicken (Justice Rom. St.)", "15.50", "12.50"],
        [7, "Savemore", "17.50", "14.00"],
      ]),
    },
  ],
};

/** Prints ₱16.20 at km 5 one way, and ₱16.25 the other way. */
export const airconGuide12: FareGuide = {
  plate: "HAC1926",
  lptrp_no: 12,
  vehicle_class: "aircon_modern_puj",
  computation: AIRCON_MODERN,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Sto Niño St Junction", "14.00", "11.25"],
        [2, "Redemptorist Church", "14.00", "11.25"],
        [3, "Kalipayan Road Junction", "14.00", "11.25"],
        [4, "Sagkahan National High School", "14.00", "11.25"],
        [5, "Puregold/Talipapa", "16.20", "13.00"],
        [6, "Dona Gorgonia Ave. corner Caimito St.", "18.50", "14.75"],
        [7, "Melon St.", "20.50", "16.50"],
      ]),
    },
    {
      rows: rows([
        [0, "Melon St.", "0.00", "0.00"],
        [1, "V&G Dela Cruz Memorial School", "14.00", "11.25"],
        [2, "Remedios Trinidad Romualdez Hospital", "14.00", "11.25"],
        [3, "Kingdom Hall of Jejova's Witness (Sagkahan)", "14.00", "11.25"],
        [4, "Chooks To Go (Real St.)", "14.00", "11.25"],
        [5, "Hotel Estrella (Real St.)", "16.25", "13.00"],
        [6, "Big Bear Pizza Chicken (Justice Rom. St.)", "18.50", "14.75"],
        [7, "Savemore", "20.50", "16.50"],
      ]),
    },
  ],
};

export const guide13: FareGuide = {
  plate: "HVD939",
  lptrp_no: 13,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Sto Niño St Junction", "12.00", "9.50"],
        [2, "Redemptorist Church", "12.00", "9.50"],
        [3, "Kalipayan Road Junction", "12.00", "9.50"],
        [4, "Sagkahan National High School", "12.00", "9.50"],
        [5, "Puregold/Talipapa", "13.75", "11.00"],
        [6, "Los Angeles St.", "15.50", "12.50"],
        [7, "Sun Alley St.", "17.50", "14.00"],
        [8, "Corner HWY 301 and Japan St.", "19.25", "15.25"],
      ]),
    },
    {
      rows: rows([
        [0, "Corner HWY 301 and Japan St.", "0.00", "0.00"],
        [1, "Belazel Forwarder Cargo FedEx (5-8)", "12.00", "9.50"],
        [2, "Joel Electrical Shop (Calanipawan)", "12.00", "9.50"],
        [3, "Tacloban City Convention Center", "12.00", "9.50"],
        [4, "Leyeco Main 2 Office Sagkahan", "12.00", "9.50"],
        [5, "Imperial Appliance Plaza (Real St.)", "13.75", "11.00"],
        [6, "Eastwest Bank (Justice Rom. St.)", "15.50", "12.50"],
        [7, "Savemore", "17.50", "14.00"],
      ]),
    },
  ],
};

/** Prints ₱16.20 at km 5 one way, and ₱16.25 the other way. */
export const airconGuide13: FareGuide = {
  plate: "HAC1927",
  lptrp_no: 13,
  vehicle_class: "aircon_modern_puj",
  computation: AIRCON_MODERN,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Sto Niño St Junction", "14.00", "11.25"],
        [2, "Redemptorist Church", "14.00", "11.25"],
        [3, "Kalipayan Road Junction", "14.00", "11.25"],
        [4, "Sagkahan National High School", "14.00", "11.25"],
        [5, "Puregold/Talipapa", "16.20", "13.00"],
        [6, "Los Angeles St.", "18.50", "14.75"],
        [7, "Sun Alley St.", "20.50", "16.50"],
        [8, "Corner HWY 301 and Japan St.", "22.75", "18.25"],
      ]),
    },
    {
      rows: rows([
        [0, "Corner HWY 301 and Japan St.", "0.00", "0.00"],
        [1, "Belazel Forwarder Cargo FedEx (5-8)", "14.00", "11.25"],
        [2, "Joel Electrical Shop (Calanipawan)", "14.00", "11.25"],
        [3, "Tacloban City Convention Center", "14.00", "11.25"],
        [4, "Leyeco Main 2 Office Sagkahan", "14.00", "11.25"],
        [5, "Imperial Appliance Plaza (Real St.)", "16.25", "13.00"],
        [6, "Eastwest Bank (Justice Rom. St.)", "18.50", "14.75"],
        [7, "Savemore", "20.50", "16.50"],
      ]),
    },
  ],
};

/** A blank copy: it prints no plate and no case number (ADR 0031). */
export const guide19: FareGuide = {
  lptrp_no: 19,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Robinsons Marasbaras", "0.00", "0.00"],
        [1, "Coca Cola Rotunda", "12.00", "9.50"],
        [2, "Calanipawan Road Junction", "12.00", "9.50"],
        [3, "Nicolas Tire Supply", "12.00", "9.50"],
        [4, "South Pacific Hardware", "12.00", "9.50"],
        [5, "CIE School", "13.75", "11.00"],
        [5.5, "Robinsons Abucay Terminal", "14.75", "11.75"],
      ]),
    },
    {
      rows: rows([
        [0, "Robinsons Abucay Terminal", "0.00", "0.00"],
        [1, "Ultrasteel", "12.00", "9.50"],
        [2, "Ninoy Aquino Ave Junction", "12.00", "9.50"],
        [3, "Primark Town Center", "12.00", "9.50"],
        [4, "Caltex Gasoline Station", "12.00", "9.50"],
        [5, "League One", "13.75", "11.00"],
        [5.5, "Robinsons Marasbaras", "14.75", "11.75"],
      ]),
    },
  ],
};

/** Prints the fares of km 5.5 as for 6 km. */
export const nonAirconGuide19: FareGuide = {
  plate: "NBQ8155",
  lptrp_no: 19,
  vehicle_class: "non_aircon_modern_puj",
  computation: NON_AIRCON_MODERN,
  directions: [
    {
      rows: rows([
        [0, "Robinsons Marasbaras", "0.00", "0.00"],
        [1, "Coca Cola Rotunda", "14.00", "11.25"],
        [2, "Calanipawan Road Junction", "14.00", "11.25"],
        [3, "Nicolas Tire Supply", "14.00", "11.25"],
        [4, "South Pacific Hardware", "14.00", "11.25"],
        [5, "CIE School", "15.80", "12.75"],
        [5.5, "Robinsons Abucay Terminal", "17.50", "14.00"],
      ]),
    },
    {
      rows: rows([
        [0, "Robinsons Abucay Terminal", "0.00", "0.00"],
        [1, "Ultrasteel", "14.00", "11.25"],
        [2, "Ninoy Aquino Ave Junction", "14.00", "11.25"],
        [3, "Primark Town Center", "14.00", "11.25"],
        [4, "Caltex Gasoline Station", "14.00", "11.25"],
        [5, "League One", "15.75", "12.75"],
        [5.5, "Robinsons Marasbaras", "17.50", "14.00"],
      ]),
    },
  ],
};

export const guide5: FareGuide = {
  plate: "HVD386",
  lptrp_no: 5,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "EVSU", "12.00", "9.50"],
        [2, "Mother of Mercy Hospital", "12.00", "9.50"],
        [3, "Nitrofuel Gasoline Station", "12.00", "9.50"],
        [4, "Angelicum Learning Center", "12.00", "9.50"],
        [5, "Calanipawan Road Junction", "13.75", "11.00"],
        [6, "Lee Warehouse", "15.50", "12.50"],
        [7, "Imelda Village", "17.50", "14.00"],
      ]),
    },
    {
      rows: rows([
        [0, "Imelda Village Terminal", "0.00", "0.00"],
        [1, "Caibaan Road (Thessa Variety Store)", "12.00", "9.50"],
        [2, "Caibaan Road (Tiya Yaning's Store)", "12.00", "9.50"],
        [3, "Petron Gas Station", "12.00", "9.50"],
        [4, "Phil. Fiber Industry Development Authority", "12.00", "9.50"],
        [5, "Youngfield", "13.75", "11.00"],
        [6, "Mangonbangon River (Salazar St)", "15.50", "12.50"],
        [7, "MacDonald's Real", "17.50", "14.00"],
        [8, "Savemore", "19.25", "15.25"],
      ]),
    },
  ],
};

export const guide17: FareGuide = {
  plate: "084610",
  lptrp_no: 17,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Tacloban Buddhist Temple", "12.00", "9.50"],
        [2, "Tacloban City Mosque", "12.00", "9.50"],
        [3, "Rotunda", "12.00", "9.50"],
        [4, "Flying V Gas Station", "12.00", "9.50"],
        [5, "SOS Children's Village", "13.75", "11.00"],
        [6, "Villa Cesar Townhomes", "15.50", "12.50"],
        [7, "Moderna Hardware", "17.50", "14.00"],
        [8, "Bagacay Elementary School", "19.25", "15.25"],
        [9, "Peerless Village", "21.00", "16.75"],
      ]),
    },
    {
      rows: rows([
        [0, "Peerless Village", "0.00", "0.00"],
        [1, "Bagacay Elementary School", "12.00", "9.50"],
        [2, "Moderna Hardware", "12.00", "9.50"],
        [3, "Villa Cesar Townhomes", "12.00", "9.50"],
        [4, "SOS Children's Village", "12.00", "9.50"],
        [5, "Flying V Gas Station", "13.75", "11.00"],
        [6, "Rotunda", "15.50", "12.50"],
        [7, "Tacloban City Mosque", "17.50", "14.00"],
        [8, "Tacloban Buddhist Temple", "19.25", "15.25"],
        [9, "St Paul's Hospital", "21.00", "16.75"],
        [10, "Plaza Rizal", "22.75", "18.25"],
        [11, "Savemore", "24.50", "19.75"],
      ]),
    },
  ],
};

export const guide15: FareGuide = {
  plate: "084604",
  lptrp_no: 15,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Tacloban Buddhist Temple", "12.00", "9.50"],
        [2, "Tacloban City Mosque", "12.00", "9.50"],
        [3, "Rotunda", "12.00", "9.50"],
        [4, "Flying V Gas Station", "12.00", "9.50"],
        [5, "SOS Children's Village", "13.75", "11.00"],
        [6, "Villa Cesar Townhomes", "15.50", "12.50"],
        [7, "Moderna Hardware Warehouse", "17.50", "14.00"],
        [8, "Bagacay Elementary School", "19.25", "15.25"],
        [9, "San Juanico Bridge Junction", "21.00", "16.75"],
        [10, "Brgy 97, Cabalawan Marker", "22.75", "18.25"],
        [11, "Villa De Tacloban", "24.50", "19.75"],
        [12, "St Francis Village Junction", "26.50", "21.00"],
        [13, "North Hill Junction", "28.25", "22.50"],
        [14, "New Kawayan Junction", "30.00", "24.00"],
        [15, "New Hope Village", "31.75", "25.50"],
        [16, "Sta Elena", "33.50", "27.00"],
      ]),
    },
    {
      rows: rows([
        [0, "Sta Elena", "0.00", "0.00"],
        [1, "New Hope Village", "12.00", "9.50"],
        [2, "New Kawayan Junction", "12.00", "9.50"],
        [3, "North Hill Junction", "12.00", "9.50"],
        [4, "St Francis Village Junction", "12.00", "9.50"],
        [5, "Villa De Tacloban", "13.75", "11.00"],
        [6, "Brgy 97, Cabalawan Marker", "15.50", "12.50"],
        [7, "San Juanico Bridge Junction", "17.50", "14.00"],
        [8, "Bagacay Elementary School", "19.25", "15.25"],
        [9, "Moderna Hardware Warehouse", "21.00", "16.75"],
        [10, "Villa Cesar Townhomes", "22.75", "18.25"],
        [11, "SOS Children's Village", "24.50", "19.75"],
        [12, "Flying V Gas Station", "26.50", "21.00"],
        [13, "Rotunda", "28.25", "22.50"],
        [14, "Tacloban City Mosque", "30.00", "24.00"],
        [15, "Tacloban Buddhist Temple", "31.75", "25.50"],
        [16, "St Paul's Hospital", "33.50", "27.00"],
        [17, "Cor Juan Luna St & Justice Romualdez St", "35.50", "28.25"],
        [18, "Savemore", "37.25", "29.75"],
      ]),
    },
  ],
};

export const airconGuide15: FareGuide = {
  plate: "084601",
  lptrp_no: 15,
  vehicle_class: "aircon_modern_puj",
  computation: AIRCON_MODERN,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Tacloban Buddhist Temple", "14.00", "11.25"],
        [2, "Tacloban City Mosque", "14.00", "11.25"],
        [3, "Rotunda", "14.00", "11.25"],
        [4, "Flying V Gas Station", "14.00", "11.25"],
        [5, "SOS Children's Village", "16.20", "13.00"],
        [6, "Villa Cesar Townhomes", "18.50", "14.75"],
        [7, "Moderna Hardware Warehouse", "20.50", "16.50"],
        [8, "Bagacay Elementary School", "22.75", "18.25"],
        [9, "San Juanico Bridge Junction", "25.00", "20.00"],
        [10, "Brgy 97, Cabalawan Marker", "27.25", "21.75"],
        [11, "Villa De Tacloban", "29.50", "23.50"],
        [12, "St Francis Village Junction", "31.50", "25.25"],
        [13, "North Hill Junction", "33.75", "27.00"],
        [14, "New Kawayan Junction", "36.00", "28.75"],
        [15, "New Hope Village", "38.25", "30.50"],
        [16, "Sta Elena", "40.50", "32.25"],
      ]),
    },
    {
      rows: rows([
        [0, "Sta Elena", "0.00", "0.00"],
        [1, "New Hope Village", "14.00", "11.25"],
        [2, "New Kawayan Junction", "14.00", "11.25"],
        [3, "North Hill Junction", "14.00", "11.25"],
        [4, "St Francis Village Junction", "14.00", "11.25"],
        [5, "Villa De Tacloban", "16.25", "13.00"],
        [6, "Brgy 97, Cabalawan Marker", "18.50", "14.75"],
        [7, "San Juanico Bridge Junction", "20.50", "16.50"],
        [8, "Bagacay Elementary School", "22.75", "18.25"],
        [9, "Moderna Hardware Warehouse", "25.00", "20.00"],
        [10, "Villa Cesar Townhomes", "27.25", "21.75"],
        [11, "SOS Children's Village", "29.50", "23.50"],
        [12, "Flying V Gas Station", "31.50", "25.25"],
        [13, "Rotunda", "33.75", "27.00"],
        [14, "Tacloban City Mosque", "36.00", "28.75"],
        [15, "Tacloban Buddhist Temple", "38.25", "30.50"],
        [16, "St Paul's Hospital", "40.50", "32.25"],
        [17, "Cor Juan Luna St & Justice Romualdez St", "42.50", "34.00"],
        [18, "Savemore", "44.75", "35.75"],
      ]),
    },
  ],
};

export const airconGuide16: FareGuide = {
  plate: "NER3668",
  lptrp_no: 16,
  vehicle_class: "aircon_modern_puj",
  computation: AIRCON_MODERN,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Tacloban Budhist Temple", "14.00", "11.25"],
        [2, "Star Oil", "14.00", "11.25"],
        [3, "EP Fuels", "14.00", "11.25"],
        [4, "Quick Trip Gas Station", "14.00", "11.25"],
        [5, "MLhuillier Ice Plant and Storage House", "16.20", "13.00"],
        [6, "Holy Cross Memorial Gardens", "18.50", "14.75"],
        [7, "Barangay 12 Palanog Chapel", "20.50", "16.50"],
        [8, "Charap Food Corner", "22.75", "18.25"],
        [9, "Palanog", "25.00", "20.00"],
      ]),
    },
    {
      rows: rows([
        [0, "Palanog", "0.00", "0.00"],
        [1, "Charap Food Corner", "14.00", "11.25"],
        [2, "Barangay 12 Palanog Chapel", "14.00", "11.25"],
        [3, "Holy Cross Memorial Gardens", "14.00", "11.25"],
        [4, "MLhuillier Ice Plant and Storage House", "14.00", "11.25"],
        [5, "Quick Trip Gas Station", "16.25", "13.00"],
        [6, "EP Fuels", "18.50", "14.75"],
        [7, "Star Oil", "20.50", "16.50"],
        [8, "Tacloban Budhist Temple", "22.75", "18.25"],
        [9, "Bo's Coffee (Avenida - Veteranos Ave.)", "25.00", "20.00"],
        [10, "Ritz Tower de Leyte", "27.25", "21.75"],
        [11, "Savemore", "29.50", "23.50"],
      ]),
    },
  ],
};

export const guide6: FareGuide = {
  plate: "084410",
  lptrp_no: 6,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Tacloban Buddhist Temple", "12.00", "9.50"],
        [2, "Tacloban City Mosque", "12.00", "9.50"],
        [3, "Rotunda", "12.00", "9.50"],
        [4, "Flying V Gas Station", "12.00", "9.50"],
        [5, "SOS Children's Village", "13.75", "11.00"],
        [6, "Villa Cesar Townhomes", "15.50", "12.50"],
        [7, "Moderna Hardware Warehouse", "17.50", "14.00"],
        [8, "Bagacay Elementary School", "19.25", "15.25"],
        [9, "San Juanico Bridge Junction", "21.00", "16.75"],
        [10, "Brgy 97, Cabalawan Marker", "22.75", "18.25"],
        [11, "Villa De Tacloban", "24.50", "19.75"],
        [12, "St Francis Village Junction", "26.50", "21.00"],
        [13, "North Hill Junction", "28.25", "22.50"],
        [14, "New Kawayan Junction", "30.00", "24.00"],
      ]),
    },
    {
      rows: rows([
        [0, "New Kawayan Junction", "0.00", "0.00"],
        [1, "North Hill Junction", "12.00", "9.50"],
        [2, "St Francis Village Junction", "12.00", "9.50"],
        [3, "Villa De Tacloban", "12.00", "9.50"],
        [4, "Brgy 97, Cabalawan Marker", "12.00", "9.50"],
        [5, "San Juanico Bridge Junction", "13.75", "11.00"],
        [6, "Bagacay Elementary School", "15.50", "12.50"],
        [7, "Moderna Hardware Warehouse", "17.50", "14.00"],
        [8, "Villa Cesar Townhomes", "19.25", "15.25"],
        [9, "SOS Children's Village", "21.00", "16.75"],
        [10, "Flying V Gas Station", "22.75", "18.25"],
        [11, "Rotunda", "24.50", "19.75"],
        [12, "Tacloban City Mosque", "26.50", "21.00"],
        [13, "Tacloban Buddhist Temple", "28.25", "22.50"],
        [14, "Cor Paterno St & Avenida Veteranos", "30.00", "24.00"],
        [15, "Cor Juan Luna St & Justice Romualdez St", "31.75", "25.50"],
        [15.6, "Savemore", "33.00", "26.25"],
      ]),
    },
  ],
};

export const airconGuide6: FareGuide = {
  plate: "GAV2679",
  lptrp_no: 6,
  vehicle_class: "aircon_modern_puj",
  computation: AIRCON_MODERN,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Tacloban Buddhist Temple", "14.00", "11.25"],
        [2, "Tacloban City Mosque", "14.00", "11.25"],
        [3, "Rotunda", "14.00", "11.25"],
        [4, "Flying V Gas Station", "14.00", "11.25"],
        [5, "SOS Children's Village", "16.20", "13.00"],
        [6, "Villa Cesar Townhomes", "18.50", "14.75"],
        [7, "Moderna Hardware Warehouse", "20.50", "16.50"],
        [8, "Bagacay Elementary School", "22.75", "18.25"],
        [9, "San Juanico Bridge Junction", "25.00", "20.00"],
        [10, "Brgy 97, Cabalawan Marker", "27.25", "21.75"],
        [11, "Villa De Tacloban", "29.50", "23.50"],
        [12, "St Francis Village Junction", "31.50", "25.25"],
        [13, "North Hill Junction", "33.75", "27.00"],
        [14, "New Kawayan Junction", "36.00", "28.75"],
      ]),
    },
    {
      rows: rows([
        [0, "New Kawayan Junction", "0.00", "0.00"],
        [1, "North Hill Junction", "14.00", "11.25"],
        [2, "St Francis Village Junction", "14.00", "11.25"],
        [3, "Villa De Tacloban", "14.00", "11.25"],
        [4, "Brgy 97, Cabalawan Marker", "14.00", "11.25"],
        [5, "San Juanico Bridge Junction", "16.25", "13.00"],
        [6, "Bagacay Elementary School", "18.50", "14.75"],
        [7, "Moderna Hardware Warehouse", "20.50", "16.50"],
        [8, "Villa Cesar Townhomes", "22.75", "18.25"],
        [9, "SOS Children's Village", "25.00", "20.00"],
        [10, "Flying V Gas Station", "27.25", "21.75"],
        [11, "Rotunda", "29.50", "23.50"],
        [12, "Tacloban City Mosque", "31.50", "25.25"],
        [13, "Tacloban Buddhist Temple", "33.75", "27.00"],
        [14, "Cor Paterno St & Avenida Veteranos", "36.00", "28.75"],
        [15, "Cor Juan Luna St & Justice Romualdez St", "38.25", "30.50"],
        [15.6, "Savemore", "39.50", "31.25"],
      ]),
    },
  ],
};

export const nonAirconGuide6: FareGuide = {
  plate: "NBB6990",
  lptrp_no: 6,
  vehicle_class: "non_aircon_modern_puj",
  computation: NON_AIRCON_MODERN,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Tacloban Buddhist Temple", "14.00", "11.25"],
        [2, "Tacloban City Mosque", "14.00", "11.25"],
        [3, "Rotunda", "14.00", "11.25"],
        [4, "Flying V Gas Station", "14.00", "11.25"],
        [5, "SOS Children's Village", "15.80", "12.75"],
        [6, "Villa Cesar Townhomes", "17.50", "14.00"],
        [7, "Moderna Hardware Warehouse", "19.50", "15.50"],
        [8, "Bagacay Elementary School", "21.25", "17.00"],
        [9, "San Juanico Bridge Junction", "23.00", "18.50"],
        [10, "Brgy 97, Cabalawan Marker", "24.75", "19.75"],
        [11, "Villa De Tacloban", "26.50", "21.25"],
        [12, "St Francis Village Junction", "28.50", "22.75"],
        [13, "North Hill Junction", "30.25", "24.25"],
        [14, "New Kawayan Junction", "32.00", "25.50"],
      ]),
    },
    {
      rows: rows([
        [0, "New Kawayan Junction", "0.00", "0.00"],
        [1, "North Hill Junction", "14.00", "11.25"],
        [2, "St Francis Village Junction", "14.00", "11.25"],
        [3, "Villa De Tacloban", "14.00", "11.25"],
        [4, "Brgy 97, Cabalawan Marker", "14.00", "11.25"],
        [5, "San Juanico Bridge Junction", "15.75", "12.75"],
        [6, "Bagacay Elementary School", "17.50", "14.00"],
        [7, "Moderna Hardware Warehouse", "19.50", "15.50"],
        [8, "Villa Cesar Townhomes", "21.25", "17.00"],
        [9, "SOS Children's Village", "23.00", "18.50"],
        [10, "Flying V Gas Station", "24.75", "19.75"],
        [11, "Rotunda", "26.50", "21.25"],
        [12, "Tacloban City Mosque", "28.50", "22.75"],
        [13, "Tacloban Buddhist Temple", "30.25", "24.25"],
        [14, "Cor Paterno St & Avenida Veteranos", "32.00", "25.50"],
        [15, "Cor Juan Luna St & Justice Romualdez St", "33.75", "27.00"],
        [15.6, "Savemore", "35.00", "28.00"],
      ]),
    },
  ],
};

export const guide11: FareGuide = {
  plate: "084409",
  lptrp_no: 11,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Tacloban Buddhist Temple", "12.00", "9.50"],
        [2, "Tacloban City Mosque", "12.00", "9.50"],
        [3, "Rotunda", "12.00", "9.50"],
        [4, "Flying V Gas Station", "12.00", "9.50"],
        [5, "SOS Children's Village", "13.75", "11.00"],
        [6, "Villa Cesar Townhomes", "15.50", "12.50"],
        [7, "Moderna Hardware Warehouse", "17.50", "14.00"],
        [8, "Bagacay Elementary School", "19.25", "15.25"],
        [9, "San Juanico Bridge Junction", "21.00", "16.75"],
        [10, "Brgy 97, Cabalawan Marker", "22.75", "18.25"],
        [11, "Villa De Tacloban", "24.50", "19.75"],
        [12, "St Francis Village Junction", "26.50", "21.00"],
        [13, "North Hill Junction", "28.25", "22.50"],
        [14, "New Kawayan Junction", "30.00", "24.00"],
        [15, "New Hope Village", "31.75", "25.50"],
        [15.5, "Tagpuro", "32.75", "26.25"],
      ]),
    },
    {
      rows: rows([
        [0, "Tagpuro", "0.00", "0.00"],
        [1, "New Hope Village", "12.00", "9.50"],
        [2, "Fuel Link Gas Station", "12.00", "9.50"],
        [3, "GMA", "12.00", "9.50"],
        [4, "Balamban Liempo", "12.00", "9.50"],
        [5, "San Juanico Spring Water", "13.75", "11.00"],
        [6, "Encarnacion Enterprises", "15.50", "12.50"],
        [7, "EVRMC", "17.50", "14.00"],
        [8, "Seaoil Gas Station", "19.25", "15.25"],
        [9, "JS Cocolumber", "21.00", "16.75"],
        [10, "Diit", "22.75", "18.25"],
        [11, "ALS Hardware", "24.50", "19.75"],
        [12, "Benloi", "26.50", "21.00"],
        [13, "JE Mondejar Computer College", "28.25", "22.50"],
        [14, "MV Eva Jocelyn Shrine", "30.00", "24.00"],
        [15, "Torres Junction", "31.75", "25.50"],
        [16, "McDonald's Real", "33.50", "27.00"],
        [17, "Unicity", "35.50", "28.25"],
        [17.4, "Savemore", "36.00", "29.00"],
      ]),
    },
  ],
};

export const airconGuide11: FareGuide = {
  plate: "GAV2674",
  lptrp_no: 11,
  vehicle_class: "aircon_modern_puj",
  computation: AIRCON_MODERN,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Tacloban Buddhist Temple", "14.00", "11.25"],
        [2, "Tacloban City Mosque", "14.00", "11.25"],
        [3, "Rotunda", "14.00", "11.25"],
        [4, "Flying V Gas Station", "14.00", "11.25"],
        [5, "SOS Children's Village", "16.20", "13.00"],
        [6, "Villa Cesar Townhomes", "18.50", "14.75"],
        [7, "Moderna Hardware Warehouse", "20.50", "16.50"],
        [8, "Bagacay Elementary School", "22.75", "18.25"],
        [9, "San Juanico Bridge Junction", "25.00", "20.00"],
        [10, "Brgy 97, Cabalawan Marker", "27.25", "21.75"],
        [11, "Villa De Tacloban", "29.50", "23.50"],
        [12, "St Francis Village Junction", "31.50", "25.25"],
        [13, "North Hill Junction", "33.75", "27.00"],
        [14, "New Kawayan Junction", "36.00", "28.75"],
        [15, "New Hope Village", "38.25", "30.50"],
        [15.5, "Tagpuro", "39.25", "31.50"],
      ]),
    },
    {
      rows: rows([
        [0, "Tagpuro", "0.00", "0.00"],
        [1, "New Hope Village", "14.00", "11.25"],
        [2, "Fuel Link Gas Station", "14.00", "11.25"],
        [3, "GMA", "14.00", "11.25"],
        [4, "Balamban Liempo", "14.00", "11.25"],
        [5, "San Juanico Spring Water", "16.25", "13.00"],
        [6, "Encarnacion Enterprises", "18.50", "14.75"],
        [7, "EVRMC", "20.50", "16.50"],
        [8, "Seaoil Gas Station", "22.75", "18.25"],
        [9, "JS Cocolumber", "25.00", "20.00"],
        [10, "Diit", "27.25", "21.75"],
        [11, "ALS Hardware", "29.50", "23.50"],
        [12, "Benloi", "31.50", "25.25"],
        [13, "JE Mondejar Computer College", "33.75", "27.00"],
        [14, "MV Eva Jocelyn Shrine", "36.00", "28.75"],
        [15, "Torres Junction", "38.25", "30.50"],
        [16, "McDonald's Real", "40.50", "32.25"],
        [17, "Unicity", "42.50", "34.00"],
        [17.4, "Savemore", "43.75", "35.00"],
      ]),
    },
  ],
};

export const nonAirconGuide11: FareGuide = {
  plate: "NBB6994",
  lptrp_no: 11,
  vehicle_class: "non_aircon_modern_puj",
  computation: NON_AIRCON_MODERN,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Tacloban Buddhist Temple", "14.00", "11.25"],
        [2, "Tacloban City Mosque", "14.00", "11.25"],
        [3, "Rotunda", "14.00", "11.25"],
        [4, "Flying V Gas Station", "14.00", "11.25"],
        [5, "SOS Children's Village", "15.80", "12.75"],
        [6, "Villa Cesar Townhomes", "17.50", "14.00"],
        [7, "Moderna Hardware Warehouse", "19.50", "15.50"],
        [8, "Bagacay Elementary School", "21.25", "17.00"],
        [9, "San Juanico Bridge Junction", "23.00", "18.50"],
        [10, "Brgy 97, Cabalawan Marker", "24.75", "19.75"],
        [11, "Villa De Tacloban", "26.50", "21.25"],
        [12, "St Francis Village Junction", "28.50", "22.75"],
        [13, "North Hill Junction", "30.25", "24.25"],
        [14, "New Kawayan Junction", "32.00", "25.50"],
        [15, "New Hope Village", "33.75", "27.00"],
        [15.5, "Tagpuro", "35.50", "28.50"],
      ]),
    },
    {
      rows: rows([
        [0, "Tagpuro", "0.00", "0.00"],
        [1, "New Hope Village", "14.00", "11.25"],
        [2, "Fuel Link Gas Station", "14.00", "11.25"],
        [3, "GMA", "14.00", "11.25"],
        [4, "Balamban Liempo", "14.00", "11.25"],
        [5, "San Juanico Spring Water", "15.75", "12.75"],
        [6, "Encarnacion Enterprises", "17.50", "14.00"],
        [7, "EVRMC", "19.50", "15.50"],
        [8, "Seaoil Gas Station", "21.25", "17.00"],
        [9, "JS Cocolumber", "23.00", "18.50"],
        [10, "Diit", "24.75", "19.75"],
        [11, "ALS Hardware", "26.50", "21.25"],
        [12, "Benloi", "28.50", "22.75"],
        [13, "JE Mondejar Computer College", "30.25", "24.25"],
        [14, "MV Eva Jocelyn Shrine", "32.00", "25.50"],
        [15, "Torres Junction", "33.75", "27.00"],
        [16, "McDonald's Real", "35.50", "28.50"],
        [17, "Unicity", "37.50", "30.00"],
        [17.4, "Savemore", "38.00", "30.50"],
      ]),
    },
  ],
};

export const airconGuide4: FareGuide = {
  plate: "NER3680",
  lptrp_no: 4,
  vehicle_class: "aircon_modern_puj",
  computation: AIRCON_MODERN,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Tacloban Budhist Temple", "14.00", "11.25"],
        [2, "Star Oil", "14.00", "11.25"],
        [3, "EP Fuels", "14.00", "11.25"],
        [4, "Quick Trip Gas Station", "14.00", "11.25"],
        [5, "SOS Children's Village", "16.20", "13.00"],
        [6, "Villa Cesar Townhomes", "18.50", "14.75"],
        [7, "Moderna Hardware Warehouse", "20.50", "16.50"],
        [8, "Virgen de la Candelaria Mission Station", "22.75", "18.25"],
        [9, "San Juanico Bridge Junction", "25.00", "20.00"],
        [10, "Cabalawan", "27.25", "21.75"],
      ]),
    },
    {
      rows: rows([
        [0, "Cabalawan", "0.00", "0.00"],
        [1, "San Juanico Bridge Junction", "14.00", "11.25"],
        [2, "Virgen de la Candelaria Mission Station", "14.00", "11.25"],
        [3, "Moderna Hardware Warehouse", "14.00", "11.25"],
        [4, "Villa Cesar Townhomes", "14.00", "11.25"],
        [5, "SOS Children's Village", "16.25", "13.00"],
        [6, "Quick Trip Gas Station", "18.50", "14.75"],
        [7, "EP Fuels", "20.50", "16.50"],
        [8, "Star Oil", "22.75", "18.25"],
        [9, "Tacloban Budhist Temple", "25.00", "20.00"],
        [10, "Bo's Coffee (Avenida - Veteranos Ave.)", "27.25", "21.75"],
        [11, "Ritz Tower de Leyte", "29.50", "23.50"],
        [12, "Savemore", "31.50", "25.25"],
      ]),
    },
  ],
};

export const guide2: FareGuide = {
  plate: "HVR486",
  lptrp_no: 2,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Tacloban Buddhist Temple", "12.00", "9.50"],
        [2, "Tacloban City Mosque", "12.00", "9.50"],
        [3, "Rotunda", "12.00", "9.50"],
        [4, "Flying V Gas Station", "12.00", "9.50"],
        [5, "SOS Children's Village", "13.75", "11.00"],
        [6, "Mercyville Junction", "15.50", "12.50"],
        [7, "Diit", "17.50", "14.00"],
      ]),
    },
    {
      rows: rows([
        [0, "Diit", "0.00", "0.00"],
        [1, "Diit Police Station", "12.00", "9.50"],
        [2, "By Pass Road Junction", "12.00", "9.50"],
        [3, "LMWD", "12.00", "9.50"],
        [4, "Mango Car Wash Naga Naga", "12.00", "9.50"],
        [5, "Anibong Overpass", "13.75", "11.00"],
        [6, "Shell Gas Station", "15.50", "12.50"],
        [7, "Cor Avenida Veteranos & Paterno St", "17.50", "14.00"],
        [8, "Cor Justice Romualdez & Sto Niño St", "19.25", "15.25"],
        [8.6, "Savemore", "20.25", "16.25"],
      ]),
    },
  ],
};

export const airconGuide2: FareGuide = {
  plate: "NIL8979",
  lptrp_no: 2,
  vehicle_class: "aircon_modern_puj",
  computation: AIRCON_MODERN,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Tacloban Buddhist Temple", "14.00", "11.25"],
        [2, "Tacloban City Mosque", "14.00", "11.25"],
        [3, "Rotunda", "14.00", "11.25"],
        [4, "Flying V Gas Station", "14.00", "11.25"],
        [5, "SOS Children's Village", "16.20", "13.00"],
        [6, "Mercyville Junction", "18.50", "14.75"],
        [7, "Diit", "20.50", "16.50"],
      ]),
    },
    {
      rows: rows([
        [0, "Diit", "0.00", "0.00"],
        [1, "Diit Police Station", "14.00", "11.25"],
        [2, "By Pass Road Junction", "14.00", "11.25"],
        [3, "LMWD", "14.00", "11.25"],
        [4, "Mango Car Wash Naga Naga", "14.00", "11.25"],
        [5, "Anibong Overpass", "16.25", "13.00"],
        [6, "Shell Gas Station", "18.50", "14.75"],
        [7, "Cor Avenida Veteranos & Paterno St", "20.50", "16.50"],
        [8, "Cor Justice Romualdez & Sto Niño St", "22.75", "18.25"],
        [8.6, "Savemore", "24.00", "19.25"],
      ]),
    },
  ],
};

export const guide18: FareGuide = {
  plate: "HVA641",
  lptrp_no: 18,
  vehicle_class: "traditional_puj",
  computation: TRADITIONAL,
  directions: [
    {
      rows: rows([
        [0, "Savemore", "0.00", "0.00"],
        [1, "Sto Niño St Junction", "12.00", "9.50"],
        [2, "Redemptorist Church", "12.00", "9.50"],
        [3, "Kalipayan Road Junction", "12.00", "9.50"],
        [4, "Sagkahan National High School", "12.00", "9.50"],
        [5, "Puregold/Talipapa", "13.75", "11.00"],
      ]),
    },
    {
      rows: rows([
        [0, "Puregold/Talipapa", "0.00", "0.00"],
        [1, "Sagkahan National High School", "12.00", "9.50"],
        [2, "Kalipayan Road Junction", "12.00", "9.50"],
        [3, "Redemptorist Church", "12.00", "9.50"],
        [4, "Gomez St Junction", "12.00", "9.50"],
        [5, "Savemore", "13.75", "11.00"],
      ]),
    },
  ],
};

/** A guide as guides.json holds it: its file and page, as GUIDE_ROUTES names them. */
export type PlacedGuide = FareGuide & { file: string; page: number };

// Every guide of the route table (GUIDE_ROUTES in scripts/guide-routes.mts),
// at its file and page. The tests write these into their copy of guides.json,
// so the route builder and the fare check run on every route. A route build
// adds its guides' printed rows here (docs/route-data-sop.md, step 6).
export const GUIDES: readonly PlacedGuide[] = [
  { ...guide1, file: "traditional", page: 24 },
  { ...airconGuide1, file: "modern", page: 8 },
  { ...guide3, file: "traditional", page: 23 },
  { ...guide7, file: "traditional", page: 1 },
  { ...airconGuide7, file: "modern", page: 18 },
  { ...guide8, file: "traditional", page: 3 },
  // The aircon guide of route 8 prints the same landmarks and km.
  {
    ...guide8,
    plate: "GAT7378",
    vehicle_class: "aircon_modern_puj",
    file: "modern",
    page: 9,
  },
  { ...guide9, file: "traditional", page: 26 },
  { ...guide10, file: "traditional", page: 22 },
  { ...guide12, file: "traditional", page: 14 },
  { ...airconGuide12, file: "modern", page: 5 },
  { ...guide13, file: "traditional", page: 12 },
  { ...airconGuide13, file: "modern", page: 7 },
  { ...guide19, file: "traditional", page: 2 },
  { ...nonAirconGuide19, file: "non-aircon-modern", page: 3 },
  { ...guide5, file: "traditional", page: 5 },
  { ...guide17, file: "traditional", page: 27 },
  { ...guide15, file: "traditional", page: 17 },
  { ...airconGuide15, file: "modern", page: 10 },
  { ...airconGuide16, file: "modern", page: 1 },
  { ...guide6, file: "traditional", page: 19 },
  { ...airconGuide6, file: "modern", page: 11 },
  { ...nonAirconGuide6, file: "non-aircon-modern", page: 1 },
  { ...guide11, file: "traditional", page: 15 },
  { ...airconGuide11, file: "modern", page: 4 },
  { ...nonAirconGuide11, file: "non-aircon-modern", page: 2 },
  { ...airconGuide4, file: "modern", page: 2 },
  { ...guide2, file: "traditional", page: 4 },
  { ...airconGuide2, file: "modern", page: 20 },
  { ...guide18, file: "traditional", page: 8 },
];
