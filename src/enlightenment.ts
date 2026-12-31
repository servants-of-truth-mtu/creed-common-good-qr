import { NICENE_CREED_FOUNDATION } from './creedFoundation';
import { DobroEconomyEngine, EQUAL_DOBRO_MEASURE } from './nonProfitCovenant';

export type SpiritualBondage =
  | 'DESPONDENCY'
  | 'ADDICTION'
  | 'ANGER'
  | 'PRIDE'
  | 'FEAR';

export interface PatristicTeaching {
  readonly id: string;
  readonly bondage: SpiritualBondage;
  readonly creedArticleIndex: number;
  readonly title: string;
  readonly gospelVerse: string;
  readonly gospelReference: string;
  readonly churchFatherName: string;
  readonly patristicCounsel: string;
  readonly practicalStep: string;
}

export const CORE_TEACHINGS: readonly PatristicTeaching[] = Object.freeze([
  {
    id: 'TEACH-001',
    bondage: 'DESPONDENCY',
    creedArticleIndex: 5,
    title: 'Исцеление от уныния и тяжести на душе',
    gospelVerse:
      'Приидите ко Мне все труждающиеся и обремененные, и Я успокою вас; возьмите иго Мое на себя и научитесь от Меня, ибо Я кроток и смирен сердцем, и найдете покой душам вашим.',
    gospelReference: 'Мф. 11:28–29',
    churchFatherName: 'Прп. Иоанн Лествичник',
    patristicCounsel:
      'Уныние есть расслабление души и изнеможение ума. Оно побеждается не спорами с помыслами, а памятью о Боге, молитвой за ближнего и малым трудом любви.',
    practicalStep:
      'Открой раздел «Взаимовыручка» и возьми на себя одну молитвенную просьбу за человека, которому сейчас тяжелее, чем тебе.',
  },
  {
    id: 'TEACH-002',
    bondage: 'ADDICTION',
    creedArticleIndex: 10,
    title: 'Освобождение от уз зависимости и навязчивой страсти',
    gospelVerse:
      'И познаете истину, и истина сделает вас свободными... Итак, если Сын освободит вас, то истинно свободны будете.',
    gospelReference: 'Ин. 8:32, 36',
    churchFatherName: 'Свт. Иоанн Златоуст',
    patristicCounsel:
      'Не говори: «Я не могу победить привычку». Привычка сильна, пока ты борешься с ней один; но когда ты призываешь имя Христово и отсекаешь повод ко греху в самом начале, благодать разрушает железные узы.',
    practicalStep:
      'Произнеси сердечно ключ-молитву, удали ближайший повод к искушению и соверши тихое доброе дело без свидетелей.',
  },
  {
    id: 'TEACH-003',
    bondage: 'ANGER',
    creedArticleIndex: 4,
    title: 'Победа над гневом и горечью обиды',
    gospelVerse:
      'Ибо если вы будете прощать людям согрешения их, то простит и вам Отец ваш Небесный.',
    gospelReference: 'Мф. 6:14',
    churchFatherName: 'Прп. Авва Дорофей',
    patristicCounsel:
      'Никто не может повредить нам, если мы сами не повредим себе гневом. Когда закипает обида, скажи: «Господи, помилуй брата моего и меня грешного» — и огонь погаснет.',
    practicalStep:
      'Помолись своими словами о здоровье и спасении того человека, на которого держишь обиду.',
  },
  {
    id: 'TEACH-004',
    bondage: 'PRIDE',
    creedArticleIndex: 3,
    title: 'Лекарство от гордыни и желания похвалы',
    gospelVerse:
      'Так и вы, когда исполните всё повеленное вам, говорите: мы рабы ничего не стоящие, потому что сделали, что должны были сделать.',
    gospelReference: 'Лк. 17:10',
    churchFatherName: 'Прп. Макарий Великий',
    patristicCounsel:
      'Всё доброе, что мы делаем, совершается силой Божией, а не нашей собственной. Кто присваивает себе славу за доброе дело, тот обкрадывает сам себя.',
    practicalStep:
      'Сделай сегодня доброе дело так, чтобы никто не узнал, кто именно помог.',
  },
  {
    id: 'TEACH-005',
    bondage: 'FEAR',
    creedArticleIndex: 1,
    title: 'Избавление от страха перед будущим и людьми',
    gospelVerse:
      'В любви нет страха, но совершенная любовь изгоняет страх, потому что в страхе есть мучение.',
    gospelReference: '1 Ин. 4:18',
    churchFatherName: 'Свт. Василий Великий',
    patristicCounsel:
      'Без воли Отца Небесного ни один волос не упадёт с головы человека. Кто боится Бога и доверяет Ему, тот перестаёт бояться всего остального в мире.',
    practicalStep:
      'Прочитай Символ веры не спеша, вдумываясь в каждый из 12 членов, и утешь словом того, кто сейчас в тревоге.',
  },
]);

export class EnlightenmentService {
  private dobroEngine: DobroEconomyEngine;
  private completedReadings: Map<string, Set<string>> = new Map();

  constructor(accessKey: string) {
    this.dobroEngine = new DobroEconomyEngine(accessKey);
  }

  public findCounselByBondage(bondage: SpiritualBondage): readonly PatristicTeaching[] {
    return CORE_TEACHINGS.filter((item) => item.bondage === bondage);
  }

  public getTeachingWithCreedAnchor(teachingId: string): {
    teaching: PatristicTeaching;
    creedPillarText: string;
  } {
    const teaching = CORE_TEACHINGS.find((t) => t.id === teachingId);

    if (!teaching) {
      throw new Error('Наставление не найдено в проверенном своде.');
    }

    const creedArticle = NICENE_CREED_FOUNDATION.find(
      (a) => a.index === teaching.creedArticleIndex
    );

    if (!creedArticle) {
      throw new Error('Нарушена привязка к Символу веры.');
    }

    return {
      teaching,
      creedPillarText: creedArticle.text,
    };
  }

  public completeReadingStep(
    participantId: string,
    teachingId: string
  ): {
    message: string;
    practicalStep: string;
    equalShare: number;
  } {
    const { teaching } = this.getTeachingWithCreedAnchor(teachingId);
    this.dobroEngine.registerParticipant(participantId);

    if (!this.completedReadings.has(participantId)) {
      this.completedReadings.set(participantId, new Set());
    }

    this.completedReadings.get(participantId)!.add(teachingId);

    return {
      message: `Слово Истины принято (${teaching.gospelReference}).`,
      practicalStep: teaching.practicalStep,
      equalShare: EQUAL_DOBRO_MEASURE,
    };
  }
}