type Face = { family: string; style: string };

// Some fonts encode the weight in the legacy family name and others in the style.
// Preserve the weight and slant. Never rank "close" faces as equivalent.
const weightSuffix =
  /^(.+?)[ -]((?:(?:extra|ultra|semi|demi)[ -]?)?(?:thin|light|medium|bold|black|heavy)|hairline|book)(?:[ -]?(italic|oblique))?$/;

export function fontIdentity(font: Face): string {
  let family = font.family.trim().toLowerCase().replace(/\s+/g, ' ');
  let style = font.style.toLowerCase().replace(/[\s-]+/g, '');
  const suffix = weightSuffix.exec(family);
  if (
    suffix?.[1] &&
    suffix[2] &&
    (style === 'regular' || (!suffix[3] && (style === 'italic' || style === 'oblique')))
  ) {
    family = suffix[1];
    style = suffix[2].replace(/[\s-]+/g, '') + (suffix[3] ?? (style === 'regular' ? '' : style));
  }
  return JSON.stringify([family, style]);
}
