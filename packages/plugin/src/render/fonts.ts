import { fontIdentity } from '@rhonde-kit/core';
import { PluginProblem } from '../problem';

function faceKey(font: FontName): string {
  return JSON.stringify([font.family, font.style]);
}

// One collection per preflight, including the fresh check just before rendering.
export class FontPreflight {
  private readonly required = new Map<string, FontName>();
  private readonly missing = new Map<string, FontName>();
  private readonly mixedReferences: FontName[][] = [];
  private unidentified = false;
  private readonly exactOnly = new Set<string>();
  private readonly resolved = new Map<string, FontName>();
  private readonly reasons = new Map<string, string>();
  private catalogue?: Promise<FontName[]>;

  private available(): Promise<FontName[]> {
    return (this.catalogue ??= figma
      .listAvailableFontsAsync()
      .then((items) => items.map((item) => item.fontName)));
  }

  require(font: FontName, exactOnly = false): void {
    this.required.set(faceKey(font), font);
    if (exactOnly) this.exactOnly.add(faceKey(font));
  }

  resolvedFont(font: FontName): FontName {
    return this.resolved.get(faceKey(font)) ?? font;
  }

  checkReference(text: TextNode): void {
    const missing = text.hasMissingFont;
    const fonts =
      text.fontName === figma.mixed
        ? text.getRangeAllFontNames(0, text.characters.length)
        : [text.fontName];
    // A plan alias must never bypass a missing font on existing text.
    for (const font of fonts) this.exactOnly.add(faceKey(font));
    if (!fonts.length) this.unidentified = true;
    else if (!missing) fonts.forEach((font) => this.require(font));
    else if (fonts.length === 1 && fonts[0]) this.missing.set(faceKey(fonts[0]), fonts[0]);
    else this.mixedReferences.push(fonts);
  }

  private async identifyMixedFonts(): Promise<void> {
    if (!this.mixedReferences.length) return;
    try {
      const available = new Set((await this.available()).map(faceKey));
      for (const fonts of this.mixedReferences) {
        const absent = fonts.filter((font) => !available.has(faceKey(font)));
        if (!absent.length) this.unidentified = true;
        for (const font of absent) this.missing.set(faceKey(font), font);
      }
    } catch {
      // Keep known failures even when Figma cannot enumerate a mixed reference.
      this.unidentified = true;
    }
  }

  private async retryEquivalentFaces(): Promise<void> {
    const failed = [...this.missing].filter(([key]) => !this.exactOnly.has(key));
    if (!failed.length) return;
    let catalogue: FontName[];
    try {
      catalogue = await this.available();
    } catch {
      return;
    }
    const byIdentity = new Map<string, Map<string, FontName>>();
    for (const [, font] of failed) byIdentity.set(fontIdentity(font), new Map());
    for (const font of catalogue) {
      const identity = fontIdentity(font);
      byIdentity.get(identity)?.set(faceKey(font), font);
    }
    const retries = new Map<string, boolean>();
    for (const [key, font] of failed) {
      const matches = byIdentity.get(fontIdentity(font));
      if (!matches?.size) {
        this.reasons.set(key, 'not listed by Figma');
        continue;
      }
      if (matches.has(key)) {
        this.reasons.set(key, 'listed by Figma but failed to load');
        continue;
      }
      const [candidate] = matches.values();
      if (matches.size !== 1 || !candidate) {
        this.reasons.set(key, 'multiple matches, use the exact family and style from Figma');
        continue;
      }
      const canonical = faceKey(candidate);
      if (!retries.has(canonical)) {
        try {
          if (!this.required.has(canonical)) await figma.loadFontAsync(candidate);
          retries.set(canonical, !this.missing.has(canonical));
        } catch {
          retries.set(canonical, false);
        }
      }
      if (retries.get(canonical)) {
        this.resolved.set(key, candidate);
        this.missing.delete(key);
      } else this.reasons.set(key, 'listed by Figma but failed to load');
    }
  }

  async load(): Promise<void> {
    await this.identifyMixedFonts();
    const pending = [...this.required].filter(([key]) => !this.missing.has(key));
    // Bound concurrent Figma calls and preserve plan order regardless of completion time.
    const batchSize = 12;
    for (let i = 0; i < pending.length; i += batchSize) {
      const batch = pending.slice(i, i + batchSize);
      const results = await Promise.all(
        batch.map(async ([key, font]) => {
          try {
            await figma.loadFontAsync(font);
          } catch {
            return { key, font };
          }
        }),
      );
      for (const failed of results) if (failed) this.missing.set(failed.key, failed.font);
    }
    await this.retryEquivalentFaces();
    if (!this.missing.size && !this.unidentified) return;
    const lines = [...this.missing].map(([key, { family, style }]) => {
      const reason = this.reasons.get(key);
      return `• ${family} ${style}${reason ? ' — ' + reason : ''}`;
    });
    if (this.unidentified)
      lines.push('• Figma could not identify a missing font in the reference text.');
    throw new PluginProblem(
      'MISSING_FONT',
      [
        'Figma could not load the following fonts:',
        ...lines,
        'Make these fonts available in Figma or update the plan, then check again.',
      ].join('\n'),
    );
  }
}
