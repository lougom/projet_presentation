// Forme de recherche d'un texte : minuscules, sans accents ni ligatures. « Œufs » et « oeufs » deviennent « oeufs ».
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}
