# motion-reel

**AI-скилл и code-driven моушн-студия для создания продуктовых лонч-рилов, шоурилов и демо-видео в 1080p60 / 4K максимально не трудозатратно.**

![Launch Reel template preview rendered by motion-reel](assets/launch-reel-preview.gif)

Объединяет в одном открытом инструменте три лучших подхода индустрии:
1. **Визуальный язык ролика [Dresser](https://dresser.mishanaer.com) (Миша Наер)** — 7-актовый 60fps лонч-рил: 3D-флип телефона, десктопный live-пресет, наклонный 3D макро-проезд по UI с голографическим бликом, взрыв кнопки в звёздный портал-варп, белая студия с кинетической типографикой, ускоряющийся 3D-парад устройств и бесшовный луп.
2. **Инженерная дисциплина [`mishanaer/showtime`](https://github.com/mishanaer/showtime) и [`mishanaer/deslop`](https://github.com/mishanaer/deslop)** — строгий пост-рендер QA-гейт (CFR 60fps, `yuv420p`, детекция пустых/статичных кадров, SHA-256), кураторские меш-палитры, glass tap-ring и независимая визуальная приёмка.
3. **Code-as-Motion движок и грамматика [`goroh3018/dodo-feature-motion`](https://github.com/goroh3018/dodo-feature-motion) (Аня Горохова, Додо)** — единый GSAP-таймлайн (`window.M`), покадровый рендер в Chromium + FFmpeg с настоящим motion blur (`tmix`), Лестница масштаба, 18 типов переходов, проверка резкости пикселей (`density`) и недеструктивный синхрон с битом музыки (`warp`).

---

## Почему это максимально не трудозатратно

- **Ноль After Effects и ноль копипасты кита.** CLI сам монтирует движок (`/kit/*`) и GSAP (`/vendor/gsap/*`) через встроенный локальный HTTP-сервер.
- **Кроссплатформенный Node.js (Windows + macOS + Linux).** Никакой привязки к macOS/bash или Python/scipy — даже генератор 13 процедурных интерфейсных SFX (`sfx.mjs`) написан на чистом Node.js.
- **Три готовых шаблона на `config.json`.** Поменяй название, цвет акцента, 3–4 слова слогана и (опционально) положи PNG-скриншоты в `assets/` — ролик готов к рендеру.
- **Живой браузерный скраббер (`preview`).** Проверяй каждый кадр на `Space` и `←`/`→` до запуска рендера.
- **Точечные правки за секунды.** «Сдвинь клик на 4 кадра раньше» или «сделай акцент фиолетовым» = одна строка кода.

---

## Быстрый старт за 60 секунд

### Требования
- **Node.js 20+**
- **FFmpeg & FFprobe** в `PATH`
- **Google Chrome** или **Microsoft Edge** (находится автоматически; либо задай `CHROMIUM_PATH`)

### Установка

```bash
git clone https://github.com/Absence001/motion-reel.git
cd motion-reel
npm install
npm run doctor
```

Подключение скилла в AI-агенты (Claude Code, Codex, Antigravity, Cursor):

```powershell
# Windows (PowerShell)
.\install\install.ps1
```

```bash
# macOS / Linux
bash ./install/install.sh
```

### Создание первого ролика

```bash
# 1. Инициализируй проект из готового пресета (launch-reel | feature-story | app-demo)
node scripts/cli.mjs init ./my-product-reel --preset launch-reel --brand "MyApp" --accent "#3B82F6"

# 2. (Опционально) Открой живой превью со скраббером в браузере
node scripts/cli.mjs preview ./my-product-reel

# 3. Быстрый драфт + контакт-лист для проверки ритма
node scripts/cli.mjs render ./my-product-reel --preset draft
node scripts/cli.mjs sheet ./my-product-reel/out/draft.mp4

# 4. Финальный 1080p60 с настоящим motion blur и процедурными UI SFX + QA-гейт
node scripts/cli.mjs render ./my-product-reel ./my-product-reel/out/final_1080p60.mp4 --preset 1080p60 --workers 2
node scripts/cli.mjs qa ./my-product-reel/out/final_1080p60.mp4 --fps 60
```

Или просто напиши своему AI-агенту:
> *«Используй скилл `motion-reel` и сделай 16-секундный 1080p60 лонч-рил в стиле Dresser для моего продукта [название + 2 скриншота]»*

---

## Архитектура пайплайна

```mermaid
flowchart LR
    A["Brief / config.json + Assets"] --> B["HTML + GSAP Timeline (window.M)"]
    B --> C["density.mjs (Sharpness Gate)"]
    B --> D["preview (Live Scrubber)"]
    C --> E["render.mjs (Chromium Sub-Frames + FFmpeg tmix Blur + Procedural SFX)"]
    E --> F["contact-sheet.mjs (4fps Visual Audit)"]
    E --> G["qa.mjs (CFR 60fps, yuv420p, Peaks, SHA-256)"]
    F --> H["Final 1080p60 / 4K Master"]
    G --> H
```

---

## Три встроенных режима

| Режим | Вдохновлён | Формат | Ключевые приёмы |
|---|---|---|---|
| **`launch-reel`** | **Dresser** (Миша Наер) | `16:9`, 60 fps, ~16.6 с | 3D-телефон с блоком камер (`M.phone3d`), 360° флип (`M.flipReveal3d`), десктоп + `M.snapSwap`, наклонный 3D макро-сайдбар + `M.shimmerSweep`, взрыв кнопки (`M.portalExpand`), звёздный варп с `%` (`M.starWarp`), белая студия + `M.kineticStack` + 3D-парад (`M.parade3d`), `M.whipReveal` + `M.logoZoomLoop`. |
| **`feature-story`** | **Додо** (Аня Горохова) | `16:9` / `9:16` / `1:1` / `4:5` | Один дубль по Лестнице масштаба: зерно (`M.seed`), прорисовка (`M.draw`), рост контейнера (`M.grow`), печать (`M.type`), тоггл с ответом мира (`M.toggle`, `M.rays`, `M.burst`), подъём телефона за пилюлей (`M.handoff`), слот-ролл цифр (`M.roll`), схлопывание в финал (`M.collapse`). |
| **`app-demo`** | **Showtime** (Миша Наер) | `1:1` / `1:1-hd` / `9:16`, 60 fps | Минималистичное продуктовое демо без заголовков поверх видео: 5 меш-палитр Showtime (`pastel`, `sage`, `vivid`, `graphite`, `warm`), кропы (`crop-top`, `crop-bottom`, `full`), посимвольная печать без мерцания каретки, стекло тап-ринга (`M.tapRing`). |

---

## Структура репозитория

```text
motion-reel/
├── SKILL.md                     # Точка входа для AI-агентов (Claude Code, Codex, Antigravity, Cursor)
├── agents/openai.yaml           # Метаданные для Codex / OpenAI Agents
├── kit/
│   ├── motion.js                # Полный API window.M (Dresser 3D + Dodo T1–T18 + Showtime)
│   ├── motion.css               # Стили сцены, 3D-телефона, макро-панели, портала, типографики
│   └── palettes.json            # Кураторские палитры Showtime, Dresser и Dodo
├── scripts/
│   ├── cli.mjs                  # Единый CLI (doctor, init, preview, render, density, sheet, qa, sfx, beats, warp)
│   ├── render.mjs               # Покадровый рендер Chromium + FFmpeg tmix blur + многопоточные чанки + аудио
│   ├── sfx.mjs                  # Zero-dependency генератор 13 процедурных WAV SFX на чистом Node.js
│   ├── density.mjs              # Проверка плотности пикселей (защита от мыла на зумах)
│   ├── contact-sheet.mjs        # Генерация контакт-листов с таймкодами + счётчик склеек
│   ├── qa.mjs                   # Пост-рендер аудит (H.264, yuv420p, CFR, non-static, audio peaks, SHA-256)
│   └── beat-sync.mjs            # Генератор бит-сетки и time-warp под музыку
├── templates/
│   ├── launch-reel/             # Готовый 7-актовый шаблон в стиле Dresser
│   ├── feature-story/           # Готовый однодублевый шаблон в стиле Додо
│   └── app-demo/                # Готовый 60fps шаблон в стиле Showtime
├── docs/                        # Разбор Dresser, синтез скиллов, грамматика T1–T18, Figma, приёмка
├── install/                     # Скрипты установки для Windows (.ps1) и macOS/Linux (.sh)
└── tests/kit.test.mjs           # Автотесты пайплайна (`npm test`)
```

---

## Благодарности и первоисточники

Этот проект — уважительный открытый синтез, вдохновлённый работами двух выдающихся дизайн-инженеров и арт-директоров:

- **Миша Наер** ([`@mishanaer`](https://github.com/mishanaer)) — ролик и инструмент [Dresser](https://dresser.mishanaer.com), скиллы [`showtime`](https://github.com/mishanaer/showtime), [`deslop`](https://github.com/mishanaer/deslop) и [`sound`](https://github.com/mishanaer/sound).
- **Аня Горохова** ([`@goroh3018`](https://github.com/goroh3018)) — открытый скилл [`dodo-feature-motion`](https://github.com/goroh3018/dodo-feature-motion) и статья о создании моушн-роликов для Dodo с помощью ИИ.

Подробный сравнительный анализ обоих скиллов и покадровый разбор ролика Dresser лежат в [`docs/source-skills-synthesis.md`](docs/source-skills-synthesis.md) и [`docs/dresser-deconstruction.md`](docs/dresser-deconstruction.md).

## Лицензия

[MIT](LICENSE)
