export const places = [
  {
    id: 'temple', name: ['Храм слов', 'Word Temple'], hanzi: '词语殿', pinyin: 'Cíyǔ diàn',
    action: ['Начать урок', 'Start lesson'], short: ['Слова', 'Words'],
    text: ['Новые слова и повторение по карточкам', 'New words and flashcard reviews'],
    x: 0, y: 0, z: 0, yaw: .34, pitch: .28, distance: 24.5, aim: 1.45, tint: '#ff9d58', hue: 0,
  },
  {
    id: 'garden', name: ['Сад кисти', 'Brush Garden'], hanzi: '书法园', pinyin: 'Shūfǎ yuán',
    action: ['Открыть прописи', 'Start writing'], short: ['Письмо', 'Writing'],
    text: ['Пишите иероглифы в правильном порядке, штрих за штрихом.', 'Learn stroke order as you draw each character.'],
    x: 31, y: -2, z: -7, yaw: -.31, pitch: .34, distance: 22.6, aim: .98, tint: '#ff80ab', hue: 19,
  },
  {
    id: 'chimes', name: ['Пик тонов', 'Tone Peak'], hanzi: '声调峰', pinyin: 'Shēngdiào fēng',
    action: ['Тренировать слух', 'Train your ear'], short: ['Тоны', 'Tones'],
    text: ['Слушайте слоги и различайте четыре тона китайского языка.', 'Listen to syllables and recognise the four tones of Mandarin.'],
    x: 65, y: 4.2, z: -2, yaw: .28, pitch: .19, distance: 22.4, aim: 1.28, tint: '#67fffa', hue: -28,
  },
  {
    id: 'archive', name: ['Дом свитков', 'Scroll House'], hanzi: '藏书阁', pinyin: 'Cángshū gé',
    action: ['Выбрать тему', 'Choose a topic'], short: ['Темы', 'Topics'],
    text: ['Соберите свой урок из слов по теме или изучайте ключи иероглифов.', 'Build a lesson by topic or discover the radicals inside characters.'],
    x: 95, y: .5, z: -10, yaw: -.24, pitch: .29, distance: 22.8, aim: 1.1, tint: '#ffd281', hue: 9,
  },
  {
    id: 'festival', name: ['Ночной рынок', 'Night market'], hanzi: '夜市', pinyin: 'Yèshì',
    action: ['Выбрать игру', 'Choose a game'], short: ['Игры', 'Games'],
    text: ['Ловите фонари с иероглифами или выберите игру на память, слух и скорость.', 'Catch lanterns or play games for memory, listening and speed.'],
    x: 128, y: -1, z: 1.5, yaw: .23, pitch: .235, distance: 24, aim: 1.3, tint: '#ff6741', hue: 29,
  },
] as const;

export const lastPlace = places.length - 1;
export function placeAtHash() {
  return Math.max(0, places.findIndex(({id}) => location.hash === '#' + id));
}
export function illustration(index: number) {
  return { backgroundImage: 'url(/world/journey.webp)', backgroundSize: '300% 200%',
    backgroundPosition: (index % 3) * 50 + '% ' + Math.floor(index / 3) * 100 + '%' };
}

export const stalls=[[0,1],[2,4],[3,9],[6,7],[5,8]] as const;
