# Changelog / История изменений

**Original Author / Оригинальный автор**: **Rodion224** (`Copyright (C) 2026 Rodion224`)  
**License**: GNU General Public License v3.0 ([LICENSE](LICENSE) · [NOTICE](NOTICE))  
**Supported Clients**:
- **Official Google Antigravity (Electron)**
- **[Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)** (`https://github.com/Cheburektt/antigravity-rust`)

---

## [v2.1.5] - 2026-12-20

### English
- **New — Account Statistics in Settings → Account**:
  - Added a real-time **Account Statistics** panel at the top of **Settings → Account** (above **General**) reading local Antigravity databases (`conversations/*.db` + `conversation_summaries.db`): `Sessions`, `Messages`, `Total tokens`, official `API Cost` in USD, `Active days`, `Streak`, `Peak hour`, and `Favorite model`.
  - Includes `Overview` / `Models` / `Recent` tabs, `All` / `30d` / `7d` period filters, a 20-week log-scaled activity heatmap with an opaque themed tooltip, and a **Refresh** button with spin/status feedback.
  - Supports hiding models from previous accounts per email (`×` in **Models**, with **Restore hidden models**) and unifies renamed `Gemini 4` ↔ `Gemini` entries (`Gemini 4 Neon` → `Gemini Neon`, etc.).
  - Optimized with an incremental disk cache (`stats_cache_v1.json`) tracking live SQLite `-wal` writes, lazy imports, and instant `localStorage` rendering with background refresh. Works in both Official Antigravity (Electron) and **[Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)**.
- **Fix — Orchestrator & Custom Models**:
  - Fixed custom/virtual models not appearing inside the Orchestrator sub-model picker (`[data-testid="orchestrator-picker-row"]` detection and version-normalized base model key matching).
  - Fixed the composer button and main Model menu row showing the underlying model instead of the selected Orchestrator custom model.
  - Fixed Effort slider synchronization so switching Effort updates and persists the custom model's effort cleanly in both the submenu and composer button.
- **New — 5-Level Effort Slider & Google AI Studio API Key Support**:
  - Added a dedicated `Minimal` effort level below `Low` (`Minimal`, `Low`, `Medium`, `High`, `Extra High`) with `#38bdf8` styling and `Min` / `Мин.` label.
  - Added support for `Helium` and Google AI Studio API key models via live React Fiber effort level detection.
- **New & Fix — Expanded Antigravity UI Translations**:
  - Added translations for Sign-in / onboarding screens, error and verification banners above the prompt input (`Verification required`, `Verify your account`, `Quota exceeded`, `Retry`, etc.), and `Select plan` screens.
  - Fixed standalone model names (e.g. `Claude Opus 5.5`, `Claude Sonnet 5.5`) accidentally getting auto-translated due to decimal dots in version numbers, and purged stale entries from `auto_i18n_cache.json`.
- **Improved & Fixed — Redesigned Patcher GUI (`AntigravityCustomThemeInstaller.exe`)**:
  - Refreshed Antigravity-styled UI with compact repository links, Settings-only update check, and an `Update` chip in the header when a newer release exists.
  - Fixed the Windows 11 taskbar / running-window icon (`with_taskbar_icon`, Win32 `GCLP_HICON` / `WM_SETICON`, standard BMP+PNG `app.ico`).
  - Added persistent installer preferences (`dark`/`light` theme and `ru`/`en` language in `~/.gemini/config/installer_settings.json`).
  - Fixed installed version detection and stamping for both Electron (`AG_THEME_VER`) and Rust (`addon.json`).
  - Replaced `taskkill` with surgical Win32 path-verified process termination so installing/updating closes only the selected `Antigravity.exe` and/or `antigravity-rust.exe` (and never touches Discord or unrelated apps).

### Русский
- **Добавлено — Статистика аккаунта в Настройки → Аккаунт**:
  - Вверху вкладки **Настройки → Аккаунт** (над разделом **Общие**) добавлена панель реальной статистики из локальных баз Antigravity (`conversations/*.db` + `conversation_summaries.db`): `Сессии`, `Сообщения`, `Всего токенов`, `Цена по API` в долларах по официальным тарифам, `Активных дней`, `Серия`, `Пиковый час` и `Любимая модель`.
  - Вкладки **Обзор / Модели / Недавние**, фильтры **Всё / 30д / 7д**, логарифмическая тепловая карта за 20 недель с непрозрачным тултипом под тему и кнопка **Обновить** с анимацией и статусом.
  - Возможность скрывать модели с прошлых аккаунтов для текущего email (`×` во вкладке **Модели** с кнопкой восстановления) и объединение дублей `Gemini 4` ↔ `Gemini` (`Gemini 4 Neon` → `Gemini Neon` и др.).
  - Оптимизировано с помощью инкрементального кэша на диске (`stats_cache_v1.json`) с учётом живых SQLite `-wal` журналов, ленивых импортов и мгновенного отображения из `localStorage` с фоновым обновлением. Работает в обычном Antigravity (Electron) и **[Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)**.
- **Исправлено — Оркестратор и кастомные модели**:
  - Кастомные/виртуальные модели снова корректно отображаются в списке выбора моделей `Orchestrator` (прямой поиск по `[data-testid="orchestrator-picker-row"]` и нормализация ключей базовых моделей).
  - Кнопка выбора модели под полем ввода и строка `Orchestrator` в главном меню теперь показывают выбранную кастомную модель вместо базовой.
  - Исправлена синхронизация слайдера `Рассуждение`: смена эффорта сразу обновляет и сохраняет уровень именно для активной кастомной модели Оркестратора.
- **Добавлено — 5 уровней эффорта и поддержка API-ключа Google AI Studio**:
  - Добавлен отдельный уровень `Minimal` (`Мин.`) ниже `Low` (полная шкала: `Minimal`, `Low`, `Medium`, `High`, `Extra High`).
  - Добавлена поддержка моделей `Helium` и моделей по API-ключу Google AI Studio с автоопределением доступных уровней из React Fiber.
- **Добавлено и исправлено — Расширенный перевод Antigravity**:
  - Добавлен перевод экрана входа в аккаунт / онбординга, баннеров ошибок и проверки (`verification`) над полем ввода промта и экрана выбора плана (`Select plan`).
  - Исправлен случайный автоперевод названий моделей с точкой в версии (`Claude Opus 5.5`, `Claude Sonnet 5.5`) с автоматической очисткой кэша.
- **Улучшено и исправлено — Обновлённый GUI патчера (`AntigravityCustomThemeInstaller.exe`)**:
  - Обновлённый интерфейс в стиле Antigravity с компактными ссылками на репозитории и проверкой обновлений только в настройках.
  - Исправлена иконка в панели задач Windows 11 (`with_taskbar_icon`, `GCLP_HICON` / `WM_SETICON`, стандартный BMP+PNG `app.ico`).
  - Добавлено сохранение темы и языка самого установщика (`~/.gemini/config/installer_settings.json`).
  - Исправлен точный показ и запись установленной версии (`v2.1.5`) для обоих клиентов (Electron и Rust).
  - Заменён `taskkill` на точное Win32-закрытие по имени и пути процесса: закрывается только выбранный `Antigravity.exe` и/или `antigravity-rust.exe` (Discord и другие приложения больше не затрагиваются).

---

## [v2.1.0] - 2026-12-12

### English
- **New — Antigravity-Styled GUI Installer (`AntigravityCustomThemeInstaller.exe`)**:
  - Replaced the console-only prompt with a sleek native dark GUI window styled after Google Antigravity (`RU` / `EN` language switch, live log, and confirmation dialogs).
  - Toggle target editions (**Official Antigravity (Electron)** and **[Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)**) independently.
  - Manual path selection (**Browse...**) for `app.asar` / `Antigravity.exe` / install folder and `rust-addons` / `antigravity-rust.exe` when not in default locations.
  - One-click **Uninstall / Remove** per edition or everywhere (restores `app.asar.backup` or strips hooks with SHA-256 recalculation cleanly; removes `rust-addons/custom-theme`; preserves user model names & translation cache by default).
  - Direct clickable repository links for `Rodion224/Antigravity-Custom-Theme` and `Cheburektt/antigravity-rust`.
  - Full headless CLI compatibility retained when invoked with flags (`--all`, `--electron`, `--rust`, `--restore`, `--uninstall`, `--yes`).

### Русский
- **Добавлено — Полноценное GUI-окно установщика в стиле Antigravity (`AntigravityCustomThemeInstaller.exe`)**:
  - Вместо консольного меню теперь открывается современное тёмное окно в стиле Antigravity (с переключателем языка `RU` / `EN`, живым логом и подтверждением закрытия `Antigravity.exe`).
  - Независимый выбор целевых версий: **Обычный Antigravity (Electron)** и **[Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)**.
  - Ручной выбор пути (**«Обзор...»**) до `app.asar` / `Antigravity.exe` / папки установки и до `rust-addons` / `antigravity-rust.exe`, если клиент установлен нестандартно.
  - Кнопка **«Удалить»** (для каждого клиента отдельно или сразу везде): откатывает `app.asar` из бэкапа или аккуратно вырезает хуки с пересчётом SHA-256, удаляет аддон из `rust-addons`, не трогая пользовательские `model_names.json` и `auto_i18n_cache.json`.
  - Две кликабельные ссылки на репозитории: `Rodion224/Antigravity-Custom-Theme` и `Cheburektt/antigravity-rust`.
  - При передаче CLI-флагов (`--all`, `--electron`, `--rust`, `--restore`, `--uninstall`, `--yes`) сохраняется консольный режим.

---

## [v2.0.1] - 2026-12-12

### English
- **Fix — Keep Model Menu Open When Selecting Effort**:
  - Selecting an Effort level (`Low`, `Medium`, `High`, `Extra High`) on the left vertical `#ag-effort-card` slider now updates Antigravity's active model / Orchestrator planner directly via unwrapped React state callbacks with protected focus so the Model dropdown stays open for rapid adjustments.
- **New — Translate `"Open IDE"` & Extended UI Dictionary (All 10 Languages)**:
  - Added synchronous 0ms translations for top bar actions (`Open IDE`, `Open Antigravity IDE`, `Open in Antigravity IDE`), plan/upgrade banners (`Google AI Pro · Trial`, `Start paid Pro for Argon & Neon`, `Higher limits on AI Pro / Ultra`, `Upgrade for access`), Best of N / Orchestrator labels, Review/Turbo descriptions, and Settings controls (`Application`, `Browser`, `Shortcuts`, `General`).
  - Expanded `translateUiString` dynamic matchers and `isInsideUiChrome` coverage for header toolbar elements and `aria-label` strings.
- **Fix — Zero-Flash Translation Startup & Tab Switching (Electron + `Cheburektt/antigravity-rust`)**:
  - Removed the `350ms` Electron preload script delay so `custom_theme.js` attaches synchronously at `DOMContentLoaded`.
  - Pre-injected `window.__AG_INITIAL_I18N_CACHE__` (`auto_i18n_cache.json`) alongside `window.__AG_INITIAL_MODEL_NAMES__` in Electron's main & preload hooks (matching `theme-sidecar.exe`).
  - Added pre-paint `<style id="ag-pre-cloak">` synchronization on non-English launches (with a `180ms` fail-safe timer) across both Electron preload and `antigravity-rust/custom-theme/preload.js`.
  - Updated `MutationObserver` attribute handlers (`data-state`, `style`, `hidden`, `aria-hidden`, `open`) to translate revealed panels immediately without waiting for deferred timers.

### Русский
- **Исправление — Панель выбора модели больше не закрывается при выборе Effort**:
  - Переключение уровня рассуждения (`Low`, `Medium`, `High`, `Extra High`) на вертикальном слайдере `#ag-effort-card` обновляет выбранную модель и планировщик Orchestrator напрямую без закрытия выпадающего списка моделей.
- **Добавлено — Перевод кнопки `Open IDE` и недостающих элементов интерфейса (все 10 языков)**:
  - Добавлен мгновенный (0мс) синхронный перевод кнопок `Open IDE`, `Open Antigravity IDE`, `Open in Antigravity IDE`, плашек тарифа/пробной версии (`Google AI Pro · Trial`, `Start paid Pro for Argon & Neon`, `Upgrade for access`, `Higher limits on AI Pro / Ultra`), режимов (`Turbo`, `Request Review`), а также разделов `Application`, `Browser`, `Shortcuts` и `General`.
- **Исправление — Убрано мерцание оригинального текста до перевода (Electron + `Cheburektt/antigravity-rust`)**:
  - Убрана задержка `350ms` при инъекции скрипта в Electron (`patch_antigravity.py`).
  - Кэш переводов `auto_i18n_cache.json` (`__AG_INITIAL_I18N_CACHE__`) теперь передаётся до первого рендера в Electron (наряду с `theme-sidecar.exe`).
  - Добавлено кратковременное pre-paint скрытие (до 180мс fail-safe) при запуске на неанглийском языке в preload-скриптах Electron и [`Cheburektt/antigravity-rust`](https://github.com/Cheburektt/antigravity-rust), чтобы пользователь сразу видел переведённый интерфейс.
  - Вкладки настроек и открывающиеся панели переводятся синхронно в момент смены атрибутов без ожидания таймера.

---

## [v2.0.0] - 2026-12-12

- Initial public release with single-file Windows installer `AntigravityCustomThemeInstaller.exe` (`--all`, `--electron`, `--rust`, `--restore`), full customization suite, virtual/custom models, 10-language UI localization + custom fonts, completion sounds, and Claude-style bulk ZIP chat & project exporter.
