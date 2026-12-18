/** FIFA-style 3-letter country codes → ISO 3166-1 alpha-2 for flag emoji. */
const ISO2: Record<string, string> = {
  AIA: 'AI',
  ARG: 'AR',
  ARU: 'AW',
  ATG: 'AG',
  BAH: 'BS',
  BER: 'BM',
  BLZ: 'BZ',
  BOL: 'BO',
  BON: 'BQ',
  BRA: 'BR',
  BRB: 'BB',
  CAN: 'CA',
  CAY: 'KY',
  CHI: 'CL',
  COL: 'CO',
  CRC: 'CR',
  CUB: 'CU',
  CUW: 'CW',
  DMA: 'DM',
  DOM: 'DO',
  ECU: 'EC',
  GLP: 'GP',
  GRN: 'GD',
  GUF: 'GF',
  GUA: 'GT',
  GUY: 'GY',
  HAI: 'HT',
  HON: 'HN',
  JAM: 'JM',
  LCA: 'LC',
  MEX: 'MX',
  MTQ: 'MQ',
  NCA: 'NI',
  PAN: 'PA',
  PAR: 'PY',
  PER: 'PE',
  PUR: 'PR',
  SKN: 'KN',
  SLV: 'SV',
  SMA: 'SX',
  SMN: 'MF',
  SUR: 'SR',
  TCA: 'TC',
  TRI: 'TT',
  URU: 'UY',
  USA: 'US',
  VEN: 'VE',
  VGB: 'VG',
  VIN: 'VC',
  VIR: 'VI'
};

const regionalIndicators = (iso2: string): string =>
  [...iso2]
    .map((char) => String.fromCodePoint(0x1f1e6 + char.charCodeAt(0) - 65))
    .join('');

/** Flag emoji for a FIFA country code (e.g. 'MEX' → 🇲🇽). Empty string when
 * the code is unknown. */
export const flagEmoji = (countryCode: string | undefined): string => {
  const iso2 = countryCode ? ISO2[countryCode] : undefined;
  return iso2 ? regionalIndicators(iso2) : '';
};
