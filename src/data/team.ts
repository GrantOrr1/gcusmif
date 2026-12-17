export type TeamMember = {
  name: string;
  role: string;
  sector?: string;
  bio?: string;
  photoUrl?: string;
  linkedinUrl?: string;
  email?: string;
  substackUrl?: string;
  /** On the Marketing & Outreach Team, in addition to (or instead of) a sector position. */
  marketingOutreach?: boolean;
};

/**
 * The roster as it stood when the team moved into the database. It is only used
 * once, to seed the `team_members` table the first time the site starts against
 * an empty database. After that, the roster is managed on the site at
 * /manage-team, and editing this list has no effect.
 */
export const TEAM_SEED: TeamMember[] = [
  { name: "Colby Schmidt", role: "Portfolio Manager", email: "cschmidt34@my.gcu.edu" },
  {
    name: "Carson Maxey",
    role: "Sector Head of Healthcare",
    sector: "Healthcare",
    email: "cmaxey4@my.gcu.edu",
  },
  { name: "Shane Feichtinger", role: "Sector Head of Industrials", sector: "Industrials" },
  { name: "Ethan Noel", role: "Sector Head of Energy", sector: "Energy" },
  { name: "Braden Abshire", role: "Sector Head of TMT", sector: "TMT" },
  { name: "Beau Brannnon", role: "Sector Head of Consumer", sector: "Consumer" },
  { name: "Matthew St Arnold", role: "Analyst", sector: "Financials" },
  { name: "Sophia Topino", role: "Analyst", sector: "Financials" },
  { name: "Grant Orr", role: "Senior Analyst", sector: "Healthcare", email: "gorr@my.gcu.edu" },
  { name: "Jasmina Wessels", role: "Analyst", sector: "Healthcare" },
  { name: "Leon Ray", role: "Analyst", sector: "Healthcare", email: "LRay22@my.gcu.edu" },
  { name: "Maya Jacobs", role: "Analyst", sector: "Healthcare", marketingOutreach: true },
  { name: "Ben Hughs", role: "Analyst", sector: "TMT" },
  { name: "Sam Kingsbury", role: "Analyst", sector: "Energy" },
  { name: "Victor Estrada Leon", role: "Analyst", sector: "Energy" },
  { name: "Daniel Frohling", role: "Analyst", sector: "Energy" },
  { name: "Yakob Tsige Leggesse", role: "Analyst", sector: "Industrials" },
  { name: "Damon Harris", role: "Analyst", sector: "Industrials" },
  { name: "Freddy Escarrega", role: "Analyst", sector: "Consumer" },
  { name: "Maddy Field", role: "Analyst", sector: "Consumer", marketingOutreach: true },
  { name: "Braden TeWinkel", role: "Analyst", sector: "Industrials" },
  { name: "Jada Wright", role: "Analyst", sector: "Consumer" },
  { name: "Jayden Nelson", role: "Analyst", sector: "TMT" },
  { name: "Eric Prabakaran", role: "Mentee Analyst", sector: "Healthcare" },
  { name: "Benson Pourbaix", role: "Mentee Analyst", sector: "TMT" },
  { name: "Ryan Kaupie", role: "Mentee Analyst", sector: "Consumer" },
  { name: "Savannah Burgara", role: "Mentee Analyst", sector: "Financials" },
  { name: "Leo Soter", role: "Mentee Analyst", sector: "Consumer" },
  { name: "Juliet Garrabrants", role: "Mentee Analyst", sector: "Financials" },
  { name: "Charlie Adams", role: "Mentee Analyst", sector: "Energy" },
  { name: "Jaron Castellanos", role: "Analyst", sector: "Fixed Income Advisor" },
  { name: "Michael Reed", role: "Alumni Advisor", sector: "Alumni Advisor" },
];
