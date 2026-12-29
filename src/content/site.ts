export const siteConfig = {
  name: "Kotek",
  tagline: "Practise kotekan every day, not just at rehearsal",
  /** The footer’s closing line, the same as the pitch’s. */
  footerLine: "Practise more. Play better. Pass it on.",
  description:
    "Kotek helps gamelan students keep practising on their own gangsa, with the other half played back and every strike checked.",
  /** App Store listing. */
  appStoreUrl: "https://apps.apple.com/app/kotek/id6803080731",
  email: "hello@kotek.app",
  url: "https://kotek.app",
} as const;

/** The page's three chapters, then the questions. */
export const navLinks = [
  { href: "/#story", label: "Story" },
  { href: "/#features", label: "Features" },
  { href: "/#impact", label: "Impact" },
  { href: "/#faq", label: "FAQ" },
] as const;

export const footerGroups = [
  {
    heading: "Kotek",
    links: [
      { href: "/#story", label: "Story" },
      { href: "/#features", label: "Features" },
      { href: "/#impact", label: "Impact" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
  {
    heading: "Community",
    links: [
      { href: "/#get-involved", label: "Get involved" },
      { href: "/feedback", label: "Feedback wall" },
      { href: "/spin", label: "Prize wheel" },
      { href: "/photobooth", label: "Photobooth" },
    ],
  },
  {
    heading: "Help",
    links: [
      { href: "/support", label: "Support" },
      { href: `mailto:${siteConfig.email}`, label: "Contact us" },
      { href: "/delete-account", label: "Delete your account" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms of Use" },
    ],
  },
] as const;
