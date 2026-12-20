import { getAdjective, isCyrillicName } from "@/utils/language-utils";
import type { STATE_FORMS, State } from "./states-generator";

type FormNames = (typeof STATE_FORMS)[keyof typeof STATE_FORMS][number];

const RUSSIAN_FORMS = {
  Beylik: "Бейлик",
  Chiefdom: "Вождество",
  Despotate: "Деспотат",
  Dominion: "Доминион",
  Duchy: "Герцогство",
  Emirate: "Эмират",
  Empire: "Империя",
  Horde: "Орда",
  "Grand Duchy": "Великое герцогство",
  Heptarchy: "Семицарствие",
  Khaganate: "Каганат",
  Khanate: "Ханство",
  Kingdom: "Королевство",
  Marches: "Марка",
  "Paramount Chiefdom": "Верховное вождество",
  Principality: "Княжество",
  Satrapy: "Сатрапия",
  Shogunate: "Сёгунат",
  Sultanate: "Султанат",
  Tsardom: "Царство",
  Tribe: "Племя",
  Ulus: "Улус",
  Viceroyalty: "Вице-королевство",
  Chancellery: "Канцелярия",
  "City-state": "Город-государство",
  Diarchy: "Диархия",
  Federation: "Федерация",
  "Free City": "Вольный город",
  Junta: "Хунта",
  "Most Serene Republic": "Светлейшая республика",
  Oligarchy: "Олигархия",
  Protectorate: "Протекторат",
  Republic: "Республика",
  Tetrarchy: "Тетрархия",
  "Trade Company": "Торговая компания",
  "Tribal Council": "Совет племени",
  Triumvirate: "Триумвират",
  "Clans Union": "Союз кланов",
  Confederacy: "Конфедерация",
  Confederation: "Конфедерация",
  Conglomerate: "Конгломерат",
  Commonwealth: "Содружество",
  League: "Лига",
  Union: "Союз",
  "United Hordes": "Объединённые орды",
  "United Kingdom": "Соединённое королевство",
  "United Provinces": "Соединённые провинции",
  "United Republic": "Объединённая республика",
  "United States": "Соединённые штаты",
  "United Tribes": "Объединённые племена",
  Bishopric: "Епископство",
  Brotherhood: "Братство",
  Caliphate: "Халифат",
  Diocese: "Диоцез",
  "Divine Duchy": "Священное герцогство",
  "Divine Grand Duchy": "Священное великое герцогство",
  "Divine Principality": "Священное княжество",
  "Divine Kingdom": "Священное королевство",
  "Divine Empire": "Священная империя",
  Eparchy: "Епархия",
  Exarchate: "Экзархат",
  "Holy State": "Священная держава",
  Imamah: "Имамат",
  Patriarchate: "Патриархат",
  See: "Престол",
  Shamanate: "Шаманат",
  Thearchy: "Теархия",
  Theocracy: "Теократия",
  Priesthood: "Жреческий союз",
  Commune: "Коммуна",
  Community: "Община",
  Council: "Совет",
  "Free Territory": "Вольная территория",
  Tribes: "Племена"
} satisfies Record<FormNames, string>;

const ADJECTIVE_FORMS = new Set([
  "Empire",
  "Sultanate",
  "Khaganate",
  "Shogunate",
  "Caliphate",
  "Despotate",
  "Theocracy",
  "Oligarchy",
  "Union",
  "Confederation",
  "Trade Company",
  "League",
  "Tetrarchy",
  "Triumvirate",
  "Diarchy",
  "Horde",
  "Marches"
]);

export function getStateFullName({ name, formName }: Pick<State, "name" | "formName">, cyrillic = true): string {
  if (!formName) return name;
  if (name?.split(" ").includes(formName)) return name; // a state already called Nugas Ulus

  if (cyrillic && isCyrillicName(name)) {
    const title = Object.hasOwn(RUSSIAN_FORMS, formName) ? RUSSIAN_FORMS[formName as FormNames] : formName;
    if (isCyrillicName(title)) return `${title} ${name}`;
  }

  if (!name) return `The ${formName}`;
  const adjective = ADJECTIVE_FORMS.has(formName) && !/-| /.test(name);
  return adjective ? `${getAdjective(name)} ${formName}` : `${formName} of ${name}`;
}
