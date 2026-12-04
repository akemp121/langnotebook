// Synthetic, public-doc-shaped REST fixtures: no captured learner/provider payloads.
// https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-speech-to-text-short
// https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=pronunciation-assessment
const success = {
  RecognitionStatus: 'Success',
  DisplayText: 'synthetic-provider-text',
  NBest: [{
    PronScore: 81, AccuracyScore: 84, FluencyScore: 79, CompletenessScore: 90,
    Words: [
      { Word: 'hola', AccuracyScore: 84, ErrorType: 'None', Phonemes: [
        { Phoneme: 'o', AccuracyScore: 88 }, { Phoneme: '', AccuracyScore: 75 }, { AccuracyScore: 80 },
      ] },
      { Word: 'casa', ErrorType: 'Omission' },
    ],
  }],
};
const expected = {
  provider: 'azure-speech', locale: 'es-MX', referenceText: 'hola casa',
  scores: { pronunciation: 81, accuracy: 84, fluency: 79, completeness: 90 },
  words: [
    { word: 'hola', accuracyScore: 84, errorType: 'None', phonemes: [
      { phoneme: 'o', accuracyScore: 88 }, { accuracyScore: 75 }, { accuracyScore: 80 },
    ] },
    { word: 'casa', errorType: 'Omission' },
  ],
};
const detailed = best => ({ RecognitionStatus: 'Success', NBest: [best] });
const invalid = [
  ['null body', null], ['array body', []], ['unknown status', { RecognitionStatus: 'Unknown' }],
  ...[undefined, null, {}, [], [null], ['bad']].map(NBest => ['invalid NBest', { RecognitionStatus: 'Success', NBest }]),
  ...[null, {}, 'bad'].map(Words => ['invalid Words', detailed({ Words })]),
  ...[null, {}, { Word: '' }, { Word: 2 }, { Word: 'hola', ErrorType: 'UnexpectedValue' },
    { Word: 'hola', Phonemes: null }, { Word: 'hola', Phonemes: {} },
    { Word: 'hola', Phonemes: [null] }, { Word: 'hola', Phonemes: [{ Phoneme: 2 }] },
    { Word: 'hola', Phonemes: [{ ErrorType: 'UnexpectedValue' }] },
  ].map(word => ['invalid word/phoneme', detailed({ Words: [word] })]),
];
// Validate every score location; zero and 100 are tested separately as valid bounds.
for (const value of [-1, 101, null, '80', true]) {
  for (const field of ['PronScore', 'AccuracyScore', 'FluencyScore', 'CompletenessScore']) {
    invalid.push([`invalid overall ${field}`, detailed({ [field]: value })]);
  }
  invalid.push(['invalid word score', detailed({ Words: [{ Word: 'hola', AccuracyScore: value }] })]);
  invalid.push(['invalid phoneme score', detailed({ Words: [{ Word: 'hola', Phonemes: [{ AccuracyScore: value }] }] })]);
}
module.exports = { success, expected, detailed, invalid };
