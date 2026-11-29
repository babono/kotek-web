export const wheelCopy = {
  eyebrow: "Prize wheel",
  title: "Spin to win prize",
  description:
    "Come and find us at the booth, give the wheel a spin, and take home a little piece of Kotek.",

  setUp: "Set up wheel",
  setupTitle: "Set up the wheel",
  setupIntro:
    "Chance is how likely a prize is. Pies is how many wedges it takes on the wheel. They are separate, so a prize can fill the wheel and still be rare.",
  prizeName: "Prize",
  chance: "Chance",
  pies: "Pies",
  colour: "Colour",
  grand: "Grand prize",
  addPrize: "Add a prize",
  removePrize: (name: string) => `Remove ${name || "this prize"}`,
  totalPies: (n: number) => `${n} ${n === 1 ? "pie" : "pies"} on the wheel`,
  scaled: (total: number) =>
    `The chances add up to ${total}%, so they are scaled to make 100%. Real odds are shown on the right.`,
  save: "Save wheel",
  cancel: "Cancel",
  restore: "Back to default",
  preview: "Preview",

  trickTitle: "Grand prize on demand",
  trick:
    "Before a spin, tap the Kotek logo in the middle of the wheel three times (or press G on a keyboard). The dot on the pointer turns gold, and the next spin lands on the grand prize. Do it again to cancel.",
  noGrand: "Pick a grand prize above to use this.",

  won: "You won",
  wonGrand: "Grand prize!",
  claim: "Show this screen to someone at the booth to claim it.",
  close: "Close",
} as const;

export const toneNames = {
  merah: "Merah",
  sangsih: "Sangsih",
  kuning: "Kuning",
  pandan: "Pandan",
  kayu: "Kayu",
  ireng: "Ireng",
} as const;
