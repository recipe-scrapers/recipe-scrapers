import type {
  DurationWords,
  IngredientFillWords,
  IngredientHalfWords,
  IngredientUnitWords,
  RangeWords,
  StepLabelWords,
  YieldWords,
} from './types'

export const durationWords: DurationWords = {
  days: ['dni', 'dzień', 'doba', 'doby'],
  hours: ['godziny', 'godzina', 'godzin', 'godzinę', 'godz'],
  minutes: ['minuty', 'minuta', 'minut', 'minutę'],
  seconds: ['sekundy', 'sekunda', 'sekund'],
  quarters: ['kwadrans', 'kwadranse'],
  joiners: ['i', 'oraz'],
  halves: ['pół'],
  halvesBefore: ['i pół'],
  // Half an hour.
  spans: ['półgodziny'],
}

export const rangeWords: RangeWords = ['do', 'lub', 'albo']

export const yieldWords: YieldWords = {
  servings: ['porcje', 'porcji', 'osoby', 'osób', 'os'],
  serving: ['porcja', 'porcję', 'osoba', 'osobę'],
  connectors: ['dla', 'na', 'z', 'i'],
  leadIns: ['około', 'ok'],
  items: ['sztuk', 'sztuki', 'sztuka', 'szt'],
  children: ['dzieci', 'dziecko'],
  oneChild: ['jedno dziecko'],
}

export const stepLabelWords: StepLabelWords = ['krok']

export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['gramy', 'gramów'],
  decagram: ['dekagram', 'dekagramy', 'dekagramów', 'deko'],
  kilogram: ['kilogramy', 'kilogramów', 'kilograma'],
  liter: ['litr', 'litry', 'litrów', 'litra'],
  milliliter: ['mililitr', 'mililitry', 'mililitrów'],
  // A szklanka is 250 ml, a metric cup.
  cup: ['szklanka', 'szklanki', 'szklanek', 'szkl'],
  tablespoon: ['łyżka', 'łyżki', 'łyżek'],
  teaspoon: ['łyżeczka', 'łyżeczki', 'łyżeczek'],
  pinch: ['szczypta', 'szczypty', 'szczypt'],
  clove: ['ząbek', 'ząbki', 'ząbków'],
  can: ['puszka', 'puszki', 'puszek'],
  bunch: ['pęczek', 'pęczki', 'pęczków'],
  package: ['opakowanie', 'opakowania', 'opakowań', 'paczka', 'paczki', 'paczek'],
  piece: ['sztuka', 'sztuki', 'sztuk', 'szt'],
  sprig: ['gałązka', 'gałązki', 'gałązek'],
  drop: ['kropla', 'krople', 'kropli'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],

  // "Dag" is a day in Dutch and Swedish.
  decagram: ['dag'],
  tablespoon: ['łyż'],
}

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['i'],
  halves: ['pół'],
}

/** "Heaped", "level" and "scant", for one spoon and for a few. */
export const ingredientFillWords: IngredientFillWords = [
  'czubata',
  'czubate',
  'płaska',
  'płaskie',
  'niepełna',
  'niepełne',
]
