/**
 * ФУНДАМЕНТ ПРИЛОЖЕНИЯ (CORE FOUNDATION)
 * Основание: 12 членов Никео-Цареградского Символа веры (325 / 381 гг.).
 * Ключ инициализации: Молитва святых отец.
 */

 export interface CreedArticle {
  readonly index: number;
  readonly key: string;
  readonly text: string;
  readonly architecturalPrinciple: string;
}

/**
 * Главный ключ запуска и проверки подлинности ядра системы
 */
export const MASTER_ACCESS_KEY =
  'Молитвами святых отец наших, Господи Иисусе Христе, Боже наш, помилуй нас. Аминь.;'

export const NICENE_CREED_FOUNDATION: readonly CreedArticle[] = Object.freeze([
  {
    index: 1,
    key: 'FATHER_CREATOR',
    text: 'Верую во Единаго Бога Отца, Вседержителя, Творца небу и земли, видимым же всем и невидимым.',
    architecturalPrinciple: 'Единый Источник Истины и порядок во всём устройстве системы.',
  },
  {
    index: 2,
    key: 'SON_LOGOS',
    text: 'И во Единаго Господа Иисуса Христа, Сына Божия, Единороднаго, Иже от Отца рожденнаго прежде всех век; Света от Света, Бога истинна от Бога истинна, рожденна, несотворенна, единосущна Отцу, Имже вся быша.',
    architecturalPrinciple: 'Слово (Логос) как основа любого диалога, просвещения и смысла.',
  },
  {
    index: 3,
    key: 'INCARNATION',
    text: 'Нас ради человек и нашего ради спасения сшедшаго с небес и воплотившагося от Духа Свята и Марии Девы, и вочеловечшася.',
    architecturalPrinciple: 'Служение живому человеку, доступность и понятность помощи каждому.',
  },
  {
    index: 4,
    key: 'SACRIFICE_AND_CROSS',
    text: 'Распятаго же за ны при Понтийстем Пилате, и страдавша, и погребенна.',
    architecturalPrinciple: 'Жертвенная взаимовыручка: готовность понести тяготы ближнего.',
  },
  {
    index: 5,
    key: 'RESURRECTION',
    text: 'И воскресшаго в третий день по Писанием.',
    architecturalPrinciple: 'Надежда и восстановление: выход из любого падения, зависимости и отчаяния.',
  },
  {
    index: 6,
    key: 'ASCENSION',
    text: 'И возшедшаго на небеса, и седяща одесную Отца.',
    architecturalPrinciple: 'Устремлённость к высшему смыслу, а не к мирской суете.',
  },
  {
    index: 7,
    key: 'SECOND_COMING_AND_TRUTH',
    text: 'И паки грядущаго со славою судити живым и мертвым, Егоже Царствию не будет конца.',
    architecturalPrinciple: 'Ответственность за каждое слово и поступок перед Истиной.',
  },
  {
    index: 8,
    key: 'HOLY_SPIRIT',
    text: 'И в Духа Святаго, Господа, Животворящаго, Иже от Отца исходящаго, Иже со Отцем и Сыном спокланяема и сславима, глаголавшаго пророки.',
    architecturalPrinciple: 'Живое действие любви и мира, без которого любая форма мертва.',
  },
  {
    index: 9,
    key: 'CHURCH_PROPERTIES',
    text: 'Во Едину Святую, Соборную и Апостольскую Церковь.',
    architecturalPrinciple: 'Четыре столпа сообщества: Единство, Чистота, Соборность и Преемственность.',
  },
  {
    index: 10,
    key: 'BAPTISM_AND_REPENTANCE',
    text: 'Исповедую едино крещение во оставление грехов.',
    architecturalPrinciple: 'Очищение от уз греха и возможность начать новую жизнь с чистого листа.',
  },
  {
    index: 11,
    key: 'RESURRECTION_OF_DEAD',
    text: 'Чаю воскресения мертвых,',
    architecturalPrinciple: 'Вечная ценность каждой человеческой личности и память о ближних.',
  },
  {
    index: 12,
    key: 'LIFE_OF_WORLD_TO_COME',
    text: 'И жизни будущаго века. Аминь.',
    architecturalPrinciple: 'Конечная цель всех трудов — жизнь вечная и соединение с Богом.',
  },
]);

export function computeFoundationSeal(keyPhrase: string): string {
  const combinedSource = `${keyPhrase}|${NICENE_CREED_FOUNDATION.map((a) => a.text).join('|')}`;
  let hash = 2166136261;

  for (let i = 0; i < combinedSource.length; i++) {
    hash ^= combinedSource.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

const EXPECTED_SEAL = computeFoundationSeal(MASTER_ACCESS_KEY);

export function unlockFoundationWithKey(providedKey: string): {
  unlocked: boolean;
  pillarsCount: number;
  seal: string;
  message: string;
} {
  const normalizedInput = providedKey.trim();
  const currentSeal = computeFoundationSeal(normalizedInput);

  const isKeyValid = normalizedInput === MASTER_ACCESS_KEY;
  const isStructureIntact =
    NICENE_CREED_FOUNDATION.length === 12 && currentSeal === EXPECTED_SEAL;

  if (!isKeyValid || !isStructureIntact) {
    return {
      unlocked: false,
      pillarsCount: 0,
      seal: 'INVALID',
      message: 'Доступ закрыт: неверный ключ или нарушена целостность основания.',
    };
  }

  return {
    unlocked: true,
    pillarsCount: NICENE_CREED_FOUNDATION.length,
    seal: currentSeal,
    message: 'Аминь. Основание подтверждено, система открыта для служения.',
  };
}

export function bootApplication(accessKey: string): readonly CreedArticle[] {
  const result = unlockFoundationWithKey(accessKey);

  if (!result.unlocked) {
    throw new Error(result.message);
  }

  console.log(`[FOUNDATION SEAL: ${result.seal}] ${result.message}`);
  return NICENE_CREED_FOUNDATION;
}
