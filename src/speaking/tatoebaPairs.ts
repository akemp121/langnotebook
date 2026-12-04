/**
 * Hand-selected everyday prompts from Tatoeba English–Spanish and English–Italian exports.
 * Source IDs make each pair traceable; the full source exports remain in materials/ and are not shipped.
 * Text attribution: Tatoeba, CC BY 2.0 FR. See docs/verification/standalone-translation.md.
 */
export type SpeakingTargetLanguage = 'Spanish' | 'Italian';
export type TatoebaPrompt = { english: string; target: string; sourceId: number; targetId: number; sourceUrl: string; targetUrl: string; attribution: string };
type RawPair = Pick<TatoebaPrompt, 'english' | 'target' | 'sourceId' | 'targetId'>;
const RAW_PAIRS: Record<SpeakingTargetLanguage, readonly RawPair[]> = {
  Spanish: [
    {"english": "Hello!", "target": "Hola.", "sourceId": 373330, "targetId": 431975},
    {"english": "Good morning.", "target": "Buenos días.", "sourceId": 2258234, "targetId": 2258235},
    {"english": "Good night!", "target": "¡Buenas noches!", "sourceId": 426950, "targetId": 528431},
    {"english": "Goodbye!", "target": "Adiós.", "sourceId": 516745, "targetId": 850006},
    {"english": "See you soon.", "target": "Hasta pronto.", "sourceId": 456665, "targetId": 456666},
    {"english": "How are you?", "target": "¿Cómo estás?", "sourceId": 373320, "targetId": 397688},
    {"english": "I am well.", "target": "Estoy bien.", "sourceId": 574624, "targetId": 455952},
    {"english": "Thank you.", "target": "Gracias.", "sourceId": 1876041, "targetId": 3594305},
    {"english": "Thank you very much!", "target": "¡Muchas gracias!", "sourceId": 1564, "targetId": 2755},
    {"english": "Please.", "target": "¡Por favor!", "sourceId": 393357, "targetId": 684287},
    {"english": "You are welcome.", "target": "De nada.", "sourceId": 687904, "targetId": 332228},
    {"english": "I'm sorry.", "target": "Lo siento.", "sourceId": 38387, "targetId": 942156},
    {"english": "Excuse me.", "target": "Disculpe.", "sourceId": 433504, "targetId": 1214499},
    {"english": "What is your name?", "target": "¿Cómo te llamas?", "sourceId": 70623, "targetId": 449153},
    {"english": "Where are you from?", "target": "¿De dónde eres?", "sourceId": 370703, "targetId": 3071},
    {"english": "Where do you live?", "target": "¿Dónde vives?", "sourceId": 370708, "targetId": 6144},
    {"english": "How old are you?", "target": "¿Cuántos años tienes?", "sourceId": 436243, "targetId": 2851},
    {"english": "What time is it?", "target": "¿Qué hora es?", "sourceId": 428402, "targetId": 2830},
    {"english": "What day is it?", "target": "¿Qué día es hoy?", "sourceId": 2797570, "targetId": 937547},
    {"english": "Where is the bathroom?", "target": "¿Dónde está el baño?", "sourceId": 2136, "targetId": 338917},
    {"english": "Where is the station?", "target": "¿Dónde está la estación?", "sourceId": 544611, "targetId": 730471},
    {"english": "Where is the bus stop?", "target": "¿Dónde está la parada de autobús?", "sourceId": 620691, "targetId": 612534},
    {"english": "How much does it cost?", "target": "¿Cuánto cuesta?", "sourceId": 436193, "targetId": 436194},
    {"english": "Where can I buy coffee?", "target": "¿Dónde puedo comprar café?", "sourceId": 3256365, "targetId": 4769197},
    {"english": "Where do you want to go?", "target": "¿Adónde quieres ir?", "sourceId": 38104, "targetId": 639924},
    {"english": "I need water.", "target": "Necesito agua.", "sourceId": 2246022, "targetId": 3836223},
    {"english": "I want some water.", "target": "Quiero agua.", "sourceId": 270753, "targetId": 584596},
    {"english": "I want coffee.", "target": "Quiero café.", "sourceId": 854401, "targetId": 854409},
    {"english": "I like tea.", "target": "Me gusta el té.", "sourceId": 253293, "targetId": 613092},
    {"english": "I am hungry.", "target": "¡Tengo hambre!", "sourceId": 409602, "targetId": 436378},
    {"english": "I am thirsty.", "target": "Tengo sed.", "sourceId": 1545871, "targetId": 455958},
    {"english": "The bill, please.", "target": "La cuenta, por favor.", "sourceId": 462578, "targetId": 2876},
    {"english": "I need help.", "target": "Necesito ayuda.", "sourceId": 582309, "targetId": 582319},
    {"english": "Can you help me?", "target": "¿Puedes ayudarme?", "sourceId": 434410, "targetId": 346268},
    {"english": "I have a question.", "target": "Tengo una pregunta.", "sourceId": 378292, "targetId": 338693},
    {"english": "Can I ask you a question?", "target": "¿Puedo hacerte una pregunta?", "sourceId": 795220, "targetId": 1011420},
    {"english": "Could you repeat that?", "target": "¿Podrías repetir eso?", "sourceId": 327331, "targetId": 1252015},
    {"english": "I do not understand.", "target": "No entiendo.", "sourceId": 376610, "targetId": 2874},
    {"english": "I understand.", "target": "Entiendo.", "sourceId": 433468, "targetId": 3783031},
    {"english": "I don't know.", "target": "No sé.", "sourceId": 349064, "targetId": 376608},
    {"english": "I know.", "target": "Lo sé.", "sourceId": 319990, "targetId": 435153},
    {"english": "Do you speak English?", "target": "¿Hablas inglés?", "sourceId": 378270, "targetId": 1388480},
    {"english": "I speak English.", "target": "Hablo inglés.", "sourceId": 1655579, "targetId": 855938},
    {"english": "I am tired.", "target": "Estoy cansado.", "sourceId": 397714, "targetId": 436444},
    {"english": "I am happy.", "target": "¡Estoy feliz!", "sourceId": 436371, "targetId": 1707836},
    {"english": "I am cold.", "target": "Tengo frío.", "sourceId": 436325, "targetId": 436326},
    {"english": "It is raining.", "target": "Llueve.", "sourceId": 1862, "targetId": 337088},
    {"english": "I am at home.", "target": "Estoy en casa.", "sourceId": 29049, "targetId": 1013884},
    {"english": "What are you doing?", "target": "¿Qué estás haciendo?", "sourceId": 16492, "targetId": 2483},
    {"english": "I have to go.", "target": "Tengo que irme.", "sourceId": 1887384, "targetId": 2141973},
  ],
  Italian: [
    {"english": "Hello!", "target": "Ciao!", "sourceId": 373330, "targetId": 607364},
    {"english": "Good morning!", "target": "Buongiorno!", "sourceId": 329713, "targetId": 411945},
    {"english": "Good night!", "target": "Buona notte!", "sourceId": 426950, "targetId": 745295},
    {"english": "Goodbye!", "target": "Arrivederci.", "sourceId": 516745, "targetId": 390573},
    {"english": "See you soon!", "target": "A presto!", "sourceId": 32672, "targetId": 426860},
    {"english": "How are you?", "target": "Come stai?", "sourceId": 373320, "targetId": 921297},
    {"english": "I am well.", "target": "Sto bene.", "sourceId": 574624, "targetId": 653767},
    {"english": "Thank you!", "target": "Grazie!", "sourceId": 374827, "targetId": 382056},
    {"english": "Thank you very much!", "target": "Grazie mille!", "sourceId": 1564, "targetId": 382975},
    {"english": "Please.", "target": "Per favore.", "sourceId": 393357, "targetId": 2572793},
    {"english": "You are welcome.", "target": "Prego.", "sourceId": 687904, "targetId": 397487},
    {"english": "I'm sorry.", "target": "Mi dispiace.", "sourceId": 38387, "targetId": 1255144},
    {"english": "Excuse me.", "target": "Mi scusi.", "sourceId": 433504, "targetId": 2520166},
    {"english": "What is your name?", "target": "Come ti chiami?", "sourceId": 70623, "targetId": 4428},
    {"english": "Where are you from?", "target": "Da dove vieni?", "sourceId": 370703, "targetId": 4427},
    {"english": "Where do you live?", "target": "Dove vivi?", "sourceId": 370708, "targetId": 753285},
    {"english": "How old are you?", "target": "Quanti anni hai?", "sourceId": 436243, "targetId": 4444},
    {"english": "What time is it?", "target": "Che ora è?", "sourceId": 428402, "targetId": 1649934},
    {"english": "What day is it?", "target": "Che giorno è?", "sourceId": 2797570, "targetId": 2797571},
    {"english": "Where is the bathroom?", "target": "Dov'è il bagno?", "sourceId": 2136, "targetId": 394302},
    {"english": "Where is the station?", "target": "Dov'è la stazione?", "sourceId": 544611, "targetId": 638540},
    {"english": "Where is the bus stop?", "target": "Dov'è la fermata dell'autobus?", "sourceId": 620691, "targetId": 1549961},
    {"english": "How much does it cost?", "target": "Quanto costa?", "sourceId": 436193, "targetId": 439356},
    {"english": "Where can I buy coffee?", "target": "Dove posso comprare del caffè?", "sourceId": 3256365, "targetId": 3256390},
    {"english": "Where do you want to go?", "target": "Dove vuoi andare?", "sourceId": 38104, "targetId": 643086},
    {"english": "I need water.", "target": "Ho bisogno d'acqua.", "sourceId": 2246022, "targetId": 2437004},
    {"english": "I want some water.", "target": "Voglio dell'acqua.", "sourceId": 270753, "targetId": 379646},
    {"english": "I want coffee.", "target": "Voglio un caffè.", "sourceId": 854401, "targetId": 2302297},
    {"english": "I like tea.", "target": "Mi piace il tè.", "sourceId": 253293, "targetId": 1255411},
    {"english": "I am hungry.", "target": "Ho fame!", "sourceId": 409602, "targetId": 379689},
    {"english": "I am thirsty.", "target": "Ho sete.", "sourceId": 1545871, "targetId": 475694},
    {"english": "The bill, please.", "target": "Il conto, per favore.", "sourceId": 462578, "targetId": 4447},
    {"english": "I need help.", "target": "Ho bisogno di aiuto.", "sourceId": 582309, "targetId": 1060541},
    {"english": "Can you help me?", "target": "Puoi aiutarmi?", "sourceId": 434410, "targetId": 1389957},
    {"english": "I have a question.", "target": "Ho una domanda.", "sourceId": 378292, "targetId": 338694},
    {"english": "Can I ask you a question?", "target": "Posso farti una domanda?", "sourceId": 795220, "targetId": 911061},
    {"english": "Could you repeat that?", "target": "Potresti ripeterlo?", "sourceId": 327331, "targetId": 2607737},
    {"english": "I do not understand.", "target": "Non capisco.", "sourceId": 376610, "targetId": 373883},
    {"english": "I understand.", "target": "Capisco.", "sourceId": 433468, "targetId": 991856},
    {"english": "I don't know.", "target": "Non lo so.", "sourceId": 349064, "targetId": 843132},
    {"english": "I know.", "target": "Lo so.", "sourceId": 319990, "targetId": 401784},
    {"english": "Do you speak English?", "target": "Parli inglese?", "sourceId": 378270, "targetId": 379134},
    {"english": "I speak English.", "target": "Parlo inglese.", "sourceId": 1655579, "targetId": 375641},
    {"english": "I am tired.", "target": "Sono stanco!", "sourceId": 397714, "targetId": 397733},
    {"english": "I am happy.", "target": "Sono felice!", "sourceId": 436371, "targetId": 379526},
    {"english": "I am cold.", "target": "Ho freddo.", "sourceId": 436325, "targetId": 379779},
    {"english": "It is raining.", "target": "Piove.", "sourceId": 1862, "targetId": 382048},
    {"english": "I am at home.", "target": "Sono a casa.", "sourceId": 29049, "targetId": 378127},
    {"english": "What are you doing?", "target": "Che stai facendo?", "sourceId": 16492, "targetId": 350953},
    {"english": "I have to go.", "target": "Devo andare.", "sourceId": 1887384, "targetId": 1257128},
  ],
};

const sentenceUrl = (id: number) => `https://tatoeba.org/en/sentences/show/${id}`;
const attributionFor = (sourceId: number, targetId: number) => `Tatoeba sentence pair ${sourceId}/${targetId}; text licensed CC BY 2.0 FR.`;

export function getTatoebaPrompts(language: SpeakingTargetLanguage): readonly TatoebaPrompt[] {
  return RAW_PAIRS[language].map(pair => ({ ...pair, sourceUrl: sentenceUrl(pair.sourceId), targetUrl: sentenceUrl(pair.targetId), attribution: attributionFor(pair.sourceId, pair.targetId) }));
}

export function findTatoebaPrompt(language: SpeakingTargetLanguage, english: string, pair: Pick<TatoebaPrompt, 'target' | 'sourceUrl' | 'targetUrl'>): TatoebaPrompt | undefined {
  return getTatoebaPrompts(language).find(prompt => prompt.english === english && prompt.target === pair.target && prompt.sourceUrl === pair.sourceUrl && prompt.targetUrl === pair.targetUrl);
}

export function pickRandomTatoebaPrompt(language: SpeakingTargetLanguage, random: () => number = Math.random): TatoebaPrompt {
  const prompts = getTatoebaPrompts(language);
  const sample = random();
  if (!Number.isFinite(sample) || sample < 0 || sample >= 1) throw new RangeError('Random sample must be in [0, 1).');
  return prompts[Math.floor(sample * prompts.length)];
}
