import { AldiSued } from './aldisued'

/** ALDI SUISSE, which has the same pages as ALDI SÜD. */
export class AldiSuisse extends AldiSued {
  static override host() {
    return 'aldi-suisse.ch'
  }
}
