/** Everyone at Kingsley Power. All made up. */
export const PEOPLE = {
  isla: { name: "Isla Watt", role: "Market analyst. Knows why everything moved" },
  skye: { name: "Skye Muirhead", role: "Runs the wind farms" },
  mark: { name: "Mark Doolan", role: "Runs the gas plant at Firehill" },
  morag: { name: "Morag Hardie", role: "Runs the risk team" },
  dev: { name: "Dev Balatoni", role: "Risk analyst" },
  kris: { name: "Kris Wilson", role: "Head of Trading" },
  priya: { name: "Priya Craigen", role: "Middle Office manager" },
  euan: { name: "Euan Lawless", role: "Group Treasury" },
  fiona: { name: "Fiona Bannigan", role: "Group Finance" },
  catriona: {
    name: "Catriona Ashcroft",
    role: "Chief Financial Officer. Chairs the executive risk committee",
  },
  alasdair: {
    name: "Alasdair Erskine",
    role: "Non-executive director. Chairs the board’s risk committee",
  },
  ruth: { name: "Ruth Lambie", role: "Owns Kingsley Power" },
} as const;
export type Person = keyof typeof PEOPLE;
