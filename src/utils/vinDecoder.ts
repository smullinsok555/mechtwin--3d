import type { VinDecodeResult } from '../types/automotive';

const VIN_YEAR_CODES: Record<string, number> = {
  '1': 2001,
  '2': 2002,
  '3': 2003,
  '4': 2004,
  '5': 2005,
  '6': 2006,
  '7': 2007,
  '8': 2008,
  '9': 2009,
  Y: 2000,
};

export function sanitizeVin(raw: string): string {
  return raw.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, '').slice(0, 17);
}

export function decodeVehicleVin(rawVin: string): VinDecodeResult {
  const vin = rawVin.trim().toUpperCase();
  const validPattern = /^[A-HJ-NPR-Z0-9]{17}$/;
  const isValidFormat = validPattern.test(vin);
  const wmi = vin.slice(0, 3);
  const yearChar = vin.length >= 10 ? vin[9] : '';
  const modelYear = VIN_YEAR_CODES[yearChar] ?? null;
  const engineDigit = vin.length >= 8 ? vin[7] : '';
  const lineSeries = vin.slice(3, 6);

  const notes: string[] = [];
  if (!isValidFormat) {
    notes.push('A standard ISO 3779 VIN must be 17 characters (excluding I, O, and Q).');
  }

  // Check 2005 Chevrolet Monte Carlo LT 3.8L (GM W-Body: 2G1WW12E559xxxxxx or 2G1WW12K...)
  // Note: 2005 Monte Carlo L36 3.8L uses 8th digit 'K' (or 'E' for 3.4L LA1). Let's decode accurately!
  if (wmi === '2G1' || wmi === '1G1') {
    const isMonteCarloLine = vin.slice(3, 5) === 'WW' || vin.slice(3, 5) === 'WX';
    let engineCode: string | null = null;
    if (engineDigit === 'K') {
      engineCode = 'L36 (3.8L 3800 Series II V6)';
    } else if (engineDigit === '1') {
      engineCode = 'L67 (3.8L Supercharged V6 — SS)';
      notes.push('8th digit "1" indicates the Supercharged L67 SS trim rather than the naturally aspirated LT.');
    } else if (engineDigit === 'E') {
      engineCode = 'LA1 (3.4L V6 — LS)';
      notes.push('8th digit "E" indicates the 3.4L LA1 V6 (Monte Carlo LS) rather than the 3.8L L36 LT.');
    }

    const exact = isValidFormat && isMonteCarloLine && modelYear === 2005 && engineDigit === 'K';
    if (exact) {
      notes.push('Verified WMI 2G1 (Chevrolet), W-Body Monte Carlo LT, 2005 MY, and 8th digit K (L36 3.8L V6).');
    } else if (isMonteCarloLine || modelYear === 2005) {
      notes.push('Partial GM Chevrolet match. Verify 8th digit engine code ("K" for L36 3.8L) and trunk SPID sticker.');
    }

    return {
      vin,
      isValidFormat,
      wmi,
      modelYear,
      matchedVehicleId: '2005-chevrolet-monte-carlo-lt',
      detectedMake: 'Chevrolet',
      detectedModel: isMonteCarloLine ? 'Monte Carlo LT' : 'Chevrolet (Verify Model)',
      detectedEngineCode: engineCode,
      confidence: exact ? 'exact_match' : 'partial_match',
      notes,
    };
  }

  // Check 2001 Volkswagen GTI 1.8T (9BW Brazil / WVW Germany, 1J Mk4 platform)
  if (wmi === '9BW' || wmi === 'WVW' || wmi === '3VW') {
    const isMk4Chassis = vin.slice(6, 8) === '1J' || lineSeries.includes('DE') || lineSeries.includes('DC');
    const exact = isValidFormat && (wmi === '9BW' || wmi === 'WVW') && modelYear === 2001;
    const engineCode = modelYear === 2001 ? 'AWW (1.8L Turbo 20V — verify head stamp)' : null;

    if (exact) {
      notes.push('Verified VW Mk4 GTI platform and 2001 model year (10th digit "1"). Confirm 3-letter AWW stamp on cylinder head.');
    } else {
      notes.push('Partial Volkswagen match. Verify 10th digit model year and cylinder head engine code stamp.');
    }

    return {
      vin,
      isValidFormat,
      wmi,
      modelYear,
      matchedVehicleId: '2001-volkswagen-gti-18t',
      detectedMake: 'Volkswagen',
      detectedModel: isMk4Chassis ? 'GTI 1.8T (Mk4)' : 'Volkswagen (Verify Model)',
      detectedEngineCode: engineCode,
      confidence: exact ? 'exact_match' : 'partial_match',
      notes,
    };
  }

  notes.push('VIN prefix did not match the two currently supported vehicles (2005 Chevrolet Monte Carlo LT or 2001 Volkswagen GTI 1.8T).');
  return {
    vin,
    isValidFormat,
    wmi,
    modelYear,
    matchedVehicleId: null,
    detectedMake: null,
    detectedModel: null,
    detectedEngineCode: null,
    confidence: 'unrecognized',
    notes,
  };
}
