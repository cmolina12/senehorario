// Where "Encajan" looks for courses that fit the option on screen.

export const FIT_ATTRS = [
  { code: "ECUR", label: "Tipo E" },
  { code: "EPSI", label: "Epsilon" },
  { code: "INGL", label: "Inglés" },
] as const;

export type FitSource = { kind: "cbu" } | { kind: "attr"; code: string } | { kind: "department"; code: string };

export const CBU_SOURCE: FitSource = { kind: "cbu" };

export const fitSourceKey = (source: FitSource) =>
  source.kind === "cbu" ? "cbu" : `${source.kind}:${source.code}`;

/** "CBUs", "cursos Tipo E", "cursos de IIND". */
export function fitSourceLabel(source: FitSource): string {
  if (source.kind === "cbu") return "CBUs";
  if (source.kind === "department") return `cursos de ${source.code}`;
  const attr = FIT_ATTRS.find((a) => a.code === source.code);
  return source.code === "INGL" ? "cursos en inglés" : `cursos ${attr?.label ?? source.code}`;
}

/** Department codes in the catalog, as suggestions; any 3–5 letter code still works. */
export const DEPARTMENTS = [
  "ADES", "ADMI", "AFIN", "ANTR", "APCL", "ARQT", "ARQU", "ARTE", "ARTI", "AUTO", "BCOM", "BIOE", "BIOL",
  "CAMB", "CBCC", "CBIO", "CCDE", "CCOM", "CHNA", "CIDE", "CIRG", "CISO", "CPER", "CPOL", "DADM", "DATA",
  "DCHO", "DCOM", "DDER", "DECA", "DEIN", "DEMP", "DENI", "DEPI", "DEPO", "DEPR", "DERE", "DERP", "DGGJ",
  "DGIT", "DISO", "DLIT", "DPEN", "DPRO", "DPUB", "DPUC", "DTSD", "ECON", "EDUC", "EECO", "EGOB", "EINT",
  "EMAT", "EMBA", "ENEG", "ENFO", "ENFP", "EPAH", "EPEM", "EPID", "ESCR", "ETRI", "FARH", "FCIE", "FILO",
  "FISI", "GEOC", "GEST", "GINE", "GLOB", "GPUB", "HART", "HDIG", "HIST", "IBIO", "ICYA", "IDOC", "IELE",
  "IGCO", "IIND", "IING", "IMEC", "IMER", "INTL", "IQYA", "ISIS", "LEGI", "LENG", "LITE", "MAGF", "MAGI",
  "MAIA", "MAIT", "MARQ", "MART", "MATE", "MBAV", "MBIO", "MBIT", "MCLA", "MDER", "MDIS", "MECA", "MECU",
  "MEDI", "MFIN", "MGAD", "MGAP", "MGEO", "MGIT", "MGPA", "MGPD", "MGPU", "MHAR", "MIAD", "MIIA", "MIID",
  "MIMC", "MINE", "MISE", "MISW", "MLIT", "MMBA", "MMER", "MMUS", "MPAZ", "MPCU", "MPER", "MSCM", "MSIN",
  "MTRI", "MTRM", "MUSI", "NADI", "PATO", "PEDI", "PMED", "PSCL", "PSIC", "PSIG", "PSIQ", "QUIM", "RDSV",
  "SOCI", "SPUB", "TEST", "UROL",
];
