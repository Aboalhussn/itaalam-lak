import type { Catalog, GrammarLesson, PlacementItem, Sentence, Story, Word } from '@itaalam/core';
import wordsA1 from './data/words.a1.json';
import wordsA2 from './data/words.a2.json';
import wordsB1 from './data/words.b1.json';
import sentences from './data/sentences.json';
import grammar from './data/grammar.json';
import stories from './data/stories.json';
import placement from './data/placement.json';

export const catalog: Catalog = {
  words: [...wordsA1, ...wordsA2, ...wordsB1] as Word[],
  sentences: sentences as Sentence[],
  grammar: grammar as GrammarLesson[],
  stories: stories as Story[],
  placement: placement as PlacementItem[],
};

export const wordById = new Map(catalog.words.map((w) => [w.id, w]));
export const sentenceById = new Map(catalog.sentences.map((s) => [s.id, s]));
export const grammarById = new Map(catalog.grammar.map((g) => [g.id, g]));
export const storyById = new Map(catalog.stories.map((s) => [s.id, s]));

export default catalog;
