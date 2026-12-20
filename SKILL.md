---
name: motion-reel
description: "Create 60fps product launch reels, continuous one-take feature videos, and crisp app demos with AI agents using HTML + GSAP + Playwright + FFmpeg true motion blur. Use when asked to make a motion video, product promo, launch reel, showreel, feature animation, app demo MP4, or видеоролик / моушн / шоурил в стиле Dresser, Додо (Dodo), Showtime или Apple keynote."
---

# motion-reel

Собирай продуктовые моушн-ролики уровня **Dresser (Misha Naer)**, **шоурилов Додо (Аня Горохова)** и **Showtime** максимально не трудозатратно: один детерминированный GSAP-таймлайн (`window.M`), готовые 3D/2D-пресеты, локальный HTTP-превью со скраббером, покадровый рендер через Chromium + FFmpeg с настоящим motion blur, процедурные UI SFX и автоматический QA-гейт.

Правка «подвинь клик на 4 кадра раньше» или «смени акцент на фиолетовый» — это одна строка в `config.json` или `index.html`.

---

## 0. Законы качества (нарушать нельзя)

1. **Один дубль (One Continuous Take).** Жёсткая склейка допустима не чаще раза на ~15–30 с и только между визуальными мирами (например, Dark UI ↔ Electric Portal ↔ Pure Studio White) или в бит. Внутри мира всё соединяют мотивированные переходы (`T1–T18`). Никаких затемнений «в чёрное и обратно» в середине ролика.
2. **Ничего не стоит, всё отвечает.** Удерживаемый объект мягко дышит (`M.float`) или вращается; любое действие пользователя (тап, клик, тоггл) вызывает ответ мира — подкраску фона, голографический блик (`M.shimmerSweep`), лучи, частицы или портальное раскрытие (`M.portalExpand`).
3. **Контраст скорости.** Чередуй щелчки за 3–6 кадров (`m.snap`, `m.whip`) и читаемые паузы 0.8–1.2 с (финал — 1.8–2.5 с). Плоское «всё по 0.5 с» — главный признак AI-слопа.
4. **Пруф перед отправкой.** Первый ролик пользователю уже должен пройти `density`, `sheet` (визуальная инспекция контакт-листа!) и `qa`. Не отдавай непроверенные черновики.

---

## 1. Минимальный бриф (ноль лишних анкет)

Если пользователь уже описал продукт и стиль — **действуй сразу** с умными дефолтами. Задай **одно короткое сообщение** только если не хватает критического входа:

| Поле | Дефолт (если не указано) |
|---|---|
| **Режим** | `launch-reel` (16 с, стиль Dresser) — см. §2 |
| **Формат** | `16x9` (`launch-reel`), `16x9` (`feature-story`), `1x1` (`app-demo`) |
| **Продукт и 1 ключевое действие** | **обязательно** (что делает продукт и что показываем в кадре) |
| **Скриншоты / Figma** | без файлов — собираем чистый процедурный UI, потом меняем пути в `config.json` |
| **Бренд, акцент, теглайн** | `#3B82F6` / `#FF6900`, 3–4 ударных слова для финала |
| **Звук** | авто-генерация 13 процедурных UI SFX (`sfx.mjs`); музыка `.wav` опционально |

---

## 2. Три готовых режима (выбери 1 под задачу)

| Режим (`--preset`) | Эталон | Длина и кадр | Когда брать |
|---|---|---|---|
| **`launch-reel`** *(по умолчанию)* | **Dresser (Misha Naer)** | 15–18 с, `16x9`, `60fps` | Релиз продукта, Product Hunt, X/Telegram-анонс: 3D-телефон + 360° флип → десктоп-воркспейс + snap-смена пресета → наклонный 3D макро-проезд по UI с голографическим бликом → клик по CTA → портал-варп со звёздами и `%` → чисто белый студийный фон + крупная кинетическая типографика + 3D-парад устройств → вип-открытие лого и бесшовный луп. |
| **`feature-story`** | **Додо (Аня Горохова)** | 12–60 с, `16x9 / 9x16 / 1x1 / 4x5` | Рассказ про фичу по Лестнице масштаба (`Объект → Компонент → Действие + мир отвечает → Телефон поднимается за компонентом → Ролл цифр → Финальная пилюля`), синхрон с музыкой, 4K-мастер. |
| **`app-demo`** | **Showtime (Misha Naer)** | 8–16 с, `1x1 / 1x1-hd / 9x16`, `60fps` | Чистое продуктовое демо без заголовков поверх видео: кураторский меш-градиент (`pastel / sage / vivid / graphite / warm`), кроп (`crop-top / crop-bottom / full`), печать без мерцания каретки, полупрозрачное стекло тап-ринга (`M.tapRing`), бесшовный цикл. |

Подробные рецепты и токены: [docs/modes-and-presets.md](docs/modes-and-presets.md).

---

## 3. Пайплайн (5 команд от идеи до 1080p60 / 4K)

Корень установленного скилла — `MOTION_REEL` (директория, где лежит этот `SKILL.md`). Никакого копирования файлов кита в проект: CLI сам монтирует `/kit/*` и `/vendor/gsap/*` через локальный HTTP-сервер.

```bash
# 1. Проверка окружения (Node 20+, FFmpeg, FFprobe, Chrome/Edge, GSAP)
node "$MOTION_REEL/scripts/cli.mjs" doctor

# 2. Инициализация проекта (launch-reel | feature-story | app-demo)
node "$MOTION_REEL/scripts/cli.mjs" init ./my-reel --preset launch-reel --brand "MyApp" --accent "#3B82F6"

# 3. Быстрый драфт + проверка резкости картинок + контакт-лист для самопроверки
node "$MOTION_REEL/scripts/cli.mjs" density ./my-reel --scale 1
node "$MOTION_REEL/scripts/cli.mjs" render ./my-reel --preset draft
node "$MOTION_REEL/scripts/cli.mjs" sheet ./my-reel/out/draft.mp4 ./my-reel/out/sheet_%02d.jpg --fps 4

# 4. (Опционально) Живой превью в браузере со скраббером (Space / ← / →)
node "$MOTION_REEL/scripts/cli.mjs" preview ./my-reel

# 5. Финальный рендер (1080p60 с настоящим motion blur + SFX) и автоматический QA-гейт
node "$MOTION_REEL/scripts/cli.mjs" render ./my-reel ./my-reel/out/final_1080p60.mp4 --preset 1080p60 --workers 2
node "$MOTION_REEL/scripts/cli.mjs" qa ./my-reel/out/final_1080p60.mp4 --fps 60 --report ./my-reel/out/qa.json
```

> Для 4K-мастера (3840×2160 + автоматический Lanczos 1080p-дубль): сначала проверь `density ./my-reel --scale 2`, затем запусти `render ./my-reel --preset 4k --workers 2` (или `4k60`). При обрыве повторный запуск подхватывает готовые сегменты автоматически.

---

## 4. Правила написания сцен (`window.M`)

- **Никаких** `setTimeout`, `requestAnimationFrame`, `Math.random()` и CSS `transition` — только твины на `M.tl` и детерминированный `M.rng(seed)`.
- **Сначала `await M.preload([...])`, потом таймлайн.** Иначе `M.rectAt`, `M.cam`, `M.grow`, `M.handoff` измерят незагруженный `<img>` как 0 px.
- **Один курсор на весь ролик** (`M.pointer` или `M.cursor`), чтобы в кадре никогда не появлялось два указателя одновременно.
- **Скрытые до своего момента слои** прячь `gsap.set(..., { autoAlpha: 0 })` до сборки, а в `tl.fromTo` ставь `immediateRender: false`.
- **У каждой фичи и перехода** — свой тонкий SFX (`tap`, `click`, `pop`, `type`, `whoosh`, `swoosh`, `shimmer`, `warp`, `riser`, `success`, `hit`, `coins`, `tear`).

### Быстрый справочник API (`window.M`)

| Группа | Основные вызовы |
|---|---|
| **3D и Dresser-приёмы** | `M.phone3d`, `M.cam3d`, `M.flipReveal3d`, `M.snapSwap`, `M.shimmerSweep`, `M.pointer`, `M.portalExpand`, `M.starWarp`, `M.irisWipe`, `M.kineticStack`, `M.parade3d`, `M.whipReveal`, `M.logoZoomLoop` |
| **Dodo One-Take** | `M.phone`, `M.frameIn`, `M.cam`, `M.seed`, `M.draw`, `M.pop`, `M.blurIn`, `M.rise`, `M.chips`, `M.type`, `M.words`, `M.float`, `M.wiggle`, `M.toggle`, `M.select`, `M.roll`, `M.count`, `M.ring`, `M.burst`, `M.confetti`, `M.rays`, `M.flash` |
| **Переходы `T1–T18`** | `M.morph`, `M.grow`, `M.collapse`, `M.iris`, `M.handoff`, `M.liftOut`, `M.flip`, `M.swap`, `M.scrollWhip`, `M.whip`, `M.smear`, `M.blurX` |
| **Showtime & Sync** | `M.tapRing`, `M.gradient('pastel'\|'sage'\|'vivid'\|'graphite'\|'warm')`, `M.bg`, `M.applyWarp(points)`, `M.loadConfig`, `M.preload`, `M.done` |

---

## 5. Документация по запросу (читай только нужное)

| Задача | Файл |
|---|---|
| Покадровый разбор видео Dresser (7 актов, тайминги, пульс) | [docs/dresser-deconstruction.md](docs/dresser-deconstruction.md) |
| Разбор скиллов Миши Наера (`showtime`/`deslop`) и Ани Гороховой (`dodo`) | [docs/source-skills-synthesis.md](docs/source-skills-synthesis.md) |
| Полная грамматика: Лестница масштаба, `T1–T18`, кривые и ритм | [docs/motion-grammar.md](docs/motion-grammar.md) |
| Рецепты 3 режимов, палитры и настройка `config.json` | [docs/modes-and-presets.md](docs/modes-and-presets.md) |
| Выгрузка ассетов из Figma (`×4`/`×6`), альфа, видеосеквенции | [docs/figma-and-assets.md](docs/figma-and-assets.md) |
| Самопроверка, контакт-листы и визуальная приёмка перед выдачей | [docs/visual-acceptance.md](docs/visual-acceptance.md) |

---

## 6. Честные границы

- **Встроенный 3D-телефон (`M.phone3d`)** строится средствами CSS 3D + градиентов и даёт убедительные флипы, грани и парад устройств прямо в браузере без единого внешнего `.glb`-файла. Если нужен фотореалистичный рейтрейсинг/отражения стекла уровня Blender/Cinema4D, подготовь PNG-секвенцию или WebGL/Three.js-канвас (привязанный к `window.__seek`) и подключи её в ту же сцену.
- **Живую запись iOS-симулятора** (нативный жест в Xcode Simulator) на macOS лучше снимать через `mishanaer/showtime`, а затем при желании вставлять секвенцию кадров в `motion-reel` для 3D-подачи и типографики.
- **Видео-футажи** не вставляй через `<video>` (рендер станет недетерминированным) — конвертируй в PNG/JPG-секвенцию и переключай `src` по `M.tl`.
