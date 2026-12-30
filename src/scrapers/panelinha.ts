import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText, texts } from '@/utils/dom'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes, statesTime } from '@/utils/parsing'

/** Panelinha shows the servings and the time only on the page. */
export class Panelinha extends AbstractScraper {
  static host() {
    return 'panelinha.com.br'
  }

  protected override readonly extractors = {
    // Quick recipes say "Pá-Pum" instead of a time.
    totalTime: (prevValue) => {
      const [time] = texts(this.$, '.stats dt:contains("Tempo de preparo") + dd')
      return prevValue ?? (time && statesTime(time) ? parseMinutes(time, 'pt') : null)
    },
    yields: (prevValue) =>
      prevValue || parseYields(requiredText(this.$, '.stats dt:contains("Serve") + dd', 'yields')),
  } satisfies ScraperExtractors
}
