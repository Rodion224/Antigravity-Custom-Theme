# Changelog / История изменений

**Original Author / Оригинальный автор**: **Rodion224** (`Copyright (C) 2026 Rodion224`)  
**License**: GNU General Public License v3.0 ([LICENSE](LICENSE) · [NOTICE](NOTICE))  
**Supported Clients**:
- **Official Google Antigravity (Electron)**
- **[Cheburektt/antigravity-rust](https://github.com/Cheburektt/antigravity-rust)** (`https://github.com/Cheburektt/antigravity-rust`)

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
