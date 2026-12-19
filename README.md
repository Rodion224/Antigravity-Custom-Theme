# Antigravity Custom Theme & Bulk Chat Exporter

**[English](#english)** | **[Русский](#russian)**

---

<a id="english"></a>

## English

A comprehensive client-side UI customization suite, virtual model manager, localization layer, and bulk ZIP chat exporter for **both editions of Google Antigravity**:
1. **Official Antigravity (Electron)** — via `app.asar` patcher (`antigravity-electron/`).
2. **[Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)** by **Cheburektt** (`https://github.com/Cheburektt/antigravity-rust`) — native addon for `~/.gemini/antigravity/rust-addons/custom-theme/` (`antigravity-rust/`).

All customizations run locally, adapt dynamically to Antigravity's active light/dark/custom themes and accent colors, and preserve all native Antigravity functionality cleanly.

### What This Customization Adds & Modifies

- **Vertical Effort Slider (`ag-effort-card`)**:
  - Docks a sleek vertical Reasoning Effort slider (`Extra High`, `High`, `Medium`, `Low`, auto-scaling for 3-level Claude/Orchestrator vs 4-level Gemini models) directly on the left of the open Model menu.
  - Hides redundant native effort hover submenus and trailing `>` chevrons while keeping Orchestrator's planner submenu and native model tooltips working cleanly.
- **Model Renaming, Custom Icons & Ordering (`Settings → Appearance → Model Names`)**:
  - Rename any built-in model across the entire UI (model dropdown, composer pill, sidebar, chat messages) using instant zero-flash DOM updates.
  - Click any model icon to upload custom images (SVG/PNG/JPG/WebP/ICO) or choose preset vectors.
  - Reorder models freely via CSS flex ordering without breaking React's virtual DOM.
- **Virtual (Custom) Models & Per-Chat Model Binding**:
  - Create custom/virtual models mapped to any real base model (`baseKey`) with an independent saved Effort level.
  - Attach an optional **System Prompt** (automatically injected cleanly on send and stripped invisibly from chat message bubbles).
  - Configure optional **`New (i)` / `(i)` badges** with hover tooltips, **Orchestrator** visibility, and plan availability tier (`Like base model`, `Everywhere`, `Paid Pro`, `Paid Ultra`) — visually matching native available and locked (`Paid Pro (i)` / `Paid Pro [↗]`) rows.
  - Remembers the selected custom model independently per conversation.
- **UI Localization (10 Languages + Live Auto-Translator) (`Settings → Appearance`)**:
  - Translates Antigravity's interface into `English`, `Русский`, `Deutsch`, `Français`, `Español`, `Português`, `中文`, `日本語`, `한국어`, `العربية`.
  - Combines a built-in exact UI dictionary with a disk-cached live translator persisted to `auto_i18n_cache.json`.
- **Custom UI Fonts (`Settings → Appearance`)**:
  - Adds 16 curated fonts (`IBM Plex Sans`, `JetBrains Mono`, `Source Serif 4`, `Geist`, `Golos Text`, `Onest`, `Manrope`, `Rubik`, `Nunito Sans`, `Montserrat`, `Noto Sans`, `IBM Plex Serif`, `IBM Plex Mono`, `Fira Code`, `Roboto Mono`, `System UI`) alongside `Default (Antigravity)`.
- **Completion Sound Alerts (`Settings → Appearance`)**:
  - Plays synthesized notification chimes (`codex`, `glass`, `pop`, `chord`) or a user-uploaded custom audio file when agent generation completes, with volume slider and "Only when unfocused" mode.
- **Dynamic Usage Quota Rings**:
  - Color-codes usage quota progress rings dynamically (green → yellow → orange → red) in Usage popups and `Settings → Models`.
- **Bulk Chat & Project ZIP Exporter (`Settings → Application`)**:
  - Adds an export card right above **Advanced Settings** with toggles for thinking/command logs and `brain/<id>` artifacts.
  - Opens a native Windows `Save As` dialog, queries the local `LanguageServer` (with SQLite/JSONL/transcript fallbacks), and packs a Claude-style `.zip` containing `manifest.json`, `projects.json`, `conversations.json`, and per-chat `conversation.json`, `conversation.md`, `steps_raw.json`, plus `artifacts/`.
  - Includes live progress tracking and an `Open folder` button to reveal the archive in Explorer.
- **Automatic Theme & Palette Sync**:
  - Continuously samples Antigravity's live background, card, border, control, and accent CSS variables so every custom widget blends natively into Light, Dark, and custom preset themes.

### Changelog

See [CHANGELOG.md](CHANGELOG.md) for detailed release history (`v2.1.5` latest).

#### Highlights in `v2.1.5`
- **Account Statistics in Settings → Account**: Real usage stats from local Antigravity databases (`Sessions`, `Messages`, `Total tokens`, official `API Cost`, `Active days`, `Streak`, `Peak hour`, `Favorite model`), 20-week heatmap with themed opaque tooltip, per-account model hiding, unified `Gemini 4` ↔ `Gemini` names, and fast disk/WAL + `localStorage` caching for both Electron and [`Cheburektt/antigravity-rust`](https://github.com/Cheburektt/antigravity-rust).
- **Orchestrator & Custom Models Fixes**: Custom models now appear reliably in Orchestrator, the composer button and menu row display the selected custom model name, and the Effort slider syncs properly with Orchestrator custom models.
- **5-Level Effort & Google AI Studio API Key Support**: Added `Minimal` below `Low` (`Minimal`, `Low`, `Medium`, `High`, `Extra High`) with live React Fiber effort discovery for `Helium` and API-key models.
- **Expanded UI Translations**: Translated Sign-in, error/verification banners above the prompt box, and `Select plan` screens; stopped standalone model names (like `Claude Opus 5.5`) from being auto-translated.
- **Improved Patcher GUI**: Redesigned Antigravity-styled installer with persisted theme/language, fixed Windows 11 taskbar icon, accurate `v2.1.5` version tracking, and path-verified closing of only the targeted `Antigravity.exe` / `antigravity-rust.exe` process (never touching Discord).

### Repository Structure

```text
├── shared/
│   ├── custom_theme.js          # Shared UI & theme script (used by both Electron and Cheburektt/antigravity-rust)
│   └── export_chats.py          # Bulk ZIP exporter for conversations, projects & artifacts
├── antigravity-electron/        # Official Antigravity (Electron) installer & patcher
│   ├── install.cmd              # Copies files to ~/.gemini/config/theme and patches app.asar
│   ├── apply_patch.cmd          # Re-apply patch after Antigravity updates
│   └── patch_antigravity.py     # Dual-Hook app.asar patcher (supports --restore)
├── antigravity-rust/            # Addon for Cheburektt/antigravity-rust (https://github.com/Cheburektt/antigravity-rust)
│   ├── custom-theme/            # Addon manifest and client scripts
│   │   ├── addon.json
│   │   ├── mount.js
│   │   └── preload.js
│   ├── sidecar-src/             # Rust source code for theme-sidecar.exe (no binaries committed in Git)
│   │   ├── Cargo.toml
│   │   ├── Cargo.lock
│   │   └── src/main.rs
│   ├── build_sidecar.cmd        # Compiles theme-sidecar.exe via cargo build --release
│   └── install.cmd              # Builds sidecar (if prebuilt exe is not present) and installs the addon
├── installer-src/               # Single-file Windows EXE installer source (packs all scripts + sidecar into one .exe)
└── build_release.cmd            # Builds theme-sidecar.exe + dist/AntigravityCustomThemeInstaller.exe
```

### Installation

#### Option 0 (Easiest): Single-File Installer `.exe` (GitHub Releases)

1. Download `AntigravityCustomThemeInstaller.exe` from **Releases**.
2. Run it — opens a native dark Antigravity-styled GUI window where you can:
   - Auto-detect or manually browse paths for **Official Antigravity (Electron)** (`app.asar` / `Antigravity.exe` / install folder) and **[Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)** (`rust-addons` folder / `antigravity-rust.exe`);
   - Toggle which editions to install or update;
   - **Uninstall / Remove** the addon or restore `app.asar` in one click;
   - Open the official repositories ([`Rodion224/Antigravity-Custom-Theme`](https://github.com/Rodion224/Antigravity-Custom-Theme) and [`Cheburektt/antigravity-rust`](https://github.com/Cheburektt/antigravity-rust)) directly from the window.
   - CLI flags (optional, skips GUI): `--all`, `--electron`, `--rust`, `--restore`, `--uninstall [--clean-shared]`, `--yes`, `--asar <path>`, `--rust-dir <path>`.
   - To build this single `.exe` from source: run `build_release.cmd` (requires Rust/Cargo); output goes to `dist\AntigravityCustomThemeInstaller.exe`.

#### Option 1: Official Antigravity (Electron)

**Requirements**: Python 3.10+.

1. Close Antigravity.
2. Run `antigravity-electron\install.cmd`.
   - Copies `custom_theme.js`, `export_chats.py`, `patch_antigravity.py`, and `apply_patch.cmd` to `%USERPROFILE%\.gemini\config\theme`.
   - Creates `app.asar.backup` and patches `app.asar`.
3. After future Antigravity updates, simply re-run `%USERPROFILE%\.gemini\config\theme\apply_patch.cmd`.
4. To revert: `python "%USERPROFILE%\.gemini\config\theme\patch_antigravity.py" --restore`.

#### Option 2: [Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)

**Target client**: [`Cheburektt/antigravity-rust`](https://github.com/Cheburektt/antigravity-rust)  
**Requirements**: Python 3.10+ (for ZIP chat export) and **Rust / Cargo** to compile `theme-sidecar.exe` from `antigravity-rust\sidecar-src` (or place a prebuilt `theme-sidecar.exe` from **GitHub Releases** into `antigravity-rust\custom-theme\`).

1. Run `antigravity-rust\install.cmd`.
   - Compiles `theme-sidecar.exe` via `cargo build --release` (unless already provided in `antigravity-rust\custom-theme\`) and installs the addon into `%USERPROFILE%\.gemini\antigravity\rust-addons\custom-theme` and `%USERPROFILE%\.gemini\config\theme`.
2. Fully restart [`Cheburektt/antigravity-rust`](https://github.com/Cheburektt/antigravity-rust) (**Right-click Tray icon → Exit**, then launch again).

### Why `theme-sidecar.exe` is needed in [Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)

[`Cheburektt/antigravity-rust`](https://github.com/Cheburektt/antigravity-rust) runs addons without Node/Electron's main process: its addon loader executes the binary specified by `"sidecar": "theme-sidecar.exe"` in `addon.json`.  
Compiled `.exe` binaries are excluded from this Git repository via `.gitignore`. Instead, the full Rust source (`antigravity-rust/sidecar-src/src/main.rs`) is included so you can audit and compile it yourself. It binds strictly to `127.0.0.1` and handles:
- loading and atomically saving `model_names.json` and `auto_i18n_cache.json`;
- serving `/bootstrap` with the latest `custom_theme.js`;
- opening the native Windows `Save As` dialog (`GetSaveFileNameW`) and running `export_chats.py`;
- revealing exported `.zip` archives in Explorer (`explorer.exe /select,...`).

For end users without Rust installed, you can attach the compiled `theme-sidecar.exe` (or `AntigravityCustomThemeInstaller.exe`) to **GitHub Releases**.

### License & Attribution

Licensed under **GNU General Public License v3.0 ([LICENSE](LICENSE))** — see also [NOTICE](NOTICE).

- **Original Author**: **Rodion224** (`Copyright (C) 2026 Rodion224`)
- Anyone copying, modifying, forking, or redistributing this project (in source or binary `.exe` form) **must**:
  1. Preserve the original copyright notice (**Rodion224**), [LICENSE](LICENSE), and [NOTICE](NOTICE).
  2. Clearly state any modifications made and **not** remove original author attribution or present the project as their own original work.
  3. Distribute derivative works under **GNU GPL v3.0** with full source code available.

---

<a id="russian"></a>

## Русский

Пакет кастомизации интерфейса, управления моделями, локализации и массового экспорта чатов в ZIP сразу для **двух версий Google Antigravity**:
1. **Обычный Antigravity (Electron)** — через патчер `app.asar` (`antigravity-electron/`).
2. **[Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)** от **Cheburektt** (`https://github.com/Cheburektt/antigravity-rust`) — нативный аддон для `~/.gemini/antigravity/rust-addons/custom-theme/` (`antigravity-rust/`).

Все изменения работают локально, динамически подстраиваются под светлую, тёмную и кастомные темы/акценты Antigravity и не ломают стандартный функционал приложения.

### Что добавляет и изменяет эта кастомизация

- **Отдельный вертикальный слайдер Effort (`ag-effort-card`)**:
  - Выводит удобный вертикальный ползунок уровня рассуждений (`Extra High`, `High`, `Medium`, `Low` — автоматически подстраивается под 3-уровневые и 4-уровневые модели) слева от открытого меню выбора моделей.
  - Убирает мешающие нативные всплывающие подменю Effort и лишние правые стрелки (`>`), сохраняя работу подменю Orchestrator и нативных подсказок.
- **Переименование моделей, свои иконки и сортировка (`Settings → Appearance → Model Names`)**:
  - Позволяет переименовать любую встроенную модель во всём интерфейсе (меню выбора, строка ввода, сайдбар, сообщения чата) мгновенно и без мерцания.
  - Клик по иконке модели позволяет загрузить свою картинку (SVG/PNG/JPG/WebP/ICO) или выбрать стандартную векторную иконку.
  - Изменение порядка моделей в списке через CSS flex-order без вмешательства в React DOM.
- **Виртуальные (фейковые / кастомные) модели и привязка к чатам**:
  - Создание собственных моделей поверх любой базовой модели (`baseKey`) со своим сохранённым уровнем Effort.
  - Необязательный **System Prompt** для кастомной модели (незаметно добавляется при отправке сообщения и скрывается из пузырей истории чата).
  - Настройка бейджей **`New (i)` / `(i)`** с тултипом при наведении, показа внутри **Orchestrator** и режима доступности (**`Like base model`**, **`Everywhere`**, **`Paid Pro`**, **`Paid Ultra`**) — с точным повторением внешнего вида и курсора нативных недоступных/доступных строк.
  - Выбранная кастомная модель запоминается отдельно для каждого чата.
- **Перевод интерфейса на 10 языков + кешированный автоперевод (`Settings → Appearance`)**:
  - Поддержка `English`, `Русский`, `Deutsch`, `Français`, `Español`, `Português`, `中文`, `日本語`, `한국어`, `العربية`.
  - Встроенный словарь точных переводов интерфейса + живой автопереводчик для остальных элементов с сохранением кеша в `auto_i18n_cache.json`.
- **Кастомные шрифты UI (`Settings → Appearance`)**:
  - 16 подобранных шрифтов (`IBM Plex Sans`, `JetBrains Mono`, `Source Serif 4`, `Geist`, `Golos Text`, `Onest`, `Manrope`, `Rubik`, `Nunito Sans`, `Montserrat`, `Noto Sans`, `IBM Plex Serif`, `IBM Plex Mono`, `Fira Code`, `Roboto Mono`, `System UI`) плюс стандартный `Default (Antigravity)`.
- **Звуки завершения генерации (`Settings → Appearance`)**:
  - Синтезированные мелодии (`codex`, `glass`, `pop`, `chord`) или загрузка собственного аудиофайла с регулировкой громкости и режимом срабатывания только при неактивном окне.
- **Динамические цветные кольца квоты**:
  - Кольца оставшейся квоты в окне Usage и `Settings → Models` автоматически меняют цвет от зелёного к жёлтому, оранжевому и красному в зависимости от остатка.
- **Массовый экспорт всех чатов и проектов в ZIP (`Settings → Application`)**:
  - Добавляет блок **Export Chats & Projects** прямо перед **Advanced Settings** с переключателями включения логов `thinking`/команд и артефактов `brain/<id>`.
  - Открывает нативный диалог Windows «Сохранить как…», собирает данные через живой `LanguageServer` (с фоллбэками в SQLite-базы и логи), упаковывает `manifest.json`, `projects.json`, `conversations.json` и папки чатов (`conversation.json`, `conversation.md`, `steps_raw.json`, `artifacts/`).
  - Показывает прогресс в реальном времени и кнопку `Open folder` для открытия готового `.zip` в Проводнике.
- **Живая адаптация под темы и акценты**:
  - Автоматически считывает текущие цвета фона, карточек, границ, контролов и акцента из темы Antigravity (включая кастомные темы вроде Everforest, Dracula и т. д.), чтобы все добавленные панели и кнопки выглядели как родная часть интерфейса.

### История изменений

Полный список изменений смотрите в [CHANGELOG.md](CHANGELOG.md) (актуальная версия `v2.1.5`).

#### Что нового в `v2.1.5`
- **Статистика аккаунта (Настройки → Аккаунт)**: реальные метрики из локальных баз Antigravity (`Сессии`, `Сообщения`, `Всего токенов`, `Цена по API`, `Активных дней`, `Серия`, `Пиковый час`, `Любимая модель`), тепловая карта за 20 недель с непрозрачным тултипом под тему, скрытие моделей с прошлых аккаунтов, объединение `Gemini 4` ↔ `Gemini` и быстрое кэширование (диск/WAL + `localStorage`) для Electron и [`Cheburektt/antigravity-rust`](https://github.com/Cheburektt/antigravity-rust).
- **Фикс Orchestrator и кастомных моделей**: кастомные модели отображаются в списке Orchestrator, кнопка под полем ввода и меню показывают выбранную фейк-модель, а слайдер эффорта корректно синхронизируется с ней.
- **5 уровней эффорта и API-ключ Google AI Studio**: добавлен уровень `Minimal` (`Мин.`) ниже `Low` и автоопределение уровней для `Helium` и моделей по API-ключу.
- **Расширенный перевод интерфейса**: переведены экран входа, баннеры ошибок/`verification` над полем ввода и экран выбора плана (`Select plan`); модели вроде `Claude Opus 5.5` больше не переводятся.
- **Обновлённый и исправленный GUI патчера**: свежий дизайн в стиле Antigravity, сохранение темы и языка, фикс иконки в панели задач Windows 11, точное определение версии `v2.1.5` и закрытие только выбранного `Antigravity.exe` / `antigravity-rust.exe` (без затрагивания Discord).

### Структура репозитория

```text
├── shared/
│   ├── custom_theme.js          # Общий скрипт темы и UI (для Electron и Cheburektt/antigravity-rust)
│   └── export_chats.py          # Скрипт экспорта чатов и проектов в ZIP
├── antigravity-electron/        # Установка для обычного Antigravity (Electron)
│   ├── install.cmd              # Копирует файлы в ~/.gemini/config/theme и патчит app.asar
│   ├── apply_patch.cmd          # Повторное применение патча после обновлений Antigravity
│   └── patch_antigravity.py     # Dual-Hook патчер app.asar (поддерживает --restore)
├── antigravity-rust/            # Аддон для Cheburektt/antigravity-rust (https://github.com/Cheburektt/antigravity-rust)
│   ├── custom-theme/            # Манифест и клиентские скрипты аддона
│   │   ├── addon.json
│   │   ├── mount.js
│   │   └── preload.js
│   ├── sidecar-src/             # Исходный код theme-sidecar.exe на Rust (без готовых .exe в Git)
│   │   ├── Cargo.toml
│   │   ├── Cargo.lock
│   │   └── src/main.rs
│   ├── build_sidecar.cmd        # Сборка theme-sidecar.exe через cargo build --release
│   └── install.cmd              # Сборка sidecar (если не положен готовый .exe) и установка аддона
├── installer-src/               # Исходники единого EXE-установщика (вшивает все скрипты + sidecar в один .exe)
└── build_release.cmd            # Собирает theme-sidecar.exe и dist/AntigravityCustomThemeInstaller.exe для Releases
```

### Установка

#### Вариант 0 (самый простой): Единый `.exe` установщик из GitHub Releases

1. Скачайте `AntigravityCustomThemeInstaller.exe` во вкладке **Releases**.
2. Запустите — откроется нативное тёмное GUI-окно в стиле Antigravity, где можно:
   - Автоматически найти или вручную выбрать через **«Обзор...»** путь к **обычному Antigravity (Electron)** (`app.asar` / `Antigravity.exe` / папка) и **[Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)** (`rust-addons` / `antigravity-rust.exe`);
   - Переключателями выбрать, какую версию патчить или обновлять;
   - В один клик **удалить аддон / откатить патч** (с сохранением пользовательских моделей и кэша перевода);
   - Быстро открыть репозитории [`Rodion224/Antigravity-Custom-Theme`](https://github.com/Rodion224/Antigravity-Custom-Theme) и [`Cheburektt/antigravity-rust`](https://github.com/Cheburektt/antigravity-rust).
   - Поддерживаются и CLI-ключи (без открытия GUI): `--all`, `--electron`, `--rust`, `--restore`, `--uninstall [--clean-shared]`, `--yes`, `--asar <path>`, `--rust-dir <path>`.
   - Собрать этот единый `.exe` из исходников: запустите `build_release.cmd` (нужен Rust/Cargo), готовый файл появится в `dist\AntigravityCustomThemeInstaller.exe`.

#### Вариант 1: Обычный Antigravity (Electron)

**Требования**: Python 3.10+.

1. Закройте Antigravity.
2. Запустите `antigravity-electron\install.cmd`.
   - Скопирует `custom_theme.js`, `export_chats.py`, `patch_antigravity.py` и `apply_patch.cmd` в `%USERPROFILE%\.gemini\config\theme`.
   - Создаст резервную копию `app.asar.backup` и пропатчит `app.asar`.
3. После обновления самого Antigravity достаточно заново запустить `%USERPROFILE%\.gemini\config\theme\apply_patch.cmd`.
4. Откат патча: `python "%USERPROFILE%\.gemini\config\theme\patch_antigravity.py" --restore`.

#### Вариант 2: [Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)

**Целевой клиент**: [`Cheburektt/antigravity-rust`](https://github.com/Cheburektt/antigravity-rust)  
**Требования**: Python 3.10+ (для экспорта чатов в ZIP) и **Rust / Cargo** для сборки `theme-sidecar.exe` из `antigravity-rust\sidecar-src` (либо готовый `theme-sidecar.exe` из раздела **GitHub Releases**, положенный в `antigravity-rust\custom-theme\`).

1. Запустите `antigravity-rust\install.cmd`.
   - Соберёт `theme-sidecar.exe` (`cargo build --release`, если готовый файл не положен заранее) и установит аддон в `%USERPROFILE%\.gemini\antigravity\rust-addons\custom-theme` и `%USERPROFILE%\.gemini\config\theme`.
2. Полностью перезапустите [`Cheburektt/antigravity-rust`](https://github.com/Cheburektt/antigravity-rust) (**ПКМ по иконке в трее → Выход**, затем запустите заново).

### Зачем нужен `theme-sidecar.exe` в [Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)

Движок аддонов [`Cheburektt/antigravity-rust`](https://github.com/Cheburektt/antigravity-rust) не запускает Node/Electron main-процесс — вместо этого он поднимает sidecar-процесс, указанный в `"sidecar": "theme-sidecar.exe"` в `addon.json`.  
Скомпилированный `.exe` исключён из Git через `.gitignore`: в репозитории лежит его полный открытый код (`antigravity-rust/sidecar-src/src/main.rs`). Он работает только локально на `127.0.0.1` и отвечает за:
- чтение и атомарное сохранение `model_names.json` и `auto_i18n_cache.json`;
- отдачу `/bootstrap` с актуальным `custom_theme.js`;
- вызов стандартного окна сохранения Windows (`GetSaveFileNameW`) и запуск `export_chats.py`;
- открытие готового `.zip` в Проводнике (`explorer.exe /select,...`).

Для пользователей без установленного Rust готовый `theme-sidecar.exe` (или `AntigravityCustomThemeInstaller.exe`) можно прикрепить во вкладку **GitHub Releases**.

### Лицензия и авторство

Проект распространяется под лицензией **GNU General Public License v3.0 ([LICENSE](LICENSE))** — см. также файл [NOTICE](NOTICE).

- **Оригинальный автор**: **Rodion224** (`Copyright (C) 2026 Rodion224`)
- Любое копирование, форк, модификация или распространение (в виде исходного кода или готовых `.exe`-сборок) **обязательно требует**:
  1. Сохранять оригинальный копирайт (**Rodion224**), файл [LICENSE](LICENSE) и [NOTICE](NOTICE).
  2. Явно указывать внесённые изменения и **не удалять** указание первоначального автора (нельзя выдавать проект или сборку за свою оригинальную разработку).
  3. Открывать исходный код всех производных сборок под той же лицензией **GNU GPL v3.0**.
