// data/shops.js — ЧАСТЬ 1 из 2
const DEFAULT_SHOPS = [
  // --- СУПЕРМАРКЕТЫ И ПРОДУКТЫ (Москва, Ярославль, РФ) ---
  { id: 'pyaterochka', name: 'Пятёрочка', mcc: '5411', category: 'Супермаркеты', aliases: ['пятерочка', 'пятёрочка', '5ка'], favorite: true },
  { id: 'magnit', name: 'Магнит', mcc: '5411', category: 'Супермаркеты', aliases: ['магнит', 'магнит у дома', 'магнит семейный', 'магнит экстра'], favorite: true },
  { id: 'vkusvill', name: 'ВкусВилл', mcc: '5411', category: 'Супермаркеты', aliases: ['вкусвилл', 'вкус вилл'], favorite: true },
  { id: 'perekrestok', name: 'Перекрёсток', mcc: '5411', category: 'Супермаркеты', aliases: ['перекресток', 'перекрёсток'], favorite: true },
  { id: 'lenta', name: 'Лента', mcc: '5411', category: 'Супермаркеты', aliases: ['лента', 'гипер лента', 'супер лента'], favorite: false },
  { id: 'globus', name: 'Глобус', mcc: '5411', category: 'Супермаркеты', aliases: ['глобус', 'гипермаркет глобус', 'globus'], favorite: true },
  { id: 'chizhik', name: 'Чижик', mcc: '5411', category: 'Супермаркеты', aliases: ['чижик'], favorite: false },
  { id: 'dixy', name: 'Дикси', mcc: '5411', category: 'Супермаркеты', aliases: ['дикси'], favorite: false },
  { id: 'auchan', name: 'Ашан', mcc: '5411', category: 'Супермаркеты', aliases: ['ашан', 'auchan', 'атак'], favorite: false },
  { id: 'okey', name: 'О’КЕЙ', mcc: '5411', category: 'Супермаркеты', aliases: ['окей', 'о кей', 'о’кей'], favorite: false },
  { id: 'metro', name: 'METRO Cash & Carry', mcc: '5411', category: 'Супермаркеты', aliases: ['метро', 'metro'], favorite: false },
  { id: 'spar', name: 'SPAR / Eurospar', mcc: '5411', category: 'Супермаркеты', aliases: ['спар', 'евроспар', 'spar', 'eurospar'], favorite: false },
  { id: 'azbuka', name: 'Азбука Вкуса', mcc: '5411', category: 'Супермаркеты', aliases: ['азбука вкуса', 'ав маркет'], favorite: false },
  { id: 'yarche', name: 'Ярче!', mcc: '5411', category: 'Супермаркеты', aliases: ['ярче'], favorite: false },
  { id: 'verny', name: 'Верный', mcc: '5411', category: 'Супермаркеты', aliases: ['верный'], favorite: false },
  { id: 'svetofor', name: 'Светофор / Маяк', mcc: '5411', category: 'Супермаркеты', aliases: ['светофор', 'маяк'], favorite: false },
  { id: 'da_market', name: 'ДА! (Дискаунтер)', mcc: '5411', category: 'Супермаркеты', aliases: ['да', 'супермаркет да'], favorite: false },
  { id: 'samokat', name: 'Самокат (Доставка)', mcc: '5411', category: 'Супермаркеты', aliases: ['самокат'], favorite: false },
  { id: 'yandex_lavka', name: 'Яндекс Лавка', mcc: '5411', category: 'Супермаркеты', aliases: ['яндекс лавка', 'лавка'], favorite: false },
  { id: 'krasnoe_beloe', name: 'Красное & Белое', mcc: '5499', category: 'Супермаркеты', aliases: ['красное и белое', 'кб', 'красное белое'], favorite: false },
  { id: 'bristol', name: 'Бристоль', mcc: '5499', category: 'Супермаркеты', aliases: ['бристоль'], favorite: false },
  { id: 'kuulklever', name: 'КуулКлевер (Мясновъ)', mcc: '5499', category: 'Супермаркеты', aliases: ['куулклевер', 'мяснов', 'мясновъ', 'отдохни'], favorite: false },

  // --- ФАСТФУД, КАФЕ И РЕСТОРАНЫ ---
  { id: 'vkusno_tochka', name: 'Вкусно — и точка', mcc: '5814', category: 'Фастфуд', aliases: ['вкусно и точка', 'макдональдс', 'мак'], favorite: true },
  { id: 'rostics', name: 'Rostic’s / KFC', mcc: '5814', category: 'Фастфуд', aliases: ['ростикс', 'кфс', 'kfc', 'rostics'], favorite: false },
  { id: 'burger_king', name: 'Бургер Кинг', mcc: '5814', category: 'Фастфуд', aliases: ['бургер кинг', 'бк', 'burger king'], favorite: false },
  { id: 'dodo', name: 'Додо Пицца', mcc: '5814', category: 'Фастфуд', aliases: ['додо', 'додо пицца'], favorite: false },
  { id: 'teremok', name: 'Теремок', mcc: '5814', category: 'Фастфуд', aliases: ['теремок'], favorite: false },
  { id: 'kroshka_kartoshka', name: 'Крошка Картошка', mcc: '5814', category: 'Фастфуд', aliases: ['крошка картошка'], favorite: false },
  { id: 'shokoladnitsa', name: 'Шоколадница', mcc: '5812', category: 'Кафе и рестораны', aliases: ['шоколадница'], favorite: false },
  { id: 'cofix', name: 'Cofix', mcc: '5814', category: 'Фастфуд', aliases: ['кофикс', 'cofix'], favorite: false },
  { id: 'one_price_coffee', name: 'One Price Coffee', mcc: '5814', category: 'Фастфуд', aliases: ['ван прайс кофе', 'one price coffee'], favorite: false },
  { id: 'tanuki', name: 'Тануки', mcc: '5812', category: 'Кафе и рестораны', aliases: ['тануки'], favorite: false },
  { id: 'yakitoriya', name: 'Якитория', mcc: '5812', category: 'Кафе и рестораны', aliases: ['якитория'], favorite: false },
  { id: 'ander_son', name: 'АндерСон', mcc: '5812', category: 'Кафе и рестораны', aliases: ['андерсон'], favorite: false },
  { id: 'yandex_eda', name: 'Яндекс Еда', mcc: '5812', category: 'Кафе и рестораны', aliases: ['яндекс еда'], favorite: false },
  { id: 'market_delivery', name: 'Маркет Деливери (Delivery Club)', mcc: '5812', category: 'Кафе и рестораны', aliases: ['деливери', 'деливери клаб', 'маркет деливери'], favorite: false },

  // --- АЗС, ТОПЛИВО И АВТО ---
  { id: 'lukoil', name: 'Лукойл', mcc: '5541', category: 'Топливо и АЗС', aliases: ['лукойл', 'азс лукойл'], favorite: true },
  { id: 'gazpromneft', name: 'Газпромнефть', mcc: '5541', category: 'Топливо и АЗС', aliases: ['газпромнефть', 'газпром нефть', 'гпн'], favorite: false },
  { id: 'rosneft', name: 'Роснефть', mcc: '5541', category: 'Топливо и АЗС', aliases: ['роснефть'], favorite: false },
  { id: 'tatneft', name: 'Татнефть', mcc: '5541', category: 'Топливо и АЗС', aliases: ['татнефть'], favorite: false },
  { id: 'teboil', name: 'Teboil (Шелл)', mcc: '5541', category: 'Топливо и АЗС', aliases: ['тебойл', 'teboil', 'шелл'], favorite: false },
  { id: 'yandex_zapravki', name: 'Яндекс Заправки', mcc: '5542', category: 'Топливо и АЗС', aliases: ['яндекс заправки', 'заправки'], favorite: false },
  { id: 'exist_emex', name: 'Exist / Автодок / Emex', mcc: '5533', category: 'Автотовары', aliases: ['экзист', 'автодок', 'емекс', 'exist', 'autodoc'], favorite: false },
  { id: 'koleso_ru', name: 'Колесо.ру / Вианор', mcc: '5532', category: 'Автотовары', aliases: ['колесо', 'вианор', 'шиномонтаж'], favorite: false },
  // === СТЫК: СРАЗУ НИЖЕ ВСТАВИТЬ ЧАСТЬ 2 ===
  // data/shops.js — ЧАСТЬ 2 из 2
  // --- ТАКСИ И ТРАНСПОРТ ---
  { id: 'yandex_go', name: 'Яндекс Go (Такси)', mcc: '4121', category: 'Такси', aliases: ['яндекс такси', 'яндекс го', 'такси'], favorite: true },
  { id: 'uber_ru', name: 'Uber Russia', mcc: '4121', category: 'Такси', aliases: ['убер', 'uber'], favorite: false },
  { id: 'maxim_taxi', name: 'Такси Максим', mcc: '4121', category: 'Такси', aliases: ['такси максим', 'максим'], favorite: false },
  { id: 'mos_transport', name: 'Московский транспорт / Тройка', mcc: '4111', category: 'Транспорт', aliases: ['тройка', 'метро москвы', 'мосгортранс', 'цппк'], favorite: false },
  { id: 'rzd', name: 'РЖД (Билеты)', mcc: '4112', category: 'Транспорт', aliases: ['ржд', 'поезд', 'электричка'], favorite: false },
  { id: 'delimobil', name: 'Делимобиль / Ситидрайв', mcc: '7512', category: 'Каршеринг', aliases: ['делимобиль', 'ситидрайв', 'яндекс драйв', 'каршеринг'], favorite: false },

  // --- АПТЕКИ И МЕДИЦИНА ---
  { id: 'rigla', name: 'Аптека Ригла', mcc: '5912', category: 'Аптеки', aliases: ['ригла'], favorite: false },
  { id: 'gorzdrav', name: 'Горздрав', mcc: '5912', category: 'Аптеки', aliases: ['горздрав'], favorite: false },
  { id: 'apteka_ru', name: 'Аптека.ру / Планета Здоровья', mcc: '5912', category: 'Аптеки', aliases: ['аптека ру', 'планета здоровья'], favorite: false },
  { id: 'stolichki', name: 'Аптеки Столички', mcc: '5912', category: 'Аптеки', aliases: ['столички'], favorite: false },
  { id: 'eapteka', name: 'СБЕР ЕАПТЕКА', mcc: '5912', category: 'Аптеки', aliases: ['еаптека', 'сбер еаптека'], favorite: false },
  { id: 'zdravcity', name: 'Здравсити', mcc: '5912', category: 'Аптеки', aliases: ['здравсити'], favorite: false },
  { id: 'vita_apteka', name: 'Аптека Вита', mcc: '5912', category: 'Аптеки', aliases: ['вита', 'аптека вита'], favorite: false },
  { id: 'invitro', name: 'Инвитро / Гемотест', mcc: '8071', category: 'Медицина', aliases: ['инвитро', 'гемотест', 'анализы'], favorite: false },

  // --- ОДЕЖДА, ОБУВЬ И СПОРТ ---
  { id: 'sportmaster', name: 'Спортмастер', mcc: '5941', category: 'Спорттовары', aliases: ['спортмастер', 'спорт мастер'], favorite: true },
  { id: 'ostin', name: 'O’STIN (Остин)', mcc: '5651', category: 'Одежда и обувь', aliases: ['остин', 'ostin', 'о’стин'], favorite: true },
  { id: 'gloria_jeans', name: 'Gloria Jeans', mcc: '5651', category: 'Одежда и обувь', aliases: ['глория джинс', 'gloria jeans'], favorite: false },
  { id: 'befree_zarina', name: 'Befree / Zarina / Love Republic', mcc: '5651', category: 'Одежда и обувь', aliases: ['бифри', 'зарина', 'лав репаблик', 'села', 'sela', 'befree'], favorite: false },
  { id: 'lime', name: 'LIMÉ', mcc: '5621', category: 'Одежда и обувь', aliases: ['лайм', 'lime'], favorite: false },
  { id: 'zolla', name: 'Zolla', mcc: '5651', category: 'Одежда и обувь', aliases: ['золла', 'zolla'], favorite: false },
  { id: 'tvoe', name: 'ТВОЕ', mcc: '5651', category: 'Одежда и обувь', aliases: ['твое', 'твоё'], favorite: false },
  { id: 'kari', name: 'Kari', mcc: '5661', category: 'Одежда и обувь', aliases: ['кари', 'kari'], favorite: false },
  { id: 'rendez_vous', name: 'Rendez-Vous', mcc: '5661', category: 'Одежда и обувь', aliases: ['рандеву', 'rendez vous'], favorite: false },
  { id: 'ekonika', name: 'Эконика', mcc: '5661', category: 'Одежда и обувь', aliases: ['эконика'], favorite: false },
  { id: 'detmir', name: 'Детский мир', mcc: '5641', category: 'Детские товары', aliases: ['детский мир', 'дм'], favorite: false },
  { id: 'familia', name: 'Familia (Фамилия)', mcc: '5651', category: 'Одежда и обувь', aliases: ['фамилия', 'familia'], favorite: false },

  // --- ДОМ, РЕМОНТ И МЕБЕЛЬ ---
  { id: 'lemana_pro', name: 'Лемана ПРО (Леруа Мерлен)', mcc: '5200', category: 'Дом и ремонт', aliases: ['лемана про', 'леруа мерлен', 'леруа'], favorite: false },
  { id: 'petrovich', name: 'Петрович', mcc: '5211', category: 'Дом и ремонт', aliases: ['петрович'], favorite: false },
  { id: 'obi', name: 'OBI (ОБИ)', mcc: '5200', category: 'Дом и ремонт', aliases: ['оби', 'obi'], favorite: false },
  { id: 'vseinstrumenti', name: 'ВсеИнструменты.ру', mcc: '5251', category: 'Дом и ремонт', aliases: ['все инструменты', 'всеинструменты'], favorite: false },
  { id: 'hoff', name: 'Hoff', mcc: '5712', category: 'Дом и ремонт', aliases: ['хофф', 'hoff'], favorite: false },
  { id: 'askona', name: 'Аскона', mcc: '5712', category: 'Дом и ремонт', aliases: ['аскона'], favorite: false },
  { id: 'fix_price', name: 'Fix Price', mcc: '5331', category: 'Дом и ремонт', aliases: ['фикс прайс', 'fix price'], favorite: false },
  { id: 'galmart', name: 'Галамарт', mcc: '5331', category: 'Дом и ремонт', aliases: ['галамарт'], favorite: false },

  // --- ЭЛЕКТРОНИКА И ТЕХНИКА ---
  { id: 'mvideo', name: 'М.Видео', mcc: '5722', category: 'Техника', aliases: ['мвидео', 'м видео'], favorite: false },
  { id: 'eldorado', name: 'Эльдорадо', mcc: '5722', category: 'Техника', aliases: ['эльдорадо'], favorite: false },
  { id: 'dns', name: 'DNS', mcc: '5732', category: 'Техника', aliases: ['днс', 'dns'], favorite: false },
  { id: 'citilink', name: 'Ситилинк', mcc: '5732', category: 'Техника', aliases: ['ситилинк', 'citilink'], favorite: false },
  { id: 'restore', name: 'restore: / Технопарк', mcc: '5732', category: 'Техника', aliases: ['рестор', 'технопарк', 'restore'], favorite: false },

  // --- КОСМЕТИКА, КРАСОТА И ЗООТОВАРЫ ---
  { id: 'gold_apple', name: 'Золотое Яблоко', mcc: '5977', category: 'Красота', aliases: ['золотое яблоко', 'зя'], favorite: false },
  { id: 'letual', name: 'Лэтуаль', mcc: '5977', category: 'Красота', aliases: ['лэтуаль', 'летуаль'], favorite: false },
  { id: 'rive_gauche', name: 'РИВ ГОШ', mcc: '5977', category: 'Красота', aliases: ['рив гош'], favorite: false },
  { id: 'magnit_kosmetik', name: 'Магнит Косметик', mcc: '5977', category: 'Красота', aliases: ['магнит косметик'], favorite: false },
  { id: 'podruzhka', name: 'Подружка', mcc: '5977', category: 'Красота', aliases: ['подружка'], favorite: false },
  { id: 'ulybka_radugi', name: 'Улыбка радуги', mcc: '5977', category: 'Красота', aliases: ['улыбка радуги'], favorite: false },
  { id: 'chetyre_lapy', name: 'Четыре Лапы', mcc: '5995', category: 'Животные', aliases: ['четыре лапы', '4 лапы'], favorite: false },
  { id: 'betkhoven', name: 'Бетховен / Зоозавр', mcc: '5995', category: 'Животные', aliases: ['бетховен', 'зоозавр'], favorite: false },

  // --- МАРКЕТПЛЕЙСЫ, КНИГИ И РАЗВЛЕЧЕНИЯ ---
  { id: 'ozon', name: 'Ozon (Маркетплейс)', mcc: '5262', category: 'Маркетплейсы', aliases: ['озон', 'ozon'], favorite: false },
  { id: 'wildberries', name: 'Wildberries', mcc: '5262', category: 'Маркетплейсы', aliases: ['вайлдберриз', 'вб', 'wildberries'], favorite: false },
  { id: 'yandex_market', name: 'Яндекс Маркет', mcc: '5262', category: 'Маркетплейсы', aliases: ['яндекс маркет', 'маркет'], favorite: false },
  { id: 'megamarket', name: 'Мегамаркет', mcc: '5262', category: 'Маркетплейсы', aliases: ['мегамаркет', 'сбермегамаркет'], favorite: false },
  { id: 'chitai_gorod', name: 'Читай-город / Буквоед', mcc: '5942', category: 'Книги', aliases: ['читай город', 'буквоед'], favorite: false },
  { id: 'cinema_park', name: 'Кинотеатр (Синема Парк / Каро)', mcc: '7832', category: 'Развлечения', aliases: ['синема парк', 'каро', 'формула кино', 'кино'], favorite: false },
  { id: 'yandex_afisha', name: 'Яндекс Афиша / Kassir.ru', mcc: '7922', category: 'Развлечения', aliases: ['яндекс афиша', 'афиша', 'кассир'], favorite: false }
];
