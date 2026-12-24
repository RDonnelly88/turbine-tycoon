/** Everyone at Kingsley Power. All made up. */
export const PEOPLE = {
  isla: { name: "Isla Munro", role: "Market analyst. Knows why everything moved" },
  mark: { name: "Mark Doolan", role: "Runs the gas plant at Ardvane" },
  morag: { name: "Morag Sinclair", role: "Runs the risk team" },
  dev: { name: "Dev Okafor", role: "Risk analyst" },
  kris: { name: "Kris Wilson", role: "Head of Trading" },
  priya: { name: "Priya Nair", role: "Middle Office manager" },
  euan: { name: "Euan Baxter", role: "Group Treasury" },
  fiona: { name: "Fiona McQuade", role: "Group Finance" },
  catriona: { name: "Catriona Muir", role: "Chief Financial Officer. Chairs the executive risk committee" },
  alasdair: { name: "Alasdair Erskine", role: "Non-executive director. Chairs the board’s risk committee" },
  ruth: { name: "Ruth Lambie", role: "Chief executive" },
} as const;
export type Person = keyof typeof PEOPLE;
