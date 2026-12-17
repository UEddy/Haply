export interface QuoteCase {
  n: number;
  packageId: string;
  date: string;
  speaker: string;
  quote: string;
  page: number;
}

export const QUOTE_CASES: QuoteCase[] = [
  {
    n: 1,
    packageId: "CHRG-117shrg48918",
    date: "2021-07-15",
    speaker: "powell",
    quote: "we think that those things are clearly temporary",
    page: 24,
  },
  {
    n: 2,
    packageId: "CHRG-117shrg52248",
    date: "2021-11-30",
    speaker: "powell",
    quote: "it is probably a good time to retire that word",
    page: 11,
  },
  {
    n: 3,
    packageId: "CHRG-117shrg47083",
    date: "2021-03-24",
    speaker: "powell",
    quote: "We expect that they will be transitory or temporary.",
    page: 16,
  },
  {
    n: 4,
    packageId: "CHRG-117shrg44741",
    date: "2021-02-23",
    speaker: "powell",
    quote:
      "I really do not expect that we will be in a situation where inflation rises to troubling levels.",
    page: 18,
  },
  {
    n: 5,
    packageId: "CHRG-117shrg55794",
    date: "2022-06-22",
    speaker: "powell",
    quote: "Inflation has obviously surprised to the upside over the past year",
    page: 7,
  },
  {
    n: 6,
    packageId: "CHRG-117shrg51633",
    date: "2021-06-16",
    speaker: "yellen",
    quote: "this bout is temporary",
    page: 16,
  },
];
