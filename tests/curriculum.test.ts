import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import curriculum from '../src/data/curriculum.json' with { type: 'json' };
import { buildTopicSummaries } from '../src/utils/topics';
import type { VocabWord } from '../src/types/vocab';

const words = [1,2,3,4,5,6].flatMap(level =>
  JSON.parse(readFileSync('public/data/hsk-' + level + '.json', 'utf8'))
    .map(({s}: {s: string}) => ({ simplified: s, id: s, level } as VocabWord))
) as VocabWord[];

test('each HSK entry has one primary section and distinct valid cross-links', () => {
  const names = new Set(words.map(w => w.simplified));
  assert.equal(names.size, 5363);
  assert.equal(new Set(curriculum.map(t => t.id)).size, 32);
  const all: string[] = [];
  for (const topic of curriculum) {
    const main = topic.sections.flatMap(g => g.words.split(' '));
    all.push(...main);
    const combined = main.concat(topic.related.split(' '));
    assert.equal(new Set(combined).size, combined.length, topic.id);
    for (const name of combined) assert.ok(names.has(name), name);
  }
  assert.equal(all.length, words.length);
  assert.deepEqual(new Set(all), names);
});

test('starter sequence, thematic placement and shared card identity', () => {
  const topics = buildTopicSummaries(words, [], {}, 5);
  assert.deepEqual(topics.slice(0,3).map(t => t.words.slice(0,3).map(w => w.id).join('')), ['我你他','是有在','一二三']);
  for (const [name, expected] of Object.entries({苹果:'food',伤员:'health', 商城:'shopping',边境:'travel',闭幕:'culture'})) {
    assert.equal(topics.find(t => t.words.some(w => w.id === name))?.topic, expected, name);
  }
  const apple = words.find(w => w.id === '苹果')!;
  const guest = buildTopicSummaries([apple], [words[0]], {}, 3);
  assert.deepEqual(guest.flatMap(t => t.words), [apple, words[0]]);
  assert.equal(guest.find(t => t.topic === 'shopping')?.related[0], apple);
  assert.ok(guest.flatMap(t => t.related).every(w => w === apple));
});
