import type {
  DurationWords,
  IngredientHalfWords,
  IngredientUnitWords,
  RangeWords,
  StepLabelWords,
  YieldWords,
} from './types'

/** Greek in capitals has no accents, so common words are listed without them too. */
export const durationWords: DurationWords = {
  days: ['ημέρες', 'ημέρα', 'μέρες', 'μέρα'],
  hours: ['ώρες', 'ώρα', 'ωρες', 'ωρα'],
  minutes: ['λεπτά', 'λεπτό', 'λεπτα', 'λεπ', 'λ'],
  seconds: ['δευτερόλεπτα', 'δευτερόλεπτο'],
  quarters: ['τέταρτα', 'τέταρτο'],
  joiners: ['και'],
  halves: ['μισή'],
  halvesBefore: ['και μισή'],
  // Half an hour.
  spans: ['μισάωρο'],
}

/** "Με" is also "with", but between two numbers it is "to": "2 με 3". */
export const rangeWords: RangeWords = ['έως', 'ως', 'με', 'ή']

export const yieldWords: YieldWords = {
  servings: ['μερίδες', 'μεριδες', 'μερίδων', 'άτομα', 'ατομα', 'ατόμων'],
  serving: ['μερίδα', 'άτομο'],
  connectors: ['για', 'ανά', 'και'],
  leadIns: ['περίπου'],
  items: ['τεμάχια', 'τεμάχιο', 'τεμ', 'κομμάτια', 'κομμάτι'],
  children: ['παιδιά', 'παιδί'],
  oneChild: ['ένα παιδί'],
  lengths: ['εκ', 'εκατοστά'],
}

export const stepLabelWords: StepLabelWords = ['βήμα', 'βημα']

export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['γραμμάρια', 'γραμμάριο', 'γραμ', 'γρ'],
  kilogram: ['κιλό', 'κιλά', 'κιλού'],
  liter: ['λίτρο', 'λίτρα', 'λίτρου'],
  milliliter: ['μλ'],
  cup: ['φλιτζάνι', 'φλιτζάνια', 'φλιτζ', 'φλ'],
  tablespoon: [
    'κουταλιά της σούπας',
    'κουταλιές της σούπας',
    'κουταλιά σούπας',
    'κουταλιές σούπας',
    'κουτ σούπας',
    'κ σούπας',
    'κ σ',
  ],
  teaspoon: [
    'κουταλάκι του γλυκού',
    'κουταλάκια του γλυκού',
    'κουταλάκι γλυκού',
    'κουταλάκια γλυκού',
    'κουτ γλυκού',
    'κ γλυκού',
    'κ γ',
  ],
  pinch: ['πρέζα', 'πρέζες'],
  clove: ['σκελίδα', 'σκελίδες', 'σκ'],
  can: ['κονσέρβα', 'κονσέρβες'],
  bunch: ['ματσάκι', 'ματσάκια', 'μάτσο', 'μάτσα', 'ματσ'],
  package: ['πακέτο', 'πακέτα'],
  piece: ['τεμάχιο', 'τεμάχια', 'τεμ', 'κομμάτι', 'κομμάτια'],
  sprig: ['κλωναράκι', 'κλωναράκια', 'κλωνάρι', 'κλωνάρια'],
  drop: ['σταγόνα', 'σταγόνες'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],
}

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['και'],
  halves: ['μισό', 'μισή', 'μισός'],
}
