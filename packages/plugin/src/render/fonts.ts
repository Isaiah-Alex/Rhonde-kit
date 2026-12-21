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

  require(font: FontName): void {
    this.required.set(faceKey(font), font);
  }

  checkReference(text: TextNode): void {
    const missing = text.hasMissingFont;
    const fonts =
      text.fontName === figma.mixed
        ? text.getRangeAllFontNames(0, text.characters.length)
        : [text.fontName];
    if (!fonts.length) this.unidentified = true;
    else if (!missing) fonts.forEach((font) => this.require(font));
    else if (fonts.length === 1 && fonts[0]) this.missing.set(faceKey(fonts[0]), fonts[0]);
    else this.mixedReferences.push(fonts);
  }

  private async identifyMixedFonts(): Promise<void> {
    if (!this.mixedReferences.length) return;
    try {
      const available = new Set(
        (await figma.listAvailableFontsAsync()).map(({ fontName }) => faceKey(fontName)),
      );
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
    if (!this.missing.size && !this.unidentified) return;
    const lines = [...this.missing.values()].map(({ family, style }) => `• ${family} ${style}`);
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
