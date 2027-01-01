/**
 * Configuration métier spécifique par établissement.
 * Certains établissements (écoles coraniques / franco-arabes) ne reçoivent pas
 * d'élèves affectés par l'État et n'utilisent pas la distinction Affecté / Non affecté.
 */

export const KADY_SCHOOL_ID = 'a340e59e-7465-4a76-b8f3-43b204e3411d';

export const NO_AFFECTATION_SCHOOL_IDS = new Set([
  'd5f18887-c0dd-4380-bbae-06781b4887df', // مركز تعليم القرآن (quran)
  '861f1343-a5ad-42f8-9462-8ec9373b698d', // École Dar Al-Arqam (arqam)
  '509a77a3-5612-45e2-b762-26ff3a4acbdb', // مدرسة راية الاسلام (raya1)
  '7821f66d-e98f-433d-9b6c-25810ee866e0', // مدرسة راية الاسلام (raya2)
  '5ef01584-6113-413d-8f3e-c5c5ac3e95ee', // RAYAT2 EXAMAIN (rayat2exam)
  'ad96bbb9-6ba4-4ff5-9bfd-9c411ad54a8c', // CHERIFLA ARABE (cherifla3)
  '0e7d2ea1-cb85-4ca6-8b90-15aa5ebc1148', // مدرسة ابن تيمية ديفو-داتا (taymiyat)
]);

export const NO_AFFECTATION_SUBDOMAINS = new Set([
  'quran',
  'taalimquran',
  'arqam',
  'raya1',
  'raya2',
  'rayat2exam',
  'cherifla3',
  'taymiyat',
]);

export function schoolUsesAffectation(school?: any): boolean {
  if (!school) return true;

  const id = String(school.school_id || school.id || '').trim();
  if (id && NO_AFFECTATION_SCHOOL_IDS.has(id)) return false;

  const sub = String(school.subdomain || '').toLowerCase().trim();
  if (sub && NO_AFFECTATION_SUBDOMAINS.has(sub)) return false;

  const rawName = `${school.school_name || ''} ${school.name || ''}`.toLowerCase();
  if (
    rawName.includes('مركز تعليم القرآن') ||
    rawName.includes('taalim') ||
    rawName.includes("centre d'enseignement coranique") ||
    rawName.includes('dar al-arqam') ||
    rawName.includes('راية الاسلام') ||
    rawName.includes('راية الإسلام') ||
    rawName.includes('cherifla arabe') ||
    rawName.includes('ابن تيمية')
  ) {
    return false;
  }

  return true;
}

/**
 * Détecte l'établissement DAR-TAWHID (Collège Privé Dar-Tawhid Divo)
 * pour lui appliquer sa maquette officielle de bulletin trimestriel.
 */
export function isDarTawhidSchool(school?: any): boolean {
  if (!school) return false;
  const rawName = `${school.school_name || ''} ${school.name || ''} ${school.subdomain || ''}`.toLowerCase();
  return (
    rawName.includes('dar-tawhid') ||
    rawName.includes('dar tawhid') ||
    rawName.includes('dartawhid') ||
    rawName.includes('دار التوحيد')
  );
}

/**
 * Détecte l'établissement Centre d'Enseignement Coranique (taalimquran / مركز تعليم القرآن)
 * pour lui appliquer sa maquette bilingue officielle.
 */
export function isTaalimQuranSchool(school?: any): boolean {
  if (!school) return false;
  const id = String(school.school_id || school.id || '').trim();
  if (id === 'd5f18887-c0dd-4380-bbae-06781b4887df') return true;
  const sub = String(school.subdomain || '').toLowerCase().trim();
  if (sub === 'taalimquran' || sub === 'quran') return true;
  const rawName = `${school.school_name || ''} ${school.name || ''} ${school.school_name_ar || ''}`.toLowerCase();
  return (
    rawName.includes('مركز تعليم القرآن') ||
    rawName.includes('taalimquran') ||
    rawName.includes('taalim') ||
    rawName.includes("centre d'enseignement coranique")
  );
}

/**
 * Détecte l'établissement RAYAT2 EXAMAIN (rayat2exam / مدرسة راية الإسلام)
 * pour lui appliquer sa maquette bilingue double tableau côte à côte.
 */
export function isRayatExamSchool(school?: any): boolean {
  if (!school) return false;
  const id = String(school.school_id || school.id || '').trim();
  if (id === '5ef01584-6113-413d-8f3e-c5c5ac3e95ee') return true;
  const sub = String(school.subdomain || '').toLowerCase().trim();
  if (sub === 'rayat2exam') return true;
  const rawName = `${school.school_name || ''} ${school.name || ''} ${school.school_name_ar || ''}`.toLowerCase();
  return (
    rawName.includes('rayat2') ||
    rawName.includes('rayat2exam') ||
    rawName.includes('madraddat rayatil islam') ||
    rawName.includes('madrassat rayatil islam')
  );
}
