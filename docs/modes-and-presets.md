# Режимы, пресеты и настройка `config.json`

Чтобы сделать ролик с минимальными усилиями, начни с одного из трёх готовых шаблонов через `init`, затем настрой `config.json` и положи свои скриншоты в `assets/`.

---

## 1. `launch-reel` (стиль Dresser — 16.6 с, 16:9, 60 fps)

Идеален для анонса веб-сервиса, десктопного/мобильного инструмента или стартапа.

```bash
node "$MOTION_REEL/scripts/cli.mjs" init ./my-launch --preset launch-reel --brand "MyTool" --accent "#3B82F6"
```

Ключевые поля `config.json`:
- `brand` — название в сайдбаре и в финальной контурной пилюле.
- `accent` — цвет портала, активных тумблеров и акцентов.
- `deviceLabel`, `deviceBadge`, `finishLabel` — строки, по которым пробегает голографический блик в Акте 4.
- `ctaLabel` / `doneLabel` — текст главной кнопки и финальной надписи после `100%` (например, `"Render"` → `"Rendered"`, `"Publish"` → `"Published"`, `"Deploy"` → `"Live"`).
- `taglineWords` — массив из 3–4 ударных слов для белой студии (`["Phones", "iPads", "&", "more"]`).
- `screens` — `{ "mobilePreview": "assets/mobile.png", "hero": "assets/hero.png", "alt": "assets/alt.png" }` (при `null` рендерится встроенный тёмный демо-UI).
- `paradeFinishes` — порядок отделок 3D-корпусов: `"black"`, `"deep-blue"`, `"silver"`, `"cosmic-orange"`, `"sky-blue"`, `"lavender"`, `"burgundy"`.

---

## 2. `feature-story` (стиль Додо — 12 с, 16:9 / 9:16 / 1:1)

Идеален для продуктовой фичи внутри мобильного приложения (кешбэк, подписка, доставка, профиль).

```bash
node "$MOTION_REEL/scripts/cli.mjs" init ./my-feature --preset feature-story --brand "MyApp" --accent "#FF6900"
```

Ключевые поля `config.json`:
- `featureTitle`, `toggleLabel`, `rewardLabel`, `finaleHeadline`.
- `priceFrom` / `priceTo` — числа для слот-машинного ролла `M.roll`.
- `screenSrc` — опциональный скриншот экрана приложения (`×4` из Figma).

---

## 3. `app-demo` (стиль Showtime — 8.5 с, 1:1 / 1:1-hd / 9:16, 60 fps)

Идеален для коротких продуктовых демо в Telegram, X, документацию и чейнджлоги без текстовых плашек поверх видео.

```bash
node "$MOTION_REEL/scripts/cli.mjs" init ./my-demo --preset app-demo --brand "Focus" --format 1x1
```

Ключевые поля `config.json`:
- `palette` — кураторские меш-градиенты из Showtime: `"pastel"`, `"sage"`, `"vivid"`, `"graphite"`, `"warm"`.
- `layout` — кадрирование телефона: `"crop-top"`, `"crop-bottom"` или `"full"`.
- `phoneFinish` — `"silver"` или `"black"`.
- `typedCaption` — текст, который вводится посимвольно на 30 cps без мерцающей каретки перед нажатием glass tap-ring.

---

## 4. Пресеты рендера (`--preset`)

| Пресет | Разрешение (для 16:9) | FPS | Motion Blur | CRF | Назначение |
|---|---|---|---|---|---|
| `draft` | 960×540 (`scale 0.5`) | 30 | 1 (выкл) | 22 | Молниеносная проверка таймингов и контакт-листа (10–20 с) |
| `preview` | 1920×1080 (`scale 1`) | 30 | 3 | 18 | Показ стейкхолдерам и согласование правок |
| `1080p60` | 1920×1080 (`scale 1`) | **60** | 3 | 15 | **Боевой лонч-рил уровня Dresser** (X, Telegram, лендинг, Product Hunt) |
| `4k` | 3840×2160 (`scale 2`) + авто 1080p | 30 | 4 | 14 | Шоурильный 4K-мастер (YouTube, презентации, большой экран) |
| `4k60` | 3840×2160 (`scale 2`) + авто 1080p | **60** | 3 | 14 | Максимальное студийное качество 4K60 |
