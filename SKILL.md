---
name: motion-reel
description: "Create original 60fps product motion videos, launch reels, continuous one-take feature stories, and app demos with AI agents using HTML + GSAP + Canvas/SVG + Playwright + FFmpeg true motion blur. Use when asked to make a motion video, product promo, launch reel, showreel, feature animation, app demo MP4, or видеоролик / моушн / шоурил с авторской режиссурой без AI-слопа."
---

# motion-reel

Собирай продуктовые моушн-ролики студийного уровня максимально не трудозатратно: единый детерминированный GSAP-таймлайн (`window.M`), кастомные Canvas/SVG/3D-эффекты, локальный превью-скраббер, покадровый рендер в Chromium + FFmpeg с настоящим motion blur (`tmix`), процедурные UI SFX и автоматический QA-гейт.

Правка «сделай вдох на 0.4 с длиннее» или «подвинь клик на 4 кадра раньше» — это одна строка кода.

---

## 0. Пять законов качества (нарушать нельзя)

1. **Режиссура рождается из продукта, а не копирует чужой сценарий.** От Dresser, Додо и Showtime мы берём **уровень ремесла** (60 fps, motion blur, один дубль, кривые, авто-QA), но **НЕ клонируем их сюжет**. Не натягивай сайдбар с кнопкой `Render`, синий звёздный портал или парад телефонов на продукт, которому они чужды (например, calm/медитация, финтех или редакционный портфель), и не вставляй конфетти Додо в строгий интерфейс. Подробный протокол — [docs/creative-direction.md](docs/creative-direction.md).
2. **Один непрерывный дубль (One Take).** Жёсткая склейка допустима не чаще раза на ~20–30 с и только ради смыслового контраста миров или в бит. Никаких затемнений «в чёрное и обратно» в середине ролика.
3. **Ничего не стоит, всё отвечает.** Удерживаемый объект дышит (`M.float`), переливается светом или мягко движется; любое взаимодействие пользователя вызывает ответ мира.
4. **Контраст скорости.** Чередуй резкие акценты за 3–6 кадров (`m.snap`, `m.whip`) и осмысленные паузы `0.8–1.4 s` (под спокойные продукты — длинные дыхательные дуги `1.2–2.2 s`). Плоское «всё по 0.5 с» — главный признак AI-слопа.
5. **Пруф и самопроверка до показа.** Перед выдачей пользователю обязательно прогони `density`, отрендери `draft`, сними контакт-лист `sheet` (4 fps), **просмотри кадры сам**, сделай минимум 1 итерацию полировки, затем рендерь финал (`1080p60` / `4k`) и прогони `qa`.

---

## 1. Творческий пайплайн (по умолчанию — оригинальная режиссура)

Не начинай с копирования шаблона. Сначала пройди 3 быстрых шага (автономно, без анкет — спрашивай пользователя только если не хватает критического входа):

1. **Извлеки ДНК продукта из кода/макетов:**
   - Прочитай `README`, `artifacts/`, макеты/скриншоты, цвета, шрифты и реальный UI продукта.
   - Сформулируй 4 вещи: **суть за 1 фразу**, **физическая метафора**, **архетип тона** (*Calm / Precision DevTool / Playful Consumer / Editorial / Fintech / Pure App Demo* — см. [docs/creative-direction.md](docs/creative-direction.md)), **нативная палитра**.
2. **Подбери референсы по тону и придумай 1–2 авторских эффекта:**
   - Выбери ориентиры, близкие именно характеру этого продукта (а не один Dresser на всё).
   - Заложи 1–2 детерминированных авторских эффекта в Canvas 2D / SVG / CSS-3D, строго привязанных к `M.tl` (органический морф, оптика/rack-focus, живая световая аура, 3D-девайс, слот-ролл — только то, что работает на метафору продукта).
3. **Напиши раскадровку-таблицу** (`t | мир / фаза | ступень | действие | кастомный эффект / переход | звук`) и проверь:
   - нет ли «синдрома клона» (чужих сцен из Dresser/Додо),
   - типы переходов не повторяются подряд,
   - есть контраст ритма и логичный финал/луп.

---

## 2. Обязательная хореография кадра (Кинематографический минимум)

Отказ от клонирования чужого сюжета **не означает плоский 2D-ролик**. На любой ролик длиной 12–20 с (кроме минималистичного `app-demo`) обязательно закладывай все 4 опоры:

1. **Минимум 3 разных ракурса камеры** — никогда не держи статичный фронтальный экран. Чередуй: вход/орбита в перспективе → **наклонный 3D макро-проезд** (`M.cam3d` / `M.macroTilt`, наезд на конкретную деталь UI или объект под углом `rx/ry/rz`) → плавный dolly-out или оптический перевод фокуса (`M.rackFocus`).
2. **Обязательный контраст миров (тёмный ↔ светлый / акцент)** — минимум **1 мотивированная смена полярности фона** под движением (`M.worldShift` через `iris`/`smear`/`whip`, `M.portalExpand`, `M.grow` или `M.bg` под пролётом). Никаких затемнений в чёрный в середине ролика.
3. **Минимум 4 разных типа переходов из `T1–T18`** — один тип перехода не повторяется дважды подряд. На каждый быстрый пролёт камеры, скролл или свайп вешай направленный `M.blurX` (плюс настоящий shutter blur `tmix` при рендере).
4. **Свет, тактильность и чистый финал** — минимум 2 живых световых/тактильных акцента под тон продукта (`M.shimmerSweep`, `M.rackFocus`, `M.snapSwap`, `M.tapRing`, авторский Canvas-свет), затем уверенный финальный холд `1.6–2.2 s` и бесшовный выход в цикл.

---

## 3. Стартовые пресеты (`init --preset`)

| Пресет | Когда использовать |
|---|---|
| **`custom`** *(по умолчанию)* | **Оригинальный ролик с нуля под любой продукт.** Чистый холст `#stage` + детерминированный `#fx-canvas` + весь движок `window.M`, без чужой фабулы и чужого UI. |
| **`launch-reel`** | Только когда пользователь явно просит быстрый каркас в духе 7-актового лонч-рила Dresser (инструмент с десктоп-редактором и показом устройств) или хочет за 2 минуты подставить свой `config.json`. |
| **`feature-story`** | Быстрый каркас в стиле шоурилов Додо (иконка → пилюля → тоггл → подъём телефона → ролл цифр → финальная пилюля). |
| **`app-demo`** | Чистое 60 fps продуктовое демо в стиле Showtime (1:1 / 9:16, кураторский меш-градиент, `crop-top / crop-bottom / full`, glass tap-ring `M.tapRing`, **ноль заголовков поверх видео**). |

> **Правило:** приёмы из `window.M` (`M.phone3d`, `M.cam3d`, `M.shimmerSweep`, `M.portalExpand`, `M.roll`, `M.handoff`, `M.tapRing`) — это *кирпичики*, их можно свободно комбинировать внутри `custom`-сцены без копирования чужой драматургии.

---

## 4. Технический пайплайн (5 команд от идеи до 1080p60 / 4K)

Корень установленного скилла — `MOTION_REEL` (директория этого `SKILL.md`). CLI сам монтирует `/kit/*` и `/vendor/gsap/*` через встроенный локальный HTTP-сервер — копировать файлы кита в проект не нужно.

```bash
# 1. Проверка окружения (Node 20+, FFmpeg, FFprobe, Chrome/Edge, GSAP)
node "$MOTION_REEL/scripts/cli.mjs" doctor

# 2. Инициализация проекта (по умолчанию custom; либо launch-reel | feature-story | app-demo)
node "$MOTION_REEL/scripts/cli.mjs" init ./my-reel --preset custom --brand "MyApp" --accent "#3B82F6"

# 3. Проверка резкости ассетов + быстрый драфт + контакт-лист 4 fps для самопроверки
node "$MOTION_REEL/scripts/cli.mjs" density ./my-reel --scale 1
node "$MOTION_REEL/scripts/cli.mjs" render ./my-reel --preset draft --workers 2
node "$MOTION_REEL/scripts/cli.mjs" sheet ./my-reel/out/draft.mp4 ./my-reel/out/sheet_%02d.jpg --fps 4

# 4. (Опционально) Живой браузерный скраббер (Space / ← / →)
node "$MOTION_REEL/scripts/cli.mjs" preview ./my-reel

# 5. Финальный рендер (1080p60 с motion blur + SFX или --silent) и QA-гейт
node "$MOTION_REEL/scripts/cli.mjs" render ./my-reel ./my-reel/out/final_1080p60.mp4 --preset 1080p60 --workers 2
node "$MOTION_REEL/scripts/cli.mjs" qa ./my-reel/out/final_1080p60.mp4 --fps 60 --report ./my-reel/out/qa.json
```

> Для 4K-мастера (`3840×2160` + автоматический Lanczos `1080p`-дубль): проверь `density ./my-reel --scale 2` и запусти `--preset 4k --workers 2` (или `4k60`).

---

## 5. Правила кода сцен (`window.M`)

- **Полная детерминированность:** никаких `setTimeout`, `requestAnimationFrame`, `Date.now()`, `Math.random()` и CSS `transition` — только твины на `M.tl` и `M.rng(seed)`. Любой кастомный Canvas/SVG/WebGL-эффект должен полностью перерисовываться от прогресса `p` в `onUpdate` на `M.tl`.
- **Сначала `await M.preload([...])`, потом сборка таймлайна** — иначе `M.rectAt` / `M.cam` / `M.handoff` измерят незагруженный `<img>` как `0 px`.
- **Один курсор на весь ролик** (`M.pointer` или `M.cursor`), чтобы никогда не было двух указателей в кадре.
- **Скрытые слои** прячь через `gsap.set(..., { autoAlpha: 0 })` до сборки, а в `tl.fromTo` ставь `immediateRender: false`.
- **Видео-футажи** вставляй только PNG/JPG-секвенцией (переключение `src` по `M.tl`), не тегом `<video>`.

### Быстрый справочник API (`window.M`)

| Группа | Основные вызовы |
|---|---|
| **3D, камеры и свет** | `M.phone3d`, `M.cam3d`, `M.macroTilt`, `M.rackFocus`, `M.cam`, `M.flipReveal3d`, `M.shimmerSweep`, `M.rays`, `M.flash`, `M.blurX` |
| **Композиция и UI** | `M.phone`, `M.frameIn`, `M.snapSwap`, `M.pointer`, `M.cursor`, `M.tapRing`, `M.toggle`, `M.select`, `M.type`, `M.roll`, `M.count`, `M.ring` |
| **Появление и микро-жизнь** | `M.seed`, `M.draw`, `M.pop`, `M.blurIn`, `M.blurOut`, `M.rise`, `M.fadeUp`, `M.chips`, `M.words`, `M.float`, `M.wiggle`, `M.poses`, `M.spinY`, `M.burst`, `M.confetti` |
| **Переходы `T1–T18` и миры** | `M.worldShift`, `M.morph`, `M.grow`, `M.collapse`, `M.iris`, `M.irisWipe`, `M.handoff`, `M.liftOut`, `M.flip`, `M.swap`, `M.scrollWhip`, `M.whip`, `M.smear`, `M.portalExpand`, `M.starWarp`, `M.kineticStack`, `M.parade3d`, `M.whipReveal`, `M.logoZoomLoop` |
| **Среда и синхрон** | `M.bg`, `M.gradient(...)`, `M.sfx`, `M.applyWarp(points)`, `M.loadConfig`, `M.preload`, `M.done` |

---

## 6. Документация по запросу (читай только нужное)

| Задача | Файл |
|---|---|
| **Оригинальная режиссура, архетипы тона и авторские эффекты** | [docs/creative-direction.md](docs/creative-direction.md) |
| Грамматика движения: Лестница масштаба, `T1–T18`, кривые, пульс | [docs/motion-grammar.md](docs/motion-grammar.md) |
| Режимы, пресеты рендера и `config.json` | [docs/modes-and-presets.md](docs/modes-and-presets.md) |
| Выгрузка ассетов из Figma (`×4`/`×6`), альфа, видеосеквенции, бит-синк | [docs/figma-and-assets.md](docs/figma-and-assets.md) |
| Визуальная приёмка, контакт-листы и QA-гейт | [docs/visual-acceptance.md](docs/visual-acceptance.md) |
| Покадровый разбор референса Dresser (7 актов, пульс) | [docs/dresser-deconstruction.md](docs/dresser-deconstruction.md) |
| Синтез скиллов Миши Наера (`showtime`) и Ани Гороховой (`dodo`) | [docs/source-skills-synthesis.md](docs/source-skills-synthesis.md) |
