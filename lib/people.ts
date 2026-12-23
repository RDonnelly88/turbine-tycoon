/** Everyone at Kelpie Energy. All made up. */
export const PEOPLE = {
  isla: { name: "Isla Munro", role: "Market analyst. Knows why everything moved" },
  gordon: { name: "Gordon Laird", role: "Runs the gas plant at Ardvane" },
  morag: { name: "Morag Sinclair", role: "Runs the risk team" },
  dev: { name: "Dev Okafor", role: "Risk analyst" },
  callum: { name: "Callum Reid", role: "Head of Trading" },
  priya: { name: "Priya Nair", role: "Middle Office manager" },
  euan: { name: "Euan Baxter", role: "Group Treasury" },
  fiona: { name: "Fiona Gallacher", role: "Group Finance" },
  catriona: { name: "Catriona Muir", role: "Chief Financial Officer. Chairs the executive risk committee" },
  alasdair: { name: "Alasdair Thom", role: "Non-executive director. Chairs the board’s risk committee" },
  ruth: { name: "Ruth Ferrier", role: "Chief executive" },
} as const;
export type Person = keyof typeof PEOPLE;
