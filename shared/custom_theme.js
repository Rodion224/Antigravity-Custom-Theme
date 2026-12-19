/**
 * Antigravity Custom Theme, Custom Model Names, Custom Icons & Bulk Exporter UI
 * Copyright (C) 2026 Rodion224
 * SPDX-License-Identifier: GPL-3.0-or-later
 * External script loaded from ~/.gemini/config/theme/custom_theme.js
 * - Leaves chat composer & native Antigravity UI 100% untouched.
 * - Injects native-styled "Model Names" section inside Settings -> Appearance
 *   with custom text names AND custom clickable icons per model.
 * - Persists names & icons to ~/.gemini/config/theme/model_names.json via IPC bridge.
 * - Zero-flash instant replacement (0ms microtask in MutationObserver).
 * - Dynamic color usage rings (green / yellow / orange / red) in Usage & Settings -> Models.
 */
(function () {
  'use strict';

  if (window !== window.top) return;
  if (typeof location === 'object' && location.protocol !== 'https:' && location.protocol !== 'http:') return;
  if (window.__AG_CUSTOM_THEME_LOADED__) return;
  window.__AG_CUSTOM_THEME_LOADED__ = true;

  const STORAGE_KEY = 'ag_custom_model_names_v1';
  const ICONS_KEY = '__icons__';
  const LANG_KEY = '__language__';
  const CUSTOM_MODELS_KEY = '__custom_models__';
  const MODEL_ORDER_KEY = '__model_order__';
  const ACTIVE_CM_KEY = '__active_custom_model__';
  const ACTIVE_ORCH_CM_KEY = '__active_orch_custom_model__';
  const BASE_EFFORTS_KEY = '__base_efforts__';
  const SOUND_SETTINGS_KEY = '__completion_sound__';
  const DISCOVERED_MODELS_KEY = '__discovered_models__';
  const LIVE_CATALOG_KEYS_KEY = '__live_catalog_keys__';
  const CHAT_CM_KEY = '__chat_custom_models__';
  const CUSTOM_FONT_KEY = '__custom_font__';
  const STATS_ACCOUNT_KEY = '__statsCurrentAccount__';
  const STATS_EXCLUDED_KEY = '__statsExcludedModels__';
  const SOUND_PRESETS = ['codex', 'glass', 'pop', 'chord', 'custom'];
  const DEFAULT_SOUND_SETTINGS = {
    enabled: true,
    onlyWhenUnfocused: false,
    preset: 'codex',
    volume: 0.65,
    customDataUrl: '',
    customName: '',
  };

  const LANGUAGES = [
    { code: 'en', label: 'English' },
    { code: 'ru', label: 'Русский' },
    { code: 'de', label: 'Deutsch' },
    { code: 'fr', label: 'Français' },
    { code: 'es', label: 'Español' },
    { code: 'pt', label: 'Português' },
    { code: 'zh', label: '中文' },
    { code: 'ja', label: '日本語' },
    { code: 'ko', label: '한국어' },
    { code: 'ar', label: 'العربية' },
  ];

  const CUSTOM_FONTS = [
    { id: 'default', label: 'Default (Antigravity)', badge: '', google: [], kind: 'sans', family: '' },
    { id: 'ibm-plex-sans', label: 'IBM Plex Sans', badge: 'Codex', google: ['IBM+Plex+Sans:wght@400;500;600;700'], kind: 'sans', family: '"IBM Plex Sans"' },
    { id: 'jetbrains-mono', label: 'JetBrains Mono', badge: 'Claude Code', google: ['JetBrains+Mono:wght@400;500;600;700'], kind: 'mono', family: '"JetBrains Mono"' },
    { id: 'source-serif-4', label: 'Source Serif 4', badge: 'Claude', google: ['Source+Serif+4:wght@400;500;600;700'], kind: 'serif', family: '"Source Serif 4"' },
    { id: 'geist', label: 'Geist', badge: 'Codex / Vercel', google: ['Geist:wght@400;500;600;700', 'Golos+Text:wght@400;500;600;700'], kind: 'sans', family: '"Geist", "Golos Text"' },
    { id: 'golos-text', label: 'Golos Text', badge: 'Clean UI', google: ['Golos+Text:wght@400;500;600;700'], kind: 'sans', family: '"Golos Text"' },
    { id: 'onest', label: 'Onest', badge: 'Modern', google: ['Onest:wght@400;500;600;700'], kind: 'sans', family: '"Onest"' },
    { id: 'manrope', label: 'Manrope', badge: 'Geometric', google: ['Manrope:wght@400;500;600;700'], kind: 'sans', family: '"Manrope"' },
    { id: 'rubik', label: 'Rubik', badge: 'Soft', google: ['Rubik:wght@400;500;600;700'], kind: 'sans', family: '"Rubik"' },
    { id: 'nunito-sans', label: 'Nunito Sans', badge: 'Humanist', google: ['Nunito+Sans:wght@400;500;600;700'], kind: 'sans', family: '"Nunito Sans"' },
    { id: 'montserrat', label: 'Montserrat', badge: 'Expressive', google: ['Montserrat:wght@400;500;600;700'], kind: 'sans', family: '"Montserrat"' },
    { id: 'noto-sans', label: 'Noto Sans', badge: '10-Lang', google: ['Noto+Sans:wght@400;500;600;700'], kind: 'sans', family: '"Noto Sans"' },
    { id: 'ibm-plex-serif', label: 'IBM Plex Serif', badge: 'Editorial', google: ['IBM+Plex+Serif:wght@400;500;600;700'], kind: 'serif', family: '"IBM Plex Serif"' },
    { id: 'ibm-plex-mono', label: 'IBM Plex Mono', badge: 'Codex Mono', google: ['IBM+Plex+Mono:wght@400;500;600;700'], kind: 'mono', family: '"IBM Plex Mono"' },
    { id: 'fira-code', label: 'Fira Code', badge: 'Dev Mono', google: ['Fira+Code:wght@400;500;600;700'], kind: 'mono', family: '"Fira Code"' },
    { id: 'roboto-mono', label: 'Roboto Mono', badge: 'Mono', google: ['Roboto+Mono:wght@400;500;600;700'], kind: 'mono', family: '"Roboto Mono"' },
    { id: 'system-ui', label: 'System UI', badge: 'Native OS', google: [], kind: 'sans', family: '-apple-system, BlinkMacSystemFont, "Segoe UI Variable", "Segoe UI", system-ui' },
  ];

  const LANG_INDEX = { ru: 0, de: 1, fr: 2, es: 3, pt: 4, zh: 5, ja: 6, ko: 7, ar: 8 };

  // [ru, de, fr, es, pt, zh, ja, ko, ar]
  const UI_TRANSLATIONS = {
    // Top bar / window menu
    'Workspace': ['Рабочая область', 'Arbeitsbereich', 'Espace de travail', 'Espacio de trabajo', 'Espaço de trabalho', '工作区', 'ワークスペース', '작업 공간', 'مساحة العمل'],
    'View': ['Вид', 'Ansicht', 'Affichage', 'Ver', 'Visualizar', '视图', '表示', '보기', 'عرض'],
    'Window': ['Окно', 'Fenster', 'Fenêtre', 'Ventana', 'Janela', '窗口', 'ウィンドウ', '창', 'نافذة'],
    'File': ['Файл', 'Datei', 'Fichier', 'Archivo', 'Arquivo', '文件', 'ファイル', '파일', 'ملف'],
    'Edit': ['Правка', 'Bearbeiten', 'Édition', 'Editar', 'Editar', '编辑', '編集', '편집', 'تحرير'],
    'Help': ['Справка', 'Hilfe', 'Aide', 'Ayuda', 'Ajuda', '帮助', 'ヘルプ', '도움말', 'مساعدة'],
    'Restart to Update': ['Перезапустить для обновления', 'Zum Aktualisieren neu starten', 'Redémarrer pour mettre à jour', 'Reiniciar para actualizar', 'Reiniciar para atualizar', '重启以更新', '再起動して更新', '업데이트하려면 다시 시작', 'إعادة التشغيل للتحديث'],
    'Restart to Update →': ['Перезапустить для обновления →', 'Zum Aktualisieren neu starten →', 'Redémarrer pour mettre à jour →', 'Reiniciar para actualizar →', 'Reiniciar para atualizar →', '重启以更新 →', '再起動して更新 →', '업데이트하려면 다시 시작 →', 'إعادة التشغيل للتحديث →'],
    'Update Available': ['Доступно обновление', 'Update verfügbar', 'Mise à jour disponible', 'Actualización disponible', 'Atualização disponível', '有可用更新', 'アップデートがあります', '업데이트 사용 가능', 'تحديث متاح'],

    // Left sidebar
    'New Conversation': ['Новый чат', 'Neue Unterhaltung', 'Nouvelle conversation', 'Nueva conversación', 'Nova conversa', '新对话', '新しい会話', '새 대화', 'محادثة جديدة'],
    'Automations': ['Автоматизации', 'Automatisierungen', 'Automatisations', 'Automatizaciones', 'Automações', '自动化', 'オートメーション', '자동화', 'الأتمتة'],
    'Plugins': ['Плагины', 'Plugins', 'Extensions', 'Complementos', 'Plugins', '插件', 'プラグイン', '플러그인', 'الإضافات'],
    'Unread': ['Непрочитанные', 'Ungelesen', 'Non lus', 'No leídos', 'Não lidas', '未读', '未読', '읽지 않음', 'غير مقروءة'],
    'Idle': ['Неактивные', 'Inaktiv', 'Inactif', 'Inactivas', 'Inativas', '空闲', '待機中', '유휴', 'خامل'],
    'Running': ['Выполняется', 'Läuft', 'En cours', 'En ejecución', 'Em execução', '运行中', '実行中', '실행 중', 'قيد التشغيل'],
    'Pinned': ['Закреплённые', 'Angeheftet', 'Épinglés', 'Fijados', 'Fixados', '已置顶', 'ピン留め', '고정됨', 'مثبّت'],
    'Starred': ['Избранные', 'Markiert', 'Favoris', 'Destacados', 'Favoritos', '已加星标', 'スター付き', '별표 표시됨', 'مميز بنجمة'],
    'Archived': ['Архив', 'Archiviert', 'Archivés', 'Archivados', 'Arquivados', '已归档', 'アーカイブ済み', '보관됨', 'مؤرشف'],
    'Recent': ['Недавние', 'Zuletzt', 'Récents', 'Recientes', 'Recentes', '最近', '最近', '최근', 'الأخيرة'],
    'Conversations': ['Чаты', 'Unterhaltungen', 'Conversations', 'Conversaciones', 'Conversas', '对话', '会話', '대화', 'المحادثات'],
    'Inbox': ['Входящие', 'Posteingang', 'Boîte de réception', 'Bandeja de entrada', 'Caixa de entrada', '收件箱', '受信トレイ', '받은 편지함', 'البريد الوارد'],
    'Projects': ['Проекты', 'Projekte', 'Projets', 'Proyectos', 'Projetos', '项目', 'プロジェクト', '프로젝트', 'المشاريع'],
    'Settings': ['Настройки', 'Einstellungen', 'Paramètres', 'Configuración', 'Configurações', '设置', '設定', '설정', 'الإعدادات'],
    'Search': ['Поиск', 'Suchen', 'Rechercher', 'Buscar', 'Pesquisar', '搜索', '検索', '검색', 'بحث'],
    'Filter': ['Фильтр', 'Filter', 'Filtrer', 'Filtrar', 'Filtrar', '筛选', 'フィルター', '필터', 'تصفية'],
    'All': ['Все', 'Alle', 'Tous', 'Todos', 'Todos', '全部', 'すべて', '전체', 'الكل'],
    'Active': ['Активные', 'Aktiv', 'Actif', 'Activos', 'Ativos', '活跃', 'アクティブ', '활성', 'نشط'],
    'Completed': ['Завершённые', 'Abgeschlossen', 'Terminés', 'Completados', 'Concluídos', '已完成', '完了', '완료됨', 'مكتمل'],
    'No conversations': ['Нет чатов', 'Keine Unterhaltungen', 'Aucune conversation', 'Sin conversaciones', 'Sem conversas', '暂无对话', '会話はありません', '대화가 없습니다', 'لا توجد محادثات'],

    // Composer & home
    'This Computer': ['Этот компьютер', 'Dieser Computer', 'Cet ordinateur', 'Este equipo', 'Este computador', '此电脑', 'このコンピューター', '이 컴퓨터', 'هذا الكمبيوتر'],
    'No Project': ['Без проекта', 'Kein Projekt', 'Aucun projet', 'Sin proyecto', 'Sem projeto', '无项目', 'プロジェクトなし', '프로젝트 없음', 'بلا مشروع'],
    'Select Project': ['Выбрать проект', 'Projekt auswählen', 'Sélectionner un projet', 'Seleccionar proyecto', 'Selecionar projeto', '选择项目', 'プロジェクトを選択', '프로젝트 선택', 'اختر مشروعًا'],
    'Open Project': ['Открыть проект', 'Projekt öffnen', 'Ouvrir un projet', 'Abrir proyecto', 'Abrir projeto', '打开项目', 'プロジェクトを開く', '프로젝트 열기', 'فتح مشروع'],
    'Open Folder': ['Открыть папку', 'Ordner öffnen', 'Ouvrir un dossier', 'Abrir carpeta', 'Abrir pasta', '打开文件夹', 'フォルダーを開く', '폴더 열기', 'فتح مجلد'],
    'Ask anything, @ to mention, / for actions': ['Спросите что угодно, @ для упоминания, / для действий', 'Frag alles, @ zum Erwähnen, / für Aktionen', 'Demandez tout, @ pour mentionner, / pour les actions', 'Pregunta lo que quieras, @ para mencionar, / para acciones', 'Pergunte qualquer coisa, @ para mencionar, / para ações', '随便问点什么，@ 提及，/ 执行操作', '何でも質問、@ でメンション、/ でアクション', '무엇이든 물어보세요, @로 멘션, /로 작업', 'اسأل أي شيء، @ للإشارة، / للإجراءات'],
    'Ask anything...': ['Спросите что угодно...', 'Frag alles...', 'Demandez n\'importe quoi...', 'Pregunta lo que quieras...', 'Pergunte qualquer coisa...', '随便问点什么...', '何でも聞いてください...', '무엇이든 물어보세요...', 'اسأل أي شيء...'],
    'What\'s next?': ['Что дальше?', 'Was kommt als Nächstes?', 'Et ensuite ?', '¿Qué sigue?', 'O que vem a seguir?', '接下来做什么？', '次は何をしますか？', '다음은 무엇인가요?', 'ما التالي؟'],

    // Modes & actions
    'Turbo': ['Турбо', 'Turbo', 'Turbo', 'Turbo', 'Turbo', '极速', 'ターボ', '터보', 'تيربو'],
    'Planning': ['Планирование', 'Planung', 'Planification', 'Planificación', 'Planejamento', '规划', 'プランニング', '계획', 'التخطيط'],
    'Fast': ['Быстрый', 'Schnell', 'Rapide', 'Rápido', 'Rápido', '快速', '高速', '빠름', 'سريع'],
    'Auto': ['Авто', 'Auto', 'Auto', 'Auto', 'Auto', '自动', '自動', '자동', 'تلقائي'],
    'Ask': ['Спросить', 'Fragen', 'Demander', 'Preguntar', 'Perguntar', '询问', '質問', '질문', 'اسأل'],
    'Agent': ['Агент', 'Agent', 'Agent', 'Agente', 'Agente', '智能体', 'エージェント', '에이전트', 'الوكيل'],
    'Chat': ['Чат', 'Chat', 'Chat', 'Chat', 'Chat', '聊天', 'チャット', '채팅', 'المحادثة'],
    'Code': ['Код', 'Code', 'Code', 'Código', 'Código', '代码', 'コード', '코드', 'الكود'],
    'Review': ['Проверка', 'Überprüfung', 'Revue', 'Revisión', 'Revisão', '审查', 'レビュー', '검토', 'مراجعة'],
    'Send': ['Отправить', 'Senden', 'Envoyer', 'Enviar', 'Enviar', '发送', '送信', '전송', 'إرسال'],
    'Stop': ['Остановить', 'Stoppen', 'Arrêter', 'Detener', 'Parar', '停止', '停止', '중지', 'إيقاف'],
    'Cancel': ['Отмена', 'Abbrechen', 'Annuler', 'Cancelar', 'Cancelar', '取消', 'キャンセル', '취소', 'إلغاء'],
    'Retry': ['Повторить', 'Wiederholen', 'Réessayer', 'Reintentar', 'Tentar novamente', '重试', '再試行', '다시 시도', 'إعادة المحاولة'],
    'Continue': ['Продолжить', 'Fortfahren', 'Continuer', 'Continuar', 'Continuar', '继续', '続行', '계속', 'متابعة'],
    'Proceed': ['Продолжить', 'Fortfahren', 'Poursuivre', 'Continuar', 'Prosseguir', '继续', '続行', '진행', 'متابعة'],
    'Approve': ['Одобрить', 'Genehmigen', 'Approuver', 'Aprobar', 'Aprovar', '批准', '承認', '승인', 'موافقة'],
    'Reject': ['Отклонить', 'Ablehnen', 'Rejeter', 'Rechazar', 'Rejeitar', '拒绝', '拒否', '거부', 'رفض'],
    'Allow': ['Разрешить', 'Erlauben', 'Autoriser', 'Permitir', 'Permitir', '允许', '許可', '허용', 'سماح'],
    'Deny': ['Запретить', 'Verweigern', 'Refuser', 'Denegar', 'Negar', '拒绝', '拒否', '거부', 'رفض'],
    'Accept': ['Принять', 'Akzeptieren', 'Accepter', 'Aceptar', 'Aceitar', '接受', '承認', '수락', 'قبول'],
    'Decline': ['Отклонить', 'Ablehnen', 'Refuser', 'Rechazar', 'Recusar', '拒绝', '辞退', '거절', 'رفض'],
    'Done': ['Готово', 'Fertig', 'Terminé', 'Listo', 'Concluído', '完成', '完了', '완료', 'تم'],
    'Close': ['Закрыть', 'Schließen', 'Fermer', 'Cerrar', 'Fechar', '关闭', '閉じる', '닫기', 'إغلاق'],
    'Save': ['Сохранить', 'Speichern', 'Enregistrer', 'Guardar', 'Salvar', '保存', '保存', '저장', 'حفظ'],
    'Reset': ['Сбросить', 'Zurücksetzen', 'Réinitialiser', 'Restablecer', 'Redefinir', '重置', 'リセット', '재설정', 'إعادة تعيين'],
    'Reset all': ['Сбросить всё', 'Alle zurücksetzen', 'Tout réinitialiser', 'Restablecer todo', 'Redefinir tudo', '全部重置', 'すべてリセット', '모두 재설정', 'إعادة تعيين الكل'],
    'Apply': ['Применить', 'Anwenden', 'Appliquer', 'Aplicar', 'Aplicar', '应用', '適用', '적용', 'تطبيق'],
    'Confirm': ['Подтвердить', 'Bestätigen', 'Confirmer', 'Confirmar', 'Confirmar', '确认', '確認', '확인', 'تأكيد'],
    'Back': ['Назад', 'Zurück', 'Retour', 'Atrás', 'Voltar', '返回', '戻る', '뒤로', 'رجوع'],
    'Next': ['Далее', 'Weiter', 'Suivant', 'Siguiente', 'Próximo', '下一步', '次へ', '다음', 'التالي'],
    'Skip': ['Пропустить', 'Überspringen', 'Ignorer', 'Omitir', 'Pular', '跳过', 'スキップ', '건너뛰기', 'تخطي'],
    'Add': ['Добавить', 'Hinzufügen', 'Ajouter', 'Añadir', 'Adicionar', '添加', '追加', '추가', 'إضافة'],
    'Remove': ['Удалить', 'Entfernen', 'Supprimer', 'Eliminar', 'Remover', '移除', '削除', '제거', 'إزالة'],
    'Delete': ['Удалить', 'Löschen', 'Supprimer', 'Eliminar', 'Excluir', '删除', '削除', '삭제', 'حذف'],
    'Rename': ['Переименовать', 'Umbenennen', 'Renommer', 'Renombrar', 'Renomear', '重命名', '名前を変更', '이름 바꾸기', 'إعادة التسمية'],
    'Duplicate': ['Дублировать', 'Duplizieren', 'Dupliquer', 'Duplicar', 'Duplicar', '复制', '複製', '복제', 'تكرار'],
    'Archive': ['В архив', 'Archivieren', 'Archiver', 'Archivar', 'Arquivar', '归档', 'アーカイブ', '보관', 'أرشفة'],
    'Unarchive': ['Из архива', 'Aus Archiv holen', 'Désarchiver', 'Desarchivar', 'Desarquivar', '取消归档', 'アーカイブ解除', '보관 해제', 'إلغاء الأرشفة'],
    'Pin': ['Закрепить', 'Anheften', 'Épingler', 'Fijar', 'Fixar', '置顶', 'ピン留め', '고정', 'تثبيت'],
    'Unpin': ['Открепить', 'Lösen', 'Désépingler', 'Desfijar', 'Desafixar', '取消置顶', 'ピン留め解除', '고정 해제', 'إلغاء التثبيت'],
    'Star': ['В избранное', 'Markieren', 'Ajouter aux favoris', 'Destacar', 'Favoritar', '加星标', 'スターを付ける', '별표 표시', 'تمييز بنجمة'],
    'Unstar': ['Убрать из избранного', 'Markierung entfernen', 'Retirer des favoris', 'Quitar destacado', 'Desfavoritar', '取消星标', 'スターを外す', '별표 해제', 'إزالة النجمة'],
    'Copy': ['Копировать', 'Kopieren', 'Copier', 'Copiar', 'Copiar', '复制', 'コピー', '복사', 'نسخ'],
    'Copied': ['Скопировано', 'Kopiert', 'Copié', 'Copiado', 'Copiado', '已复制', 'コピーしました', '복사됨', 'تم النسخ'],
    'Paste': ['Вставить', 'Einfügen', 'Coller', 'Pegar', 'Colar', '粘贴', '貼り付け', '붙여넣기', 'لصق'],
    'Clear': ['Очистить', 'Leeren', 'Effacer', 'Limpiar', 'Limpar', '清除', 'クリア', '지우기', 'مسح'],
    'Refresh': ['Обновить', 'Aktualisieren', 'Actualiser', 'Actualizar', 'Atualizar', '刷新', '更新', '새로고침', 'تحديث'],
    'Reload': ['Перезагрузить', 'Neu laden', 'Recharger', 'Recargar', 'Recarregar', '重新加载', '再読み込み', '다시 로드', 'إعادة التحميل'],
    'Share': ['Поделиться', 'Teilen', 'Partager', 'Compartir', 'Compartilhar', '分享', '共有', '공유', 'مشاركة'],
    'Export': ['Экспорт', 'Exportieren', 'Exporter', 'Exportar', 'Exportar', '导出', 'エクスポート', '내보내기', 'تصدير'],
    'Loading...': ['Загрузка...', 'Wird geladen...', 'Chargement...', 'Cargando...', 'Carregando...', '加载中...', '読み込み中...', '로딩 중...', 'جارٍ التحميل...'],
    'Thinking...': ['Думает...', 'Denkt nach...', 'Réflexion...', 'Pensando...', 'Pensando...', '思考中...', '思考中...', '생각 중...', 'جارٍ التفكير...'],
    'Working...': ['Работает...', 'Arbeitet...', 'En cours...', 'Trabajando...', 'Trabalhando...', '处理中...', '処理中...', '작업 중...', 'جارٍ العمل...'],
    'Files': ['Файлы', 'Dateien', 'Fichiers', 'Archivos', 'Arquivos', '文件', 'ファイル', '파일', 'الملفات'],
    'Terminal': ['Терминал', 'Terminal', 'Terminal', 'Terminal', 'Terminal', '终端', 'ターミナル', '터미널', 'الطرفية'],
    'Changes': ['Изменения', 'Änderungen', 'Modifications', 'Cambios', 'Alterações', '更改', '変更', '변경 사항', 'التغييرات'],
    'Artifacts': ['Артефакты', 'Artefakte', 'Artefacts', 'Artefactos', 'Artefatos', '产物', 'アーティファクト', '아티팩트', 'المخرجات'],
    'Tasks': ['Задачи', 'Aufgaben', 'Tâches', 'Tareas', 'Tarefas', '任务', 'タスク', '작업', 'المهام'],
    'Steps': ['Шаги', 'Schritte', 'Étapes', 'Pasos', 'Etapas', '步骤', 'ステップ', '단계', 'الخطوات'],

    // Model dropdown & Usage
    'Model': ['Модель', 'Modell', 'Modèle', 'Modelo', 'Modelo', '模型', 'モデル', '모델', 'النموذج'],
    'Models': ['Модели', 'Modelle', 'Modèles', 'Modelos', 'Modelos', '模型', 'モデル', '모델', 'النماذج'],
    'New': ['Новое', 'Neu', 'Nouveau', 'Nuevo', 'Novo', '新', '新着', '신규', 'جديد'],
    'Click: change icon · Right-click: reset': [
      'Клик: сменить иконку · ПКМ: сбросить',
      'Klick: Symbol ändern · Rechtsklick: zurücksetzen',
      'Clic : changer d’icône · Clic droit : réinitialiser',
      'Clic: cambiar icono · Clic derecho: restablecer',
      'Clique: alterar ícone · Clique direito: redefinir',
      '点击：更换图标 · 右键：重置',
      'クリック: アイコン変更 · 右クリック: リセット',
      '클릭: 아이콘 변경 · 우클릭: 초기화',
      'نقر: تغيير الأيقونة · نقر يمين: إعادة تعيين',
    ],
    'For deep analysis and complex tasks': [
      'Для глубокого анализа и сложных задач',
      'Für tiefgehende Analysen und komplexe Aufgaben',
      'Pour une analyse approfondie et des tâches complexes',
      'Para análisis profundos y tareas complejas',
      'Para análises profundas e tarefas complexas',
      '适用于深度分析与复杂任务',
      '深い分析や複雑なタスク向け',
      '심층 분석 및 복잡한 작업용',
      'للتحليل العميق والمهام المعقدة',
    ],
    'Completion Sound': [
      'Звук завершения ответа',
      'Abschlusston',
      'Son de fin de réponse',
      'Sonido al completar',
      'Som de conclusão',
      '完成提示音',
      '完了通知音',
      '응답 완료 알림음',
      'صوت إشعار الإكمال',
    ],
    'Custom Font': [
      'Кастомный шрифт',
      'Benutzerdefinierte Schrift',
      'Police personnalisée',
      'Fuente personalizada',
      'Fonte personalizada',
      '自定义字体',
      'カスタムフォント',
      '사용자 지정 글꼴',
      'الخط المخصص',
    ],
    'Default (Antigravity)': [
      'По умолчанию (Antigravity)',
      'Standard (Antigravity)',
      'Par défaut (Antigravity)',
      'Predeterminada (Antigravity)',
      'Padrão (Antigravity)',
      '默认 (Antigravity)',
      'デフォルト (Antigravity)',
      '기본값 (Antigravity)',
      'الافتراضي (Antigravity)',
    ],
    'Play a gentle chime when the agent finishes responding': [
      'Воспроизводить мягкий звук, когда агент закончил ответ',
      'Einen sanften Ton abspielen, wenn der Agent fertig ist',
      'Jouer un son doux lorsque l’agent a terminé sa réponse',
      'Reproducir un tono suave cuando el agente termine',
      'Reproduzir um som suave quando o agente terminar',
      '智能体完成回复时播放轻柔提示音',
      'エージェントの応答完了時に通知音を鳴らします',
      '에이전트가 응답을 마치면 부드러운 알림음을 재생합니다',
      'تشغيل نغمة لطيفة عند انتهاء الوكيل من الرد',
    ],
    'Enable sound': [
      'Включить звук',
      'Ton aktivieren',
      'Activer le son',
      'Activar sonido',
      'Ativar som',
      '启用提示音',
      'サウンドを有効にする',
      '알림음 사용',
      'تفعيل الصوت',
    ],
    'Only when window is unfocused': [
      'Только когда окно не в фокусе',
      'Nur wenn Fenster im Hintergrund',
      'Seulement en arrière-plan',
      'Solo cuando la ventana no está enfocada',
      'Apenas quando a janela está em segundo plano',
      '仅在窗口未聚焦时播放',
      'ウィンドウが非アクティブの時のみ',
      '창이 비활성 상태일 때만 재생',
      'فقط عندما لا تكون النافذة مركزة',
    ],
    'Sound preset': [
      'Звук уведомления',
      'Klang-Preset',
      'Son prédéfini',
      'Tono de notificación',
      'Som de notificação',
      '提示音预设',
      'サウンドプリセット',
      '알림음 프리셋',
      'نغمة الإشعار',
    ],
    'Volume': [
      'Громкость',
      'Lautstärke',
      'Volume',
      'Volumen',
      'Volume',
      '音量',
      '音量',
      '볼륨',
      'مستوى الصوت',
    ],
    'Test': [
      'Тест',
      'Testen',
      'Tester',
      'Probar',
      'Testar',
      '试听',
      'テスト',
      '테스트',
      'تجربة',
    ],
    'Custom audio': [
      'Свой звук',
      'Eigener Ton',
      'Audio personnalisé',
      'Audio personalizado',
      'Áudio personalizado',
      '自定义音频',
      'カスタム音声',
      '사용자 지정 오디오',
      'صوت مخصص',
    ],
    'Upload audio': [
      'Загрузить аудио',
      'Audio hochladen',
      'Importer audio',
      'Subir audio',
      'Enviar áudio',
      '上传音频',
      '音声を選択',
      '오디오 업로드',
      'رفع ملف صوتي',
    ],
    'View Usage': ['Использование', 'Nutzung anzeigen', 'Voir l\'utilisation', 'Ver uso', 'Ver uso', '查看用量', '使用状況を表示', '사용량 보기', 'عرض الاستخدام'],
    'Usage': ['Использование', 'Nutzung', 'Utilisation', 'Uso', 'Uso', '用量', '使用状況', '사용량', 'الاستخدام'],
    'Gemini Models': ['Модели Gemini', 'Gemini-Modelle', 'Modèles Gemini', 'Modelos Gemini', 'Modelos Gemini', 'Gemini 模型', 'Gemini モデル', 'Gemini 모델', 'نماذج Gemini'],
    'Claude and GPT models': ['Модели Claude и GPT', 'Claude- und GPT-Modelle', 'Modèles Claude et GPT', 'Modelos Claude y GPT', 'Modelos Claude e GPT', 'Claude 和 GPT 模型', 'Claude・GPT モデル', 'Claude 및 GPT 모델', 'نماذج Claude وGPT'],
    'Weekly limit': ['Недельный лимит', 'Wöchentliches Limit', 'Limite hebdomadaire', 'Límite semanal', 'Limite semanal', '每周限额', '週間上限', '주간 한도', 'الحد الأسبوعي'],
    '5h limit': ['Лимит за 5 ч', '5-Std.-Limit', 'Limite 5 h', 'Límite de 5 h', 'Limite de 5 h', '5小时限额', '5時間上限', '5시간 한도', 'حد 5 ساعات'],
    'Daily limit': ['Дневной лимит', 'Tägliches Limit', 'Limite quotidienne', 'Límite diario', 'Limite diário', '每日限额', '日間上限', '일일 한도', 'الحد اليومي'],
    'Monthly limit': ['Месячный лимит', 'Monatliches Limit', 'Limite mensuelle', 'Límite mensual', 'Limite mensal', '每月限额', '月間上限', '월간 한도', 'الحد الشهري'],
    'Upgrade to AI Ultra': ['Перейти на AI Ultra', 'Auf AI Ultra upgraden', 'Passer à AI Ultra', 'Mejorar a AI Ultra', 'Atualizar para AI Ultra', '升级到 AI Ultra', 'AI Ultra にアップグレード', 'AI Ultra로 업그레이드', 'الترقية إلى AI Ultra'],
    'Upgrade': ['Улучшить', 'Upgraden', 'Mettre à niveau', 'Mejorar', 'Atualizar', '升级', 'アップグレード', '업그레이드', 'ترقية'],
    'Higher limits on AI Ultra': ['Больше лимитов в AI Ultra', 'Höhere Limits mit AI Ultra', 'Limites plus élevées sur AI Ultra', 'Límites más altos en AI Ultra', 'Limites maiores no AI Ultra', 'AI Ultra 享有更高限额', 'AI Ultra で上限を拡大', 'AI Ultra에서 더 높은 한도', 'حدود أعلى مع AI Ultra'],
    'Offloads routine steps to a faster executor. Same quality, fewer tokens used.': ['Передаёт рутинные шаги более быстрому исполнителю. То же качество, меньше токенов.', 'Lagert Routineschritte an einen schnelleren Executor aus. Gleiche Qualität, weniger Token.', 'Délègue les étapes routinières à un exécuteur plus rapide. Même qualité, moins de jetons.', 'Delega los pasos rutinarios a un ejecutor más rápido. Misma calidad, menos tokens.', 'Delega etapas rotineiras a um executor mais rápido. Mesma qualidade, menos tokens.', '将常规步骤交给更快的执行器处理。质量相同，消耗更少 Token。', '定型ステップを高速な実行エンジンに委任します。品質はそのまま、トークン消費を削減。', '반복 작업을 더 빠른 실행기로 넘깁니다. 동일한 품질, 더 적은 토큰 사용.', 'يُحيل الخطوات الروتينية إلى منفّذ أسرع. نفس الجودة مع استهلاك أقل للرموز.'],
    'Low': ['Низкий', 'Niedrig', 'Faible', 'Bajo', 'Baixo', '低', '低', '낮음', 'منخفض'],
    'Medium': ['Средний', 'Mittel', 'Moyen', 'Medio', 'Médio', '中', '中', '보통', 'متوسط'],
    'High': ['Высокий', 'Hoch', 'Élevé', 'Alto', 'Alto', '高', '高', '높음', 'مرتفع'],
    'Extra High': ['Сверхвысокий', 'Sehr hoch', 'Très élevé', 'Muy alto', 'Muito alto', '极高', '最高', '매우 높음', 'مرتفع جدًا'],
    'Extra': ['Макс.', 'Extra', 'Extra', 'Extra', 'Extra', '极高', '最大', '최대', 'فائق'],
    'Min': ['Мин.', 'Min', 'Min', 'Mín', 'Mín', '极简', '最小', '최소', 'أدنى'],
    'Effort': ['Рассуждение', 'Aufwand', 'Effort', 'Esfuerzo', 'Esforço', '推理深度', '推論レベル', '추론 강도', 'الجهد'],

    // Settings sidebar & tabs
    'Search settings': ['Поиск настроек', 'Einstellungen durchsuchen', 'Rechercher dans les paramètres', 'Buscar en configuración', 'Pesquisar configurações', '搜索设置', '設定を検索', '설정 검색', 'البحث في الإعدادات'],
    'General': ['Общие', 'Allgemein', 'Général', 'General', 'Geral', '常规', '一般', '일반', 'عام'],
    'Application': ['Приложение', 'Anwendung', 'Application', 'Aplicación', 'Aplicativo', '应用', 'アプリケーション', '애플리케이션', 'التطبيق'],
    'Appearance': ['Внешний вид', 'Erscheinungsbild', 'Apparence', 'Apariencia', 'Aparência', '外观', '外観', '외관', 'المظهر'],
    'Shortcuts': ['Горячие клавиши', 'Tastenkürzel', 'Raccourcis', 'Atajos', 'Atalhos', '快捷键', 'ショートカット', '단축키', 'الاختصارات'],
    'Notifications': ['Уведомления', 'Benachrichtigungen', 'Notifications', 'Notificaciones', 'Notificações', '通知', '通知', '알림', 'الإشعارات'],
    'Environment': ['Окружение', 'Umgebung', 'Environnement', 'Entorno', 'Ambiente', '环境', '環境', '환경', 'البيئة'],
    'Browser': ['Браузер', 'Browser', 'Navigateur', 'Navegador', 'Navegador', '浏览器', 'ブラウザ', '브라우저', 'المتصفح'],
    'Account': ['Аккаунт', 'Konto', 'Compte', 'Cuenta', 'Conta', '账户', 'アカウント', '계정', 'الحساب'],
    'Privacy': ['Конфиденциальность', 'Datenschutz', 'Confidentialité', 'Privacidad', 'Privacidade', '隐私', 'プライバシー', '개인정보 보호', 'الخصوصية'],
    'Security': ['Безопасность', 'Sicherheit', 'Sécurité', 'Seguridad', 'Segurança', '安全', 'セキュリティ', '보안', 'الأمان'],
    'Billing': ['Оплата', 'Abrechnung', 'Facturation', 'Facturación', 'Cobrança', '账单', '請求', '결제', 'الفوترة'],
    'Integrations': ['Интеграции', 'Integrationen', 'Intégrations', 'Integraciones', 'Integrações', '集成', '連携', '통합', 'التكاملات'],
    'Advanced': ['Расширенные', 'Erweitert', 'Avancé', 'Avanzado', 'Avançado', '高级', '詳細設定', '고급', 'متقدم'],
    'About': ['О программе', 'Über', 'À propos', 'Acerca de', 'Sobre', '关于', 'このアプリについて', '정보', 'حول'],
    'Sign out': ['Выйти', 'Abmelden', 'Se déconnecter', 'Cerrar sesión', 'Sair', '退出登录', 'サインアウト', '로그아웃', 'تسجيل الخروج'],
    'Log out': ['Выйти', 'Abmelden', 'Déconnexion', 'Cerrar sesión', 'Sair', '退出登录', 'ログアウト', '로그아웃', 'تسجيل الخروج'],
    'Sign in': ['Войти', 'Anmelden', 'Se connecter', 'Iniciar sesión', 'Entrar', '登录', 'サインイン', '로그인', 'تسجيل الدخول'],
    'Sign in with Google': ['Войти через Google', 'Mit Google anmelden', 'Se connecter avec Google', 'Iniciar sesión con Google', 'Entrar com o Google', '使用 Google 登录', 'Google でサインイン', 'Google로 로그인', 'تسجيل الدخول باستخدام Google'],
    'Continue with Google': ['Продолжить с Google', 'Mit Google fortfahren', 'Continuer avec Google', 'Continuar con Google', 'Continuar com o Google', '使用 Google 继续', 'Google で続行', 'Google로 계속하기', 'المتابعة باستخدام Google'],
    'Sign in to Antigravity': ['Войдите в Antigravity', 'Bei Antigravity anmelden', 'Connectez-vous à Antigravity', 'Inicia sesión en Antigravity', 'Entre no Antigravity', '登录 Antigravity', 'Antigravity にサインイン', 'Antigravity에 로그인', 'تسجيل الدخول إلى Antigravity'],
    'Welcome to Antigravity': ['Добро пожаловать в Antigravity', 'Willkommen bei Antigravity', 'Bienvenue sur Antigravity', 'Bienvenido a Antigravity', 'Bem-vindo ao Antigravity', '欢迎使用 Antigravity', 'Antigravity へようこそ', 'Antigravity에 오신 것을 환영합니다', 'مرحبًا بك في Antigravity'],
    'Sign in to continue': ['Войдите, чтобы продолжить', 'Anmelden, um fortzufahren', 'Connectez-vous pour continuer', 'Inicia sesión para continuar', 'Entre para continuar', '登录以继续', '続行するにはサインインしてください', '계속하려면 로그인하세요', 'سجّل الدخول للمتابعة'],
    'Waiting for sign in...': ['Ожидание входа...', 'Warte auf Anmeldung...', 'En attente de connexion...', 'Esperando inicio de sesión...', 'Aguardando login...', '正在等待登录...', 'サインインを待っています...', '로그인 대기 중...', 'في انتظار تسجيل الدخول...'],
    'Cancel sign in': ['Отменить вход', 'Anmeldung abbrechen', 'Annuler la connexion', 'Cancelar inicio de sesión', 'Cancelar login', '取消登录', 'サインインをキャンセル', '로그인 취소', 'إلغاء تسجيل الدخول'],
    'Sign in again': ['Войти снова', 'Erneut anmelden', 'Se reconnecter', 'Iniciar sesión de nuevo', 'Entrar novamente', '重新登录', '再サインイン', '다시 로그인', 'تسجيل الدخول مجددًا'],
    'Having trouble signing in?': ['Проблемы со входом?', 'Probleme bei der Anmeldung?', 'Des difficultés à vous connecter ?', '¿Problemas para iniciar sesión?', 'Problemas para entrar?', '登录遇到问题？', 'サインインでお困りですか？', '로그인에 문제가 있나요?', 'هل تواجه مشكلة في تسجيل الدخول؟'],
    'Open in browser': ['Открыть в браузере', 'Im Browser öffnen', 'Ouvrir dans le navigateur', 'Abrir en el navegador', 'Abrir no navegador', '在浏览器中打开', 'ブラウザーで開く', '브라우저에서 열기', 'فتح في المتصفح'],
    'Copy link': ['Скопировать ссылку', 'Link kopieren', 'Copier le lien', 'Copiar enlace', 'Copiar link', '复制链接', 'リンクをコピー', '링크 복사', 'نسخ الرابط'],
    'Use Google AI Studio API key': ['Использовать API-ключ Google AI Studio', 'Google AI Studio API-Schlüssel verwenden', 'Utiliser une clé API Google AI Studio', 'Usar clave API de Google AI Studio', 'Usar chave API do Google AI Studio', '使用 Google AI Studio API 密钥', 'Google AI Studio API キーを使用', 'Google AI Studio API 키 사용', 'استخدام مفتاح API من Google AI Studio'],
    'Verification required': ['Требуется проверка', 'Bestätigung erforderlich', 'Vérification requise', 'Verificación requerida', 'Verificação necessária', '需要验证', '確認が必要です', '인증 필요', 'مطلوب التحقق'],
    'Verify your account': ['Подтвердите аккаунт', 'Konto bestätigen', 'Vérifiez votre compte', 'Verifica tu cuenta', 'Verifique sua conta', '验证您的账户', 'アカウントを確認してください', '계정을 인증하세요', 'تحقق من حسابك'],
    'Complete verification': ['Пройти проверку', 'Bestätigung abschließen', 'Terminer la vérification', 'Completar verificación', 'Concluir verificação', '完成验证', '確認を完了する', '인증 완료', 'إكمال التحقق'],
    'Verify': ['Пройти проверку', 'Bestätigen', 'Vérifier', 'Verificar', 'Verificar', '验证', '確認', '인증', 'تحقق'],
    'Verification': ['Проверка', 'Bestätigung', 'Vérification', 'Verificación', 'Verificação', '验证', '確認', '인증', 'التحقق'],
    'Retry': ['Повторить', 'Erneut versuchen', 'Réessayer', 'Reintentar', 'Tentar novamente', '重试', '再試行', '다시 시도', 'إعادة المحاولة'],
    'Try again': ['Попробовать снова', 'Erneut versuchen', 'Réessayer', 'Intentar de nuevo', 'Tentar novamente', '再试一次', 'もう一度試す', '다시 시도', 'حاول مرة أخرى'],
    'Dismiss': ['Закрыть', 'Schließen', 'Fermer', 'Descartar', 'Dispensar', '关闭', '閉じる', '닫기', 'إغلاق'],
    'Something went wrong': ['Что-то пошло не так', 'Etwas ist schiefgelaufen', 'Une erreur s\'est produite', 'Algo salió mal', 'Algo deu errado', '出了点问题', '問題が発生しました', '문제가 발생했습니다', 'حدث خطأ ما'],
    'An error occurred': ['Произошла ошибка', 'Ein Fehler ist aufgetreten', 'Une erreur est survenue', 'Ocurrió un error', 'Ocorreu um erro', '发生错误', 'エラーが発生しました', '오류가 발생했습니다', 'حدث خطأ'],
    'Quota exceeded': ['Квота исчерпана', 'Kontingent erschöpft', 'Quota dépassé', 'Cuota excedida', 'Cota excedida', '配额已用尽', 'クォータを超過しました', '할당량 초과', 'تم تجاوز الحصة'],
    'Rate limit reached': ['Достигнут лимит запросов', 'Anfragelimit erreicht', 'Limite de requêtes atteinte', 'Límite de solicitudes alcanzado', 'Limite de solicitações atingido', '已达速率限制', 'レート制限に達しました', '요청 한도 도달', 'تم الوصول إلى حد الطلبات'],
    'Model quota limit reached': ['Достигнут лимит квоты модели', 'Modellkontingent erreicht', 'Limite de quota du modèle atteinte', 'Límite de cuota del modelo alcanzado', 'Limite de cota do modelo atingido', '已达模型配额限制', 'モデルのクォータ制限に達しました', '모델 할당량 한도 도달', 'تم الوصول إلى حد حصة النموذج'],
    'Please verify your account to continue.': ['Пожалуйста, подтвердите аккаунт, чтобы продолжить.', 'Bitte bestätige dein Konto, um fortzufahren.', 'Veuillez vérifier votre compte pour continuer.', 'Por favor, verifica tu cuenta para continuar.', 'Verifique sua conta para continuar.', '请验证您的账户以继续。', '続行するにはアカウントを確認してください。', '계속하려면 계정을 인증하세요.', 'يرجى التحقق من حسابك للمتابعة.'],
    'Please complete verification to continue.': ['Пожалуйста, пройдите проверку, чтобы продолжить.', 'Bitte schließe die Bestätigung ab, um fortzufahren.', 'Veuillez terminer la vérification pour continuer.', 'Por favor, completa la verificación para continuar.', 'Conclua a verificação para continuar.', '请完成验证以继续。', '続行するには確認を完了してください。', '계속하려면 인증을 완료하세요.', 'يرجى إكمال التحقق للمتابعة.'],
    'Reconnect': ['Переподключить', 'Erneut verbinden', 'Reconnecter', 'Reconectar', 'Reconectar', '重新连接', '再接続', '다시 연결', 'إعادة الاتصال'],
    'Continue': ['Продолжить', 'Fortfahren', 'Continuer', 'Continuar', 'Continuar', '继续', '続行', '계속', 'متابعة'],
    'Select plan': ['Выбор плана', 'Plan auswählen', 'Sélectionner un forfait', 'Seleccionar plan', 'Selecionar plano', '选择方案', 'プランを選択', '요금제 선택', 'اختر الخطة'],
    'Your plans': ['Ваши планы', 'Deine Pläne', 'Vos forfaits', 'Tus planes', 'Seus planos', '您的方案', 'ご利用のプラン', '내 요금제', 'خططك'],
    'Higher usage limits, billed through Google One': ['Повышенные лимиты использования, оплата через Google One', 'Höhere Nutzungslimits, abgerechnet über Google One', 'Limites d\'utilisation plus élevées, facturé via Google One', 'Límites de uso más altos, facturado a través de Google One', 'Limites de uso mais altos, cobrado pelo Google One', '更高的使用额度，通过 Google One 计费', 'より高い利用上限、Google One 経由で請求', '더 높은 사용 한도, Google One을 통해 청구', 'حدود استخدام أعلى، تتم الفوترة عبر Google One'],
    'Other plan options': ['Другие варианты планов', 'Weitere Planoptionen', 'Autres options de forfait', 'Otras opciones de plan', 'Outras opções de plano', '其他方案选项', 'その他のプランオプション', '기타 요금제 옵션', 'خيارات الخطط الأخرى'],
    'I have a Gemini Enterprise plan or a Google Cloud project': ['У меня есть план Gemini Enterprise или проект Google Cloud', 'Ich habe einen Gemini Enterprise-Plan oder ein Google Cloud-Projekt', 'J\'ai un forfait Gemini Enterprise ou un projet Google Cloud', 'Tengo un plan Gemini Enterprise o un proyecto de Google Cloud', 'Tenho um plano Gemini Enterprise ou um projeto do Google Cloud', '我有 Gemini Enterprise 方案或 Google Cloud 项目', 'Gemini Enterprise プランまたは Google Cloud プロジェクトを持っています', 'Gemini Enterprise 요금제 또는 Google Cloud 프로젝트가 있습니다', 'لدي خطة Gemini Enterprise أو مشروع Google Cloud'],

    // Settings -> Appearance
    'Configure the agent\'s visual theme and display preferences.': ['Настройте тему оформления и параметры отображения агента.', 'Visuelles Design und Anzeigeeinstellungen des Agenten konfigurieren.', 'Configurez le thème visuel et les préférences d\'affichage de l\'agent.', 'Configura el tema visual y las preferencias de visualización del agente.', 'Configure o tema visual e as preferências de exibição do agente.', '配置智能体的视觉主题和显示偏好。', 'エージェントのビジュアルテーマと表示設定を構成します。', '에이전트의 시각적 테마와 표시 환경설정을 구성합니다.', 'اضبط السمة المرئية وتفضيلات العرض للوكيل.'],
    'Conversation steps': ['Шаги диалога', 'Gesprächsschritte', 'Étapes de conversation', 'Pasos de la conversación', 'Etapas da conversa', '对话步骤', '会話ステップ', '대화 단계', 'خطوات المحادثة'],
    'Choose how much detail is shown during a conversation.': ['Выберите, сколько подробностей показывать во время диалога.', 'Wähle aus, wie viele Details während einer Unterhaltung angezeigt werden.', 'Choisissez le niveau de détail affiché pendant une conversation.', 'Elige cuánto detalle se muestra durante una conversación.', 'Escolha quantos detalhes são exibidos durante uma conversa.', '选择对话期间显示的详细程度。', '会話中に表示する詳細度を選択します。', '대화 중 표시할 세부 정보 수준을 선택합니다.', 'اختر مقدار التفاصيل المعروضة أثناء المحادثة.'],
    'Default': ['По умолчанию', 'Standard', 'Par défaut', 'Predeterminado', 'Padrão', '默认', 'デフォルト', '기본값', 'افتراضي'],
    'Verbose': ['Подробно', 'Ausführlich', 'Détaillé', 'Detallado', 'Detalhado', '详细', '詳細', '자세히', 'مفصّل'],
    'Compact': ['Компактно', 'Kompakt', 'Compact', 'Compacto', 'Compacto', '紧凑', 'コンパクト', '컴팩트', 'مدمج'],
    'Minimal': ['Минимально', 'Minimal', 'Minimal', 'Mínimo', 'Mínimo', '极简', '最小', '최소', 'مختصر'],
    'Theme': ['Тема', 'Design', 'Thème', 'Tema', 'Tema', '主题', 'テーマ', '테마', 'السمة'],
    'Dark Theme': ['Тёмная тема', 'Dunkles Design', 'Thème sombre', 'Tema oscuro', 'Tema escuro', '深色主题', 'ダークテーマ', '다크 테마', 'السمة الداكنة'],
    'Light Theme': ['Светлая тема', 'Helles Design', 'Thème clair', 'Tema claro', 'Tema claro', '浅色主题', 'ライトテーマ', '라이트 테마', 'السمة الفاتحة'],
    'System': ['Системная', 'System', 'Système', 'Sistema', 'Sistema', '跟随系统', 'システム', '시스템', 'النظام'],
    'Light': ['Светлая', 'Hell', 'Clair', 'Claro', 'Claro', '浅色', 'ライト', '라이트', 'فاتح'],
    'Dark': ['Тёмная', 'Dunkel', 'Sombre', 'Oscuro', 'Escuro', '深色', 'ダーク', '다크', 'داكن'],
    'Contrast': ['Контрастность', 'Kontrast', 'Contraste', 'Contraste', 'Contraste', '对比度', 'コントラスト', '대비', 'التباين'],
    'Strong': ['Высокий', 'Stark', 'Fort', 'Alto', 'Forte', '高对比度', '強', '강하게', 'قوي'],
    'Font': ['Шрифт', 'Schriftart', 'Police', 'Fuente', 'Fonte', '字体', 'フォント', '글꼴', 'الخط'],
    'Font size': ['Размер шрифта', 'Schriftgröße', 'Taille de police', 'Tamaño de fuente', 'Tamanho da fonte', '字体大小', 'フォントサイズ', '글꼴 크기', 'حجم الخط'],
    'Seasonal touches': ['Сезонные элементы', 'Saisonale Akzente', 'Touches saisonnières', 'Detalles de temporada', 'Toques sazonais', '节日装饰', '季節の演出', '시즌 효과', 'لمسات موسمية'],
    'Advanced Settings': ['Расширенные настройки', 'Erweiterte Einstellungen', 'Paramètres avancés', 'Configuración avanzada', 'Configurações avançadas', '高级设置', '詳細設定', '고급 설정', 'الإعدادات المتقدمة'],
    'Language': ['Язык', 'Sprache', 'Langue', 'Idioma', 'Idioma', '语言', '言語', '언어', 'اللغة'],
    'Model Names & Icons': ['Названия и иконки моделей', 'Modellnamen & Symbole', 'Noms et icônes des modèles', 'Nombres e iconos de modelos', 'Nomes e ícones de modelos', '模型名称与图标', 'モデル名とアイコン', '모델 이름 및 아이콘', 'أسماء وأيقونات النماذج'],
    'Click an icon to upload a custom image, or type a custom name. Saved automatically.': ['Нажмите на иконку, чтобы загрузить свою, или введите своё название. Сохраняется автоматически.', 'Klicke auf ein Symbol für ein eigenes Bild oder gib einen eigenen Namen ein. Wird automatisch gespeichert.', 'Cliquez sur une icône pour importer une image, ou saisissez un nom personnalisé. Enregistré automatiquement.', 'Haz clic en un icono para subir una imagen o escribe un nombre personalizado. Se guarda automáticamente.', 'Clique em um ícone para enviar uma imagem ou digite um nome personalizado. Salvo automaticamente.', '点击图标上传自定义图片，或输入自定义名称。自动保存。', 'アイコンをクリックして画像をアップロードするか、カスタム名を入力してください。自動保存されます。', '아이콘을 클릭해 이미지를 업로드하거나 사용자 지정 이름을 입력하세요. 자동 저장됩니다.', 'انقر على الأيقونة لرفع صورة مخصصة، أو اكتب اسمًا مخصصًا. يتم الحفظ تلقائيًا.'],
    'Data Export': ['Экспорт данных', 'Datenexport', 'Exportation des données', 'Exportar datos', 'Exportar dados', '数据导出', 'データエクスポート', '데이터 내보내기', 'تصدير البيانات'],
    'Export all chats, projects, thinking chains, diffs, logs, and artifacts to a ZIP archive (JSON + Markdown).': ['Выгрузка всех чатов, проектов, цепочек размышлений, диффов, логов и артефактов в ZIP-архив (JSON + Markdown).', 'Alle Chats, Projekte, Denkprozesse, Diffs, Logs und Artefakte als ZIP-Archiv exportieren (JSON + Markdown).', 'Exporter toutes les discussions, projets, réflexions, diffs, journaux et artefacts dans une archive ZIP (JSON + Markdown).', 'Exporta todos los chats, proyectos, cadenas de pensamiento, diffs, registros y artefactos a un archivo ZIP (JSON + Markdown).', 'Exporte todos os chats, projetos, cadeias de pensamento, diffs, logs e artefatos em um arquivo ZIP (JSON + Markdown).', '将所有对话、项目、思维链、差异、日志和产物导出为 ZIP 压缩包（JSON + Markdown）。', 'すべてのチャット、プロジェクト、思考プロセス、差分、ログ、成果物を ZIP アーカイブ (JSON + Markdown) にエクスポートします。', '모든 채팅, 프로젝트, 사고 과정, diff, 로그 및 아티팩트를 ZIP 아카이브(JSON + Markdown)로 내보냅니다.', 'تصدير جميع المحادثات والمشاريع وسلاسل التفكير والفروقات والسجلات والملفات إلى أرشيف ZIP (JSON + Markdown).'],
    'Include thinking & command logs': ['Включить размышления и логи команд', 'Denkprozesse & Befehlslogs einschließen', 'Inclure la réflexion et les journaux', 'Incluir pensamiento y registros', 'Incluir pensamento e logs de comandos', '包含思维链与命令日志', '思考プロセスとコマンドログを含める', '사고 과정 및 명령 로그 포함', 'تضمين التفكير وسجلات الأوامر'],
    'Include artifacts & files (brain)': ['Включить артефакты и файлы (brain)', 'Artefakte & Dateien (brain) einschließen', 'Inclure les artefacts et fichiers (brain)', 'Incluir artefactos y archivos (brain)', 'Incluir artefatos e arquivos (brain)', '包含产物与文件 (brain)', '成果物とファイル (brain) を含める', '아티팩트 및 파일(brain) 포함', 'تضمين الملفات والبيانات (brain)'],
    'Export all conversations & projects': ['Экспортировать все чаты и проекты', 'Alle Chats & Projekte exportieren', 'Exporter tous les chats et projets', 'Exportar todos los chats y proyectos', 'Exportar todos os chats e projetos', '导出所有对话与项目', 'すべてのチャットとプロジェクトをエクスポート', '모든 채팅 및 프로젝트 내보내기', 'تصدير جميع المحادثات والمشاريع'],
    'Export to ZIP': ['Экспорт в ZIP', 'Als ZIP exportieren', 'Exporter en ZIP', 'Exportar a ZIP', 'Exportar para ZIP', '导出为 ZIP', 'ZIP にエクスポート', 'ZIP으로 내보내기', 'تصدير إلى ZIP'],
    'Choosing save location...': ['Выбор места сохранения...', 'Speicherort wird gewählt...', 'Choix de l\'emplacement...', 'Eligiendo ubicación...', 'Escolhendo local...', '正在选择保存位置...', '保存先を選択中...', '저장 위치 선택 중...', 'جارٍ اختيار مكان الحفظ...'],
    'Exporting...': ['Экспорт...', 'Exportiere...', 'Exportation...', 'Exportando...', 'Exportando...', '正在导出...', 'エクスポート中...', '내보내는 중...', 'جارٍ التصدير...'],
    'Open folder': ['Открыть папку', 'Ordner öffnen', 'Ouvrir le dossier', 'Abrir carpeta', 'Abrir pasta', '打开文件夹', 'フォルダーを開く', '폴더 열기', 'فتح المجلد'],
    'Export cancelled': ['Экспорт отменён', 'Export abgebrochen', 'Exportation annulée', 'Exportación cancelada', 'Exportação cancelada', '导出已取消', 'エクスポートがキャンセルされました', '내보내기 취소됨', 'تم إلغاء التصدير'],
    'Export failed': ['Ошибка экспорта', 'Export fehlgeschlagen', 'Échec de l\'exportation', 'Error de exportación', 'Falha na exportação', '导出失败', 'エクスポートに失敗しました', '내보내기 실패', 'فشل التصدير'],
    'Account Statistics': ['Статистика аккаунта', 'Kontostatistik', 'Statistiques du compte', 'Estadísticas de la cuenta', 'Estatísticas da conta', '账户统计', 'アカウント統計', '계정 통계', 'إحصائيات الحساب'],
    'Usage across all local conversations and official API cost estimate.': ['Реальная статистика по всем локальным чатам и расчёт стоимости по официальным ценам API.', 'Nutzung über alle lokalen Chats und geschätzte API-Kosten.', 'Utilisation sur toutes les discussions locales et coût API estimé.', 'Uso en todos los chats locales y costo estimado de API.', 'Uso em todas as conversas locais e custo estimado de API.', '所有本地对话的使用统计与官方 API 费用估算。', 'すべてのローカル会話の使用状況と公式 API 料金の概算。', '모든 로컬 대화의 사용량과 공식 API 비용 추정치입니다.', 'إحصائيات الاستخدام عبر جميع المحادثات المحلية وتكلفة API التقديرية.'],
    'Overview': ['Обзор', 'Übersicht', 'Aperçu', 'Resumen', 'Resumo', '概览', '概要', '개요', 'نظرة عامة'],
    'StatsModels': ['Модели', 'Modelle', 'Modèles', 'Modelos', 'Modelos', '模型', 'モデル', '모델', 'النماذج'],
    'Recent': ['Недавние', 'Kürzlich', 'Récents', 'Recientes', 'Recentes', '最近', '最近', '최근', 'الأخيرة'],
    'AllTime': ['Всё', 'Alle', 'Tout', 'Todo', 'Tudo', '全部', '全期間', '전체', 'الكل'],
    '30d': ['30д', '30T', '30j', '30d', '30d', '30天', '30日', '30일', '30ي'],
    '7d': ['7д', '7T', '7j', '7d', '7d', '7天', '7日', '7일', '7ي'],
    'Sessions': ['Сессии', 'Sitzungen', 'Sessions', 'Sesiones', 'Sessões', '会话', 'セッション', '세션', 'الجلسات'],
    'Messages': ['Сообщения', 'Nachrichten', 'Messages', 'Mensajes', 'Mensagens', '消息', 'メッセージ', '메시지', 'الرسائل'],
    'Total tokens': ['Всего токенов', 'Tokens gesamt', 'Total des jetons', 'Tokens totales', 'Total de tokens', '总 Token', '合計トークン', '총 토큰', 'إجمالي الرموز'],
    'API Cost': ['Цена по API', 'API-Kosten', 'Coût API', 'Costo API', 'Custo API', 'API 费用', 'API 料金', 'API 비용', 'تكلفة API'],
    'Active days': ['Активных дней', 'Aktive Tage', 'Jours actifs', 'Días activos', 'Dias ativos', '活跃天数', 'アクティブ日数', '활동 일수', 'الأيام النشطة'],
    'Streak': ['Серия (тек. / макс.)', 'Serie (akt. / max.)', 'Série (act. / max.)', 'Racha (act. / máx.)', 'Sequência (atual / máx.)', '连续天数', '連続日数', '연속 일수', 'السلسلة'],
    'Peak hour': ['Пиковый час', 'Spitzenstunde', 'Heure de pointe', 'Hora pico', 'Hora de pico', '高峰时段', 'ピーク時間', '피크 시간', 'ساعة الذروة'],
    'Favorite model': ['Любимая модель', 'Lieblingsmodell', 'Modèle favori', 'Modelo favorito', 'Modelo favorito', '最常用模型', 'お気に入りモデル', '자주 쓰는 모델', 'النموذج المفضل'],
    'Recent activity': ['Недавняя активность', 'Letzte Aktivität', 'Activité récente', 'Actividad reciente', 'Atividade recente', '最近活动', '最近のアクティビティ', '최근 활동', 'النشاط الأخير'],
    'Refresh': ['Обновить', 'Aktualisieren', 'Actualiser', 'Actualizar', 'Atualizar', '刷新', '更新', '새로고침', 'تحديث'],
    'Loading statistics...': ['Загрузка статистики...', 'Lade Statistik...', 'Chargement des statistiques...', 'Cargando estadísticas...', 'Carregando estatísticas...', '正在加载统计数据...', '統計を読み込み中...', '통계 불러오는 중...', 'جارٍ تحميل الإحصائيات...'],
    'No conversation data found yet.': ['Пока нет данных о диалогах.', 'Noch keine Gesprächsdaten gefunden.', 'Aucune donnée de conversation trouvée.', 'Aún no hay datos de conversaciones.', 'Ainda não há dados de conversas.', '暂未找到对话数据。', '会話データはまだありません。', '아직 대화 데이터가 없습니다.', 'لا توجد بيانات محادثات بعد.'],
    'statsIn': ['вх.', 'Ein', 'Entrée', 'ent.', 'ent.', '输入', '入力', '입력', 'إدخال'],
    'statsOut': ['исх.', 'Aus', 'Sortie', 'sal.', 'saí.', '输出', '出力', '출력', 'إخراج'],
    'statsCache': ['кэш', 'Cache', 'Cache', 'caché', 'cache', '缓存', 'キャッシュ', '캐시', 'ذاكرة'],
    'statsReqs': ['запр.', 'Anfr.', 'req.', 'sol.', 'req.', '次请求', '回', '요청', 'طلب'],
    'statsTokens': ['токенов', 'Tokens', 'jetons', 'tokens', 'tokens', '个 token', 'トークン', '토큰', 'رمز'],
    'statsOfficialRates': ['по офиц. тарифам', 'offizielle API-Preise', 'tarifs API officiels', 'tarifas oficiales API', 'tarifas oficiais API', '按官方 API 价格', '公式 API 料金', '공식 API 요금 기준', 'حسب أسعار API الرسمية'],

    // Common settings controls & marketplace
    'Startup': ['Запуск', 'Start', 'Démarrage', 'Inicio', 'Inicialização', '启动', '起動', '시작', 'بدء التشغيل'],
    'Updates': ['Обновления', 'Updates', 'Mises à jour', 'Actualizaciones', 'Atualizações', '更新', 'アップデート', '업데이트', 'التحديثات'],
    'Check for updates': ['Проверить обновления', 'Nach Updates suchen', 'Vérifier les mises à jour', 'Buscar actualizaciones', 'Verificar atualizações', '检查更新', 'アップデートを確認', '업데이트 확인', 'التحقق من التحديثات'],
    'Enabled': ['Включено', 'Aktiviert', 'Activé', 'Activado', 'Ativado', '已启用', '有効', '사용', 'مفعّل'],
    'Disabled': ['Отключено', 'Deaktiviert', 'Désactivé', 'Desactivado', 'Desativado', '已禁用', '無効', '사용 안 함', 'معطّل'],
    'On': ['Вкл', 'Ein', 'Activé', 'Sí', 'Ligado', '开', 'オン', '켜짐', 'تشغيل'],
    'Off': ['Выкл', 'Aus', 'Désactivé', 'No', 'Desligado', '关', 'オフ', '꺼짐', 'إيقاف'],
    'Yes': ['Да', 'Ja', 'Oui', 'Sí', 'Sim', '是', 'はい', '예', 'نعم'],
    'No': ['Нет', 'Nein', 'Non', 'No', 'Não', '否', 'いいえ', '아니요', 'لا'],
    'Always': ['Всегда', 'Immer', 'Toujours', 'Siempre', 'Sempre', '始终', '常に', '항상', 'دائمًا'],
    'Never': ['Никогда', 'Nie', 'Jamais', 'Nunca', 'Nunca', '从不', 'しない', '안 함', 'أبدًا'],
    'Manage': ['Управлять', 'Verwalten', 'Gérer', 'Administrar', 'Gerenciar', '管理', '管理', '관리', 'إدارة'],
    'Configure': ['Настроить', 'Konfigurieren', 'Configurer', 'Configurar', 'Configurar', '配置', '設定', '구성', 'تهيئة'],
    'Install': ['Установить', 'Installieren', 'Installer', 'Instalar', 'Instalar', '安装', 'インストール', '설치', 'تثبيت'],
    'Uninstall': ['Удалить', 'Deinstallieren', 'Désinstaller', 'Desinstalar', 'Desinstalar', '卸载', 'アンインストール', '제거', 'إلغاء التثبيت'],
    'Installed': ['Установлено', 'Installiert', 'Installé', 'Instalado', 'Instalado', '已安装', 'インストール済み', '설치됨', 'مثبّت'],
    'Available': ['Доступно', 'Verfügbar', 'Disponible', 'Disponible', 'Disponível', '可用', '利用可能', '사용 가능', 'متاح'],
    'Recommended': ['Рекомендуемые', 'Empfohlen', 'Recommandé', 'Recomendado', 'Recomendado', '推荐', 'おすすめ', '추천', 'موصى به'],
    'Browse': ['Обзор', 'Durchsuchen', 'Parcourir', 'Explorar', 'Explorar', '浏览', '閲覧', '찾아보기', 'تصفح'],
    'Marketplace': ['Магазин', 'Marktplatz', 'Boutique', 'Tienda', 'Loja', '应用市场', 'マーケットプレイス', '마켓플레이스', 'المتجر'],
    'Keyboard shortcuts': ['Сочетания клавиш', 'Tastenkombinationen', 'Raccourcis clavier', 'Atajos de teclado', 'Atalhos de teclado', '键盘快捷键', 'キーボードショートカット', '키보드 단축키', 'اختصارات لوحة المفاتيح'],
    'Permissions': ['Разрешения', 'Berechtigungen', 'Autorisations', 'Permisos', 'Permissões', '权限', '権限', '권한', 'الأذونات'],
    'Default model': ['Модель по умолчанию', 'Standardmodell', 'Modèle par défaut', 'Modelo predeterminado', 'Modelo padrão', '默认模型', 'デフォルトモデル', '기본 모델', 'النموذج الافتراضي'],
    'Just now': ['Только что', 'Gerade eben', 'À l\'instant', 'Ahora mismo', 'Agora mesmo', '刚刚', 'たった今', '방금 전', 'الآن'],

    // Additional topbar, window & navigation
    'New Window': ['Новое окно', 'Neues Fenster', 'Nouvelle fenêtre', 'Nueva ventana', 'Nova janela', '新建窗口', '新しいウィンドウ', '새 창', 'نافذة جديدة'],
    'Close Window': ['Закрыть окно', 'Fenster schließen', 'Fermer la fenêtre', 'Cerrar ventana', 'Fechar janela', '关闭窗口', 'ウィンドウを閉じる', '창 닫기', 'إغلاق النافذة'],
    'Minimize': ['Свернуть', 'Minimieren', 'Réduire', 'Minimizar', 'Minimizar', '最小化', '最小化', '최소화', 'تصغير'],
    'Maximize': ['Развернуть', 'Maximieren', 'Agrandir', 'Maximizar', 'Maximizar', '最大化', '最大化', '최대화', 'تكبير'],
    'Toggle Sidebar': ['Переключить боковую панель', 'Seitenleiste umschalten', 'Afficher/masquer la barre latérale', 'Alternar barra lateral', 'Alternar barra lateral', '切换侧边栏', 'サイドバーを切り替え', '사이드바 전환', 'تبديل الشريط الجانبي'],
    'Toggle Panel': ['Переключить панель', 'Panel umschalten', 'Afficher/masquer le panneau', 'Alternar panel', 'Alternar painel', '切换面板', 'パネルを切り替え', '패널 전환', 'تبديل اللوحة'],
    'Zoom In': ['Увеличить', 'Vergrößern', 'Zoom avant', 'Acercar', 'Aumentar zoom', '放大', '拡大', '확대', 'تكبير'],
    'Zoom Out': ['Уменьшить', 'Verkleinern', 'Zoom arrière', 'Alejar', 'Diminuir zoom', '缩小', '縮小', '축소', 'تصغير'],
    'Actual Size': ['Реальный размер', 'Tatsächliche Größe', 'Taille réelle', 'Tamaño real', 'Tamanho real', '实际大小', '実際のサイズ', '실제 크기', 'الحجم الفعلي'],
    'Full Screen': ['На весь экран', 'Vollbild', 'Plein écran', 'Pantalla completa', 'Tela cheia', '全屏', 'フルスクリーン', '전체 화면', 'ملء الشاشة'],
    'Developer Tools': ['Инструменты разработчика', 'Entwicklertools', 'Outils de développement', 'Herramientas de desarrollo', 'Ferramentas do desenvolvedor', '开发者工具', '開発者ツール', '개발자 도구', 'أدوات المطور'],
    'Reload Window': ['Перезагрузить окно', 'Fenster neu laden', 'Recharger la fenêtre', 'Recargar ventana', 'Recarregar janela', '重新加载窗口', 'ウィンドウを再読み込み', '창 다시 로드', 'إعادة تحميل النافذة'],

    // Additional sidebar & conversation states
    'Waiting': ['Ожидание', 'Wartend', 'En attente', 'En espera', 'Aguardando', '等待中', '待機中', '대기 중', 'في الانتظار'],
    'Paused': ['На паузе', 'Pausiert', 'En pause', 'En pausa', 'Pausado', '已暂停', '一時停止', '일시 중지됨', 'متوقف مؤقتًا'],
    'Blocked': ['Заблокировано', 'Blockiert', 'Bloqué', 'Bloqueado', 'Bloqueado', '已阻止', 'ブロック中', '차단됨', 'محظور'],
    'Needs Input': ['Нужен ответ', 'Eingabe erforderlich', 'Saisie requise', 'Requiere respuesta', 'Requer entrada', '需要输入', '入力が必要', '입력 필요', 'يتطلب إدخالاً'],
    'Needs Approval': ['Нужно одобрение', 'Genehmigung erforderlich', 'Approbation requise', 'Requiere aprobación', 'Requer aprovação', '需要批准', '承認が必要', '승인 필요', 'يتطلب موافقة'],
    'Today': ['Сегодня', 'Heute', 'Aujourd\'hui', 'Hoy', 'Hoje', '今天', '今日', '오늘', 'اليوم'],
    'Yesterday': ['Вчера', 'Gestern', 'Hier', 'Ayer', 'Ontem', '昨天', '昨日', '어제', 'أمس'],
    'Previous 7 Days': ['Последние 7 дней', 'Letzte 7 Tage', '7 derniers jours', 'Últimos 7 días', 'Últimos 7 dias', '过去 7 天', '過去7日間', '지난 7일', 'آخر 7 أيام'],
    'Previous 30 Days': ['Последние 30 дней', 'Letzte 30 Tage', '30 derniers jours', 'Últimos 30 días', 'Últimos 30 dias', '过去 30 天', '過去30日間', '지난 30일', 'آخر 30 يومًا'],
    'Older': ['Ранее', 'Älter', 'Plus ancien', 'Más antiguos', 'Mais antigos', '更早', 'それ以前', '이전', 'أقدم'],
    'All Projects': ['Все проекты', 'Alle Projekte', 'Tous les projets', 'Todos los proyectos', 'Todos os projetos', '所有项目', 'すべてのプロジェクト', '모든 프로젝트', 'كل المشاريع'],
    'Add Project': ['Добавить проект', 'Projekt hinzufügen', 'Ajouter un projet', 'Añadir proyecto', 'Adicionar projeto', '添加项目', 'プロジェクトを追加', '프로젝트 추가', 'إضافة مشروع'],
    'Search conversations': ['Поиск чатов', 'Unterhaltungen durchsuchen', 'Rechercher des conversations', 'Buscar conversaciones', 'Pesquisar conversas', '搜索对话', '会話を検索', '대화 검색', 'البحث في المحادثات'],
    'No conversations yet': ['Пока нет чатов', 'Noch keine Unterhaltungen', 'Aucune conversation pour le moment', 'Aún no hay conversaciones', 'Ainda não há conversas', '暂无对话', '会話はまだありません', '아직 대화가 없습니다', 'لا توجد محادثات بعد'],
    'Start a new conversation': ['Начать новый чат', 'Neue Unterhaltung starten', 'Démarrer une nouvelle conversation', 'Iniciar una nueva conversación', 'Iniciar uma nova conversa', '开始新对话', '新しい会話を開始', '새 대화 시작', 'بدء محادثة جديدة'],
    'Show more': ['Показать больше', 'Mehr anzeigen', 'Afficher plus', 'Mostrar más', 'Mostrar mais', '显示更多', 'もっと見る', '더 보기', 'عرض المزيد'],
    'Show less': ['Свернуть', 'Weniger anzeigen', 'Afficher moins', 'Mostrar menos', 'Mostrar menos', '收起', '折りたたむ', '간략히 보기', 'عرض أقل'],
    'Load more': ['Загрузить ещё', 'Mehr laden', 'Charger plus', 'Cargar más', 'Carregar mais', '加载更多', 'さらに読み込む', '더 불러오기', 'تحميل المزيد'],
    'Mark as read': ['Отметить как прочитанное', 'Als gelesen markieren', 'Marquer comme lu', 'Marcar como leído', 'Marcar como lida', '标为已读', '既読にする', '읽음으로 표시', 'تحديد كمقروء'],
    'Mark as unread': ['Отметить как непрочитанное', 'Als ungelesen markieren', 'Marquer comme non lu', 'Marcar como no leído', 'Marcar como não lida', '标为未读', '未読にする', '읽지 않음으로 표시', 'تحديد كغير مقروء'],
    'Delete conversation': ['Удалить чат', 'Unterhaltung löschen', 'Supprimer la conversation', 'Eliminar conversación', 'Excluir conversa', '删除对话', '会話を削除', '대화 삭제', 'حذف المحادثة'],

    // Composer, chat & tool cards
    'What can I help you with?': ['Чем я могу помочь?', 'Wobei kann ich dir helfen?', 'Comment puis-je vous aider ?', '¿En qué puedo ayudarte?', 'Como posso ajudar?', '我能帮你什么？', '何かお手伝いできますか？', '무엇을 도와드릴까요?', 'كيف يمكنني مساعدتك؟'],
    'How can I help you today?': ['Чем помочь сегодня?', 'Wobei kann ich dir heute helfen?', 'Comment puis-je vous aider aujourd\'hui ?', '¿En qué puedo ayudarte hoy?', 'Como posso ajudar hoje?', '今天我能帮你什么？', '今日は何をお手伝いしましょうか？', '오늘 무엇을 도와드릴까요?', 'كيف يمكنني مساعدتك اليوم؟'],
    'Local': ['Локально', 'Lokal', 'Local', 'Local', 'Local', '本地', 'ローカル', '로컬', 'محلي'],
    'Remote': ['Удалённо', 'Remote', 'Distant', 'Remoto', 'Remoto', '远程', 'リモート', '원격', 'عن بُعد'],
    'Cloud': ['Облако', 'Cloud', 'Cloud', 'Nube', 'Nuvem', '云端', 'クラウド', '클라우드', 'سحابي'],
    'Select a project': ['Выберите проект', 'Projekt auswählen', 'Sélectionner un projet', 'Selecciona un proyecto', 'Selecione um projeto', '选择项目', 'プロジェクトを選択', '프로젝트 선택', 'اختر مشروعًا'],
    'Choose project': ['Выбрать проект', 'Projekt wählen', 'Choisir un projet', 'Elegir proyecto', 'Escolher projeto', '选择项目', 'プロジェクトを選択', '프로젝트 선택', 'اختر مشروعًا'],
    'Add folder': ['Добавить папку', 'Ordner hinzufügen', 'Ajouter un dossier', 'Añadir carpeta', 'Adicionar pasta', '添加文件夹', 'フォルダーを追加', '폴더 추가', 'إضافة مجلد'],
    'Change folder': ['Сменить папку', 'Ordner ändern', 'Changer de dossier', 'Cambiar carpeta', 'Alterar pasta', '更改文件夹', 'フォルダーを変更', '폴더 변경', 'تغيير المجلد'],
    'Ask a follow-up...': ['Задайте уточняющий вопрос...', 'Nachfrage stellen...', 'Poser une question de suivi...', 'Haz una pregunta de seguimiento...', 'Faça uma pergunta de acompanhamento...', '继续追问...', '続けて質問する...', '추가 질문하기...', 'اطرح سؤال متابعة...'],
    'Reply...': ['Ответить...', 'Antworten...', 'Répondre...', 'Responder...', 'Responder...', '回复...', '返信...', '답장...', 'رد...'],
    'Type a message...': ['Введите сообщение...', 'Nachricht eingeben...', 'Écrivez un message...', 'Escribe un mensaje...', 'Digite uma mensagem...', '输入消息...', 'メッセージを入力...', '메시지 입력...', 'اكتب رسالة...'],
    'Add context': ['Добавить контекст', 'Kontext hinzufügen', 'Ajouter du contexte', 'Añadir contexto', 'Adicionar contexto', '添加上下文', 'コンテキストを追加', '컨텍스트 추가', 'إضافة سياق'],
    'Attach file': ['Прикрепить файл', 'Datei anhängen', 'Joindre un fichier', 'Adjuntar archivo', 'Anexar arquivo', '附加文件', 'ファイルを添付', '파일 첨부', 'إرفاق ملف'],
    'Attach image': ['Прикрепить изображение', 'Bild anhängen', 'Joindre une image', 'Adjuntar imagen', 'Anexar imagem', '附加图片', '画像を添付', '이미지 첨부', 'إرفاق صورة'],
    'Upload image': ['Загрузить изображение', 'Bild hochladen', 'Importer une image', 'Subir imagen', 'Enviar imagem', '上传图片', '画像をアップロード', '이미지 업로드', 'رفع صورة'],
    'Voice input': ['Голосовой ввод', 'Spracheingabe', 'Saisie vocale', 'Entrada de voz', 'Entrada de voz', '语音输入', '音声入力', '음성 입력', 'الإدخال الصوتي'],
    'Send message': ['Отправить сообщение', 'Nachricht senden', 'Envoyer le message', 'Enviar mensaje', 'Enviar mensagem', '发送消息', 'メッセージを送信', '메시지 보내기', 'إرسال الرسالة'],
    'Stop generating': ['Остановить генерацию', 'Generierung stoppen', 'Arrêter la génération', 'Detener generación', 'Parar geração', '停止生成', '生成を停止', '생성 중지', 'إيقاف التوليد'],
    'Plan': ['План', 'Plan', 'Plan', 'Plan', 'Plano', '计划', 'プラン', '계획', 'خطة'],
    'Build': ['Сборка', 'Build', 'Compiler', 'Compilar', 'Compilar', '构建', 'ビルド', '빌드', 'بناء'],
    'Standard': ['Стандартный', 'Standard', 'Standard', 'Estándar', 'Padrão', '标准', '標準', '표준', 'قياسي'],
    'Safe': ['Безопасный', 'Sicher', 'Sûr', 'Seguro', 'Seguro', '安全', '安全', '안전', 'آمن'],
    'Manual': ['Вручную', 'Manuell', 'Manuel', 'Manual', 'Manual', '手动', '手動', '수동', 'يدوي'],
    'Always ask': ['Всегда спрашивать', 'Immer fragen', 'Toujours demander', 'Preguntar siempre', 'Sempre perguntar', '始终询问', '毎回確認', '항상 묻기', 'السؤال دائمًا'],
    'Allow once': ['Разрешить один раз', 'Einmal erlauben', 'Autoriser une fois', 'Permitir una vez', 'Permitir uma vez', '仅允许一次', '今回のみ許可', '한 번만 허용', 'السماح مرة واحدة'],
    'Allow always': ['Всегда разрешать', 'Immer erlauben', 'Toujours autoriser', 'Permitir siempre', 'Permitir sempre', '始终允许', '常に許可', '항상 허용', 'السماح دائمًا'],
    'Always allow': ['Всегда разрешать', 'Immer erlauben', 'Toujours autoriser', 'Permitir siempre', 'Permitir sempre', '始终允许', '常に許可', '항상 허용', 'السماح دائمًا'],
    'Accept all': ['Принять все', 'Alle akzeptieren', 'Tout accepter', 'Aceptar todo', 'Aceitar tudo', '全部接受', 'すべて承認', '모두 수락', 'قبول الكل'],
    'Reject all': ['Отклонить все', 'Alle ablehnen', 'Tout rejeter', 'Rechazar todo', 'Rejeitar tudo', '全部拒绝', 'すべて拒否', '모두 거부', 'رفض الكل'],
    'Run': ['Запустить', 'Ausführen', 'Exécuter', 'Ejecutar', 'Executar', '运行', '実行', '실행', 'تشغيل'],
    'Regenerate': ['Сгенерировать заново', 'Neu generieren', 'Régénérer', 'Regenerar', 'Regenerar', '重新生成', '再生成', '다시 생성', 'إعادة التوليد'],
    'Thinking': ['Размышление', 'Denkt nach', 'Réflexion', 'Pensando', 'Pensando', '思考中', '思考中', '생각 중', 'تفكير'],
    'Edited': ['Изменено', 'Bearbeitet', 'Modifié', 'Editado', 'Editado', '已编辑', '編集済み', '편집됨', 'تم التعديل'],
    'Created': ['Создано', 'Erstellt', 'Créé', 'Creado', 'Criado', '已创建', '作成済み', '생성됨', 'تم الإنشاء'],
    'Deleted': ['Удалено', 'Gelöscht', 'Supprimé', 'Eliminado', 'Excluído', '已删除', '削除済み', '삭제됨', 'تم الحذف'],
    'Read': ['Прочитано', 'Gelesen', 'Lu', 'Leído', 'Lido', '已读取', '読み込み済み', '읽음', 'تمت القراءة'],
    'Searched': ['Поиск выполнен', 'Gesucht', 'Recherché', 'Buscado', 'Pesquisado', '已搜索', '検索済み', '검색됨', 'تم البحث'],
    'Ran command': ['Команда выполнена', 'Befehl ausgeführt', 'Commande exécutée', 'Comando ejecutado', 'Comando executado', '已运行命令', 'コマンドを実行', '명령 실행됨', 'تم تشغيل الأمر'],
    'Running command': ['Выполняется команда', 'Befehl wird ausgeführt', 'Exécution de la commande', 'Ejecutando comando', 'Executando comando', '正在运行命令', 'コマンドを実行中', '명령 실행 중', 'جارٍ تشغيل الأمر'],
    'Command output': ['Вывод команды', 'Befehlsausgabe', 'Sortie de commande', 'Salida del comando', 'Saída do comando', '命令输出', 'コマンド出力', '명령 출력', 'مخرجات الأمر'],
    'View diff': ['Показать отличия', 'Diff anzeigen', 'Voir le diff', 'Ver diferencias', 'Ver diff', '查看差异', '差分を表示', '차이점 보기', 'عرض الفروقات'],
    'View file': ['Открыть файл', 'Datei anzeigen', 'Voir le fichier', 'Ver archivo', 'Ver arquivo', '查看文件', 'ファイルを表示', '파일 보기', 'عرض الملف'],
    'Open file': ['Открыть файл', 'Datei öffnen', 'Ouvrir le fichier', 'Abrir archivo', 'Abrir arquivo', '打开文件', 'ファイルを開く', '파일 열기', 'فتح الملف'],
    'Copy code': ['Копировать код', 'Code kopieren', 'Copier le code', 'Copiar código', 'Copiar código', '复制代码', 'コードをコピー', '코드 복사', 'نسخ الكود'],
    'Show details': ['Показать детали', 'Details anzeigen', 'Afficher les détails', 'Mostrar detalles', 'Mostrar detalhes', '显示详情', '詳細を表示', '세부 정보 표시', 'إظهار التفاصيل'],
    'Hide details': ['Скрыть детали', 'Details ausblenden', 'Masquer les détails', 'Ocultar detalles', 'Ocultar detalhes', '隐藏详情', '詳細を非表示', '세부 정보 숨기기', 'إخفاء التفاصيل'],
    'Expand': ['Развернуть', 'Erweitern', 'Développer', 'Expandir', 'Expandir', '展开', '展開', '펼치기', 'توسيع'],
    'Collapse': ['Свернуть', 'Einklappen', 'Réduire', 'Contraer', 'Recolher', '折叠', '折りたたむ', '접기', 'طي'],
    'Expand all': ['Развернуть всё', 'Alle erweitern', 'Tout développer', 'Expandir todo', 'Expandir tudo', '全部展开', 'すべて展開', '모두 펼치기', 'توسيع الكل'],
    'Collapse all': ['Свернуть всё', 'Alle einklappen', 'Tout réduire', 'Contraer todo', 'Recolher tudo', '全部折叠', 'すべて折りたたむ', '모두 접기', 'طي الكل'],
    'No changes': ['Нет изменений', 'Keine Änderungen', 'Aucune modification', 'Sin cambios', 'Sem alterações', '无更改', '変更なし', '변경 사항 없음', 'لا توجد تغييرات'],
    'Diff': ['Отличия', 'Diff', 'Diff', 'Diferencias', 'Diff', '差异', '差分', '차이점', 'الفروقات'],
    'Preview': ['Предпросмотр', 'Vorschau', 'Aperçu', 'Vista previa', 'Pré-visualização', '预览', 'プレビュー', '미리보기', 'معاينة'],
    'Progress': ['Прогресс', 'Fortschritt', 'Progression', 'Progreso', 'Progresso', '进度', '進捗', '진행 상황', 'التقدم'],
    'In progress': ['В процессе', 'In Bearbeitung', 'En cours', 'En progreso', 'Em andamento', '进行中', '進行中', '진행 중', 'قيد التنفيذ'],
    'Pending': ['Ожидает', 'Ausstehend', 'En attente', 'Pendiente', 'Pendente', '待处理', '保留中', '대기 중', 'معلّق'],
    'Skipped': ['Пропущено', 'Übersprungen', 'Ignoré', 'Omitido', 'Ignorado', '已跳过', 'スキップ', '건너뜀', 'تم التخطي'],
    'Failed': ['Ошибка', 'Fehlgeschlagen', 'Échec', 'Fallido', 'Falhou', '失败', '失敗', '실패', 'فشل'],
    'Cancelled': ['Отменено', 'Abgebrochen', 'Annulé', 'Cancelado', 'Cancelado', '已取消', 'キャンセル済み', '취소됨', 'تم الإلغاء'],
    'Queued': ['В очереди', 'In Warteschlange', 'En file d\'attente', 'En cola', 'Na fila', '排队中', 'キュー待機中', '대기열에 있음', 'في قائمة الانتظار'],
    'Error': ['Ошибка', 'Fehler', 'Erreur', 'Error', 'Erro', '错误', 'エラー', '오류', 'خطأ'],
    'Warning': ['Предупреждение', 'Warnung', 'Avertissement', 'Advertencia', 'Aviso', '警告', '警告', '경고', 'تحذير'],
    'Info': ['Информация', 'Info', 'Infos', 'Información', 'Informações', '信息', '情報', '정보', 'معلومات'],
    'Success': ['Успешно', 'Erfolgreich', 'Succès', 'Éxito', 'Sucesso', '成功', '成功', '성공', 'نجاح'],
    'Feedback': ['Отзыв', 'Feedback', 'Commentaires', 'Comentarios', 'Feedback', '反馈', 'フィードバック', '피드백', 'ملاحظات'],

    // Settings tabs descriptions & controls (General, Application, Appearance, Shortcuts, Notifications, Models, Environment, Browser)
    'Select model': ['Выбрать модель', 'Modell auswählen', 'Sélectionner un modèle', 'Seleccionar modelo', 'Selecionar modelo', '选择模型', 'モデルを選択', '모델 선택', 'اختر نموذجًا'],
    'Usage & Limits': ['Использование и лимиты', 'Nutzung & Limits', 'Utilisation et limites', 'Uso y límites', 'Uso e limites', '用量与限额', '使用状況と上限', '사용량 및 한도', 'الاستخدام والحدود'],
    'Limits': ['Лимиты', 'Limits', 'Limites', 'Límites', 'Limites', '限额', '上限', '한도', 'الحدود'],
    'Unlimited': ['Без ограничений', 'Unbegrenzt', 'Illimité', 'Ilimitado', 'Ilimitado', '无限制', '無制限', '무제한', 'غير محدود'],
    'Manage subscription': ['Управление подпиской', 'Abo verwalten', 'Gérer l\'abonnement', 'Gestionar suscripción', 'Gerenciar assinatura', '管理订阅', 'サブスクリプション管理', '구독 관리', 'إدارة الاشتراك'],
    'View plans': ['Посмотреть тарифы', 'Pläne anzeigen', 'Voir les forfaits', 'Ver planes', 'Ver planos', '查看套餐', 'プランを見る', '요금제 보기', 'عرض الخطط'],
    'Manage Account': ['Управление аккаунтом', 'Konto verwalten', 'Gérer le compte', 'Gestionar cuenta', 'Gerenciar conta', '管理账户', 'アカウント管理', '계정 관리', 'إدارة الحساب'],
    'Profile': ['Профиль', 'Profil', 'Profil', 'Perfil', 'Perfil', '个人资料', 'プロフィール', '프로필', 'الملف الشخصي'],
    'Subscription': ['Подписка', 'Abonnement', 'Abonnement', 'Suscripción', 'Assinatura', '订阅', 'サブスクリプション', '구독', 'الاشتراك'],
    'Default workspace': ['Рабочая область по умолчанию', 'Standard-Arbeitsbereich', 'Espace de travail par défaut', 'Espacio de trabajo predeterminado', 'Espaço de trabalho padrão', '默认工作区', 'デフォルトのワークスペース', '기본 작업 공간', 'مساحة العمل الافتراضية'],
    'Default folder': ['Папка по умолчанию', 'Standardordner', 'Dossier par défaut', 'Carpeta predeterminada', 'Pasta padrão', '默认文件夹', 'デフォルトのフォルダー', '기본 폴더', 'المجلد الافتراضي'],
    'Launch on startup': ['Запускать при старте системы', 'Beim Systemstart öffnen', 'Lancer au démarrage', 'Iniciar al arrancar', 'Iniciar com o sistema', '开机自动启动', 'システム起動時に起動', '시스템 시작 시 실행', 'التشغيل عند بدء النظام'],
    'Open at login': ['Открывать при входе', 'Bei Anmeldung öffnen', 'Ouvrir à la connexion', 'Abrir al iniciar sesión', 'Abrir ao fazer login', '登录时打开', 'ログイン時に開く', '로그인 시 열기', 'الفتح عند تسجيل الدخول'],
    'Restore previous session': ['Восстанавливать предыдущую сессию', 'Vorherige Sitzung wiederherstellen', 'Restaurer la session précédente', 'Restaurar sesión anterior', 'Restaurar sessão anterior', '恢复上次会话', '前回のセッションを復元', '이전 세션 복원', 'استعادة الجلسة السابقة'],
    'Telemetry': ['Телеметрия', 'Telemetrie', 'Télémétrie', 'Telemetría', 'Telemetria', '遥测', 'テレメトリ', '원격 분석', 'القياس عن بُعد'],
    'Crash reports': ['Отчёты о сбоях', 'Absturzberichte', 'Rapports de plantage', 'Informes de errores', 'Relatórios de falhas', '崩溃报告', 'クラッシュレポート', '충돌 보고서', 'تقارير الأعطال'],
    'Automatic updates': ['Автоматические обновления', 'Automatische Updates', 'Mises à jour automatiques', 'Actualizaciones automáticas', 'Atualizações automáticas', '自动更新', '自動アップデート', '자동 업데이트', 'التحديثات التلقائية'],
    'Auto-update': ['Автообновление', 'Auto-Update', 'Mise à jour auto', 'Actualización automática', 'Atualização automática', '自动更新', '自動更新', '자동 업데이트', 'تحديث تلقائي'],
    'Update channel': ['Канал обновлений', 'Update-Kanal', 'Canal de mise à jour', 'Canal de actualización', 'Canal de atualização', '更新频道', 'アップデートチャネル', '업데이트 채널', 'قناة التحديثات'],
    'Stable': ['Стабильный', 'Stabil', 'Stable', 'Estable', 'Estável', '稳定版', '安定版', '안정화', 'مستقر'],
    'Beta': ['Бета', 'Beta', 'Bêta', 'Beta', 'Beta', '测试版', 'ベータ', '베타', 'تجريبي'],
    'Version': ['Версия', 'Version', 'Version', 'Versión', 'Versão', '版本', 'バージョン', '버전', 'الإصدار'],
    'Up to date': ['Актуальная версия', 'Aktuell', 'À jour', 'Actualizado', 'Atualizado', '已是最新版本', '最新です', '최신 상태', 'محدّث'],
    'Reset settings': ['Сбросить настройки', 'Einstellungen zurücksetzen', 'Réinitialiser les paramètres', 'Restablecer configuración', 'Redefinir configurações', '重置设置', '設定をリセット', '설정 재설정', 'إعادة تعيين الإعدادات'],
    'Title bar': ['Заголовок окна', 'Titelleiste', 'Barre de titre', 'Barra de título', 'Barra de título', '标题栏', 'タイトルバー', '제목 표시줄', 'شريط العنوان'],
    'Menu bar': ['Строка меню', 'Menüleiste', 'Barre de menus', 'Barra de menús', 'Barra de menus', '菜单栏', 'メニューバー', '메뉴 모음', 'شريط القوائم'],
    'System tray': ['Системный трей', 'Systemleiste', 'Zone de notification', 'Bandeja del sistema', 'Bandeja do sistema', '系统托盘', 'システムトレイ', '시스템 트레이', 'علبة النظام'],
    'Minimize to tray': ['Сворачивать в трей', 'In Systemleiste minimieren', 'Réduire dans la zone de notification', 'Minimizar a la bandeja', 'Minimizar para a bandeja', '最小化到托盘', 'トレイに最小化', '트레이로 최소화', 'التصغير إلى العلبة'],
    'Close to tray': ['Закрывать в трей', 'In Systemleiste schließen', 'Fermer dans la zone de notification', 'Cerrar a la bandeja', 'Fechar para a bandeja', '关闭到托盘', 'トレイに格納', '트레이로 닫기', 'الإغلاق إلى العلبة'],
    'Hardware acceleration': ['Аппаратное ускорение', 'Hardwarebeschleunigung', 'Accélération matérielle', 'Aceleración por hardware', 'Aceleração de hardware', '硬件加速', 'ハードウェアアクセラレーション', '하드웨어 가속', 'تسريع الأجهزة'],
    'Developer mode': ['Режим разработчика', 'Entwicklermodus', 'Mode développeur', 'Modo desarrollador', 'Modo desenvolvedor', '开发者模式', '開発者モード', '개발자 모드', 'وضع المطور'],
    'Debug logging': ['Журнал отладки', 'Debug-Protokollierung', 'Journalisation de débogage', 'Registro de depuración', 'Log de depuração', '调试日志', 'デバッグログ', '디버그 로깅', 'سجل التصحيح'],
    'Clear cache': ['Очистить кэш', 'Cache leeren', 'Vider le cache', 'Limpiar caché', 'Limpar cache', '清除缓存', 'キャッシュをクリア', '캐시 지우기', 'مسح ذاكرة التخزين المؤقت'],
    'Storage': ['Хранилище', 'Speicher', 'Stockage', 'Almacenamiento', 'Armazenamento', '存储', 'ストレージ', '저장소', 'التخزين'],
    'Proxy': ['Прокси', 'Proxy', 'Proxy', 'Proxy', 'Proxy', '代理', 'プロキシ', '프록시', 'الوكيل'],
    'Network': ['Сеть', 'Netzwerk', 'Réseau', 'Red', 'Rede', '网络', 'ネットワーク', '네트워크', 'الشبكة'],
    'Font family': ['Семейство шрифтов', 'Schriftfamilie', 'Famille de police', 'Familia de fuente', 'Família da fonte', '字体族', 'フォントファミリー', '글꼴 모음', 'عائلة الخط'],
    'Code font': ['Шрифт кода', 'Code-Schriftart', 'Police de code', 'Fuente de código', 'Fonte de código', '代码字体', 'コードフォント', '코드 글꼴', 'خط الكود'],
    'Line height': ['Высота строки', 'Zeilenhöhe', 'Hauteur de ligne', 'Altura de línea', 'Altura da linha', '行高', '行の高さ', '줄 높이', 'ارتفاع السطر'],
    'Density': ['Плотность', 'Dichte', 'Densité', 'Densidad', 'Densidade', '密度', '密度', '밀도', 'الكثافة'],
    'Comfortable': ['Комфортная', 'Komfortabel', 'Confortable', 'Cómoda', 'Confortável', '舒适', '標準', '편안함', 'مريح'],
    'Normal': ['Обычный', 'Normal', 'Normal', 'Normal', 'Normal', '正常', '標準', '보통', 'عادي'],
    'High Contrast': ['Высокая контрастность', 'Hoher Kontrast', 'Contraste élevé', 'Alto contraste', 'Alto contraste', '高对比度', 'ハイコントラスト', '고대비', 'تباين عالٍ'],
    'Animations': ['Анимации', 'Animationen', 'Animations', 'Animaciones', 'Animações', '动画', 'アニメーション', '애니메이션', 'الرسوم المتحركة'],
    'Reduce motion': ['Уменьшить анимацию', 'Bewegung reduzieren', 'Réduire les animations', 'Reducir movimiento', 'Reduzir movimento', '减少动态效果', '視差効果を減らす', '동작 줄이기', 'تقليل الحركة'],
    'Search shortcuts': ['Поиск сочетаний клавиш', 'Tastenkürzel durchsuchen', 'Rechercher des raccourcis', 'Buscar atajos', 'Pesquisar atalhos', '搜索快捷键', 'ショートカットを検索', '단축키 검색', 'البحث في الاختصارات'],
    'Action': ['Действие', 'Aktion', 'Action', 'Acción', 'Ação', '操作', 'アクション', '작업', 'الإجراء'],
    'Shortcut': ['Сочетание', 'Tastenkürzel', 'Raccourci', 'Atajo', 'Atalho', '快捷键', 'ショートカット', '단축키', 'الاختصار'],
    'Reset to default': ['Сбросить по умолчанию', 'Auf Standard zurücksetzen', 'Réinitialiser par défaut', 'Restablecer valores predeterminados', 'Redefinir para o padrão', '恢复默认', 'デフォルトに戻す', '기본값으로 재설정', 'إعادة التعيين للافتراضي'],
    'Desktop notifications': ['Уведомления на рабочем столе', 'Desktop-Benachrichtigungen', 'Notifications de bureau', 'Notificaciones de escritorio', 'Notificações na área de trabalho', '桌面通知', 'デスクトップ通知', '데스크톱 알림', 'إشعارات سطح المكتب'],
    'Enable notifications': ['Включить уведомления', 'Benachrichtigungen aktivieren', 'Activer les notifications', 'Activar notificaciones', 'Ativar notificações', '启用通知', '通知を有効にする', '알림 활성화', 'تفعيل الإشعارات'],
    'Sound': ['Звук', 'Ton', 'Son', 'Sonido', 'Som', '声音', 'サウンド', '소리', 'الصوت'],
    'Notification sound': ['Звук уведомлений', 'Benachrichtigungston', 'Son de notification', 'Sonido de notificación', 'Som de notificação', '通知提示音', '通知音', '알림음', 'صوت الإشعار'],
    'Play sound': ['Воспроизводить звук', 'Ton abspielen', 'Jouer un son', 'Reproducir sonido', 'Reproduzir som', '播放声音', '音を鳴らす', '소리 재생', 'تشغيل الصوت'],
    'Do not disturb': ['Не беспокоить', 'Nicht stören', 'Ne pas déranger', 'No molestar', 'Não perturbe', '勿扰模式', 'おやすみモード', '방해 금지', 'عدم الإزعاج'],
    'Shell': ['Оболочка', 'Shell', 'Shell', 'Shell', 'Shell', 'Shell', 'シェル', '셸', 'الصدفة'],
    'Default shell': ['Оболочка по умолчанию', 'Standard-Shell', 'Shell par défaut', 'Shell predeterminado', 'Shell padrão', '默认 Shell', 'デフォルトシェル', '기본 셸', 'الصدفة الافتراضية'],
    'Environment variables': ['Переменные окружения', 'Umgebungsvariablen', 'Variables d\'environnement', 'Variables de entorno', 'Variáveis de ambiente', '环境变量', '環境変数', '환경 변수', 'متغيرات البيئة'],
    'Add variable': ['Добавить переменную', 'Variable hinzufügen', 'Ajouter une variable', 'Añadir variable', 'Adicionar variável', '添加变量', '変数を追加', '변수 추가', 'إضافة متغير'],
    'Variable name': ['Имя переменной', 'Variablenname', 'Nom de la variable', 'Nombre de variable', 'Nome da variável', '变量名', '変数名', '변수 이름', 'اسم المتغير'],
    'Value': ['Значение', 'Wert', 'Valeur', 'Valor', 'Valor', '值', '値', '값', 'القيمة'],
    'Working directory': ['Рабочая директория', 'Arbeitsverzeichnis', 'Répertoire de travail', 'Directorio de trabajo', 'Diretório de trabalho', '工作目录', '作業ディレクトリ', '작업 디렉터리', 'دليل العمل'],
    'Sandbox': ['Песочница', 'Sandbox', 'Bac à sable', 'Entorno aislado', 'Sandbox', '沙盒', 'サンドボックス', '샌드박스', 'وضع الحماية'],
    'Sandbox mode': ['Режим песочницы', 'Sandbox-Modus', 'Mode bac à sable', 'Modo aislado', 'Modo sandbox', '沙盒模式', 'サンドボックスモード', '샌드박스 모드', 'وضع الحماية'],
    'Network access': ['Доступ к сети', 'Netzwerkzugriff', 'Accès réseau', 'Acceso a la red', 'Acesso à rede', '网络访问', 'ネットワークアクセス', '네트워크 액세스', 'الوصول للشبكة'],
    'Allowed domains': ['Разрешённые домены', 'Erlaubte Domains', 'Domaines autorisés', 'Dominios permitidos', 'Domínios permitidos', '允许的域名', '許可されたドメイン', '허용된 도메인', 'النطاقات المسموح بها'],
    'Blocked domains': ['Заблокированные домены', 'Blockierte Domains', 'Domaines bloqués', 'Dominios bloqueados', 'Domínios bloqueados', '阻止的域名', 'ブロックされたドメイン', '차단된 도메인', 'النطاقات المحظورة'],
    'Clear browsing data': ['Очистить данные браузера', 'Browserdaten löschen', 'Effacer les données de navigation', 'Borrar datos de navegación', 'Limpar dados de navegação', '清除浏览数据', '閲覧データを削除', '인터넷 사용 기록 삭제', 'مسح بيانات التصفح'],
    'Downloads': ['Загрузки', 'Downloads', 'Téléchargements', 'Descargas', 'Downloads', '下载', 'ダウンロード', '다운로드', 'التنزيلات'],
    'Create Automation': ['Создать автоматизацию', 'Automatisierung erstellen', 'Créer une automatisation', 'Crear automatización', 'Criar automação', '创建自动化', 'オートメーションを作成', '자동화 만들기', 'إنشاء أتمتة'],
    'New Automation': ['Новая автоматизация', 'Neue Automatisierung', 'Nouvelle automatisation', 'Nueva automatización', 'Nova automação', '新建自动化', '新しいオートメーション', '새 자동화', 'أتمتة جديدة'],
    'Schedule': ['Расписание', 'Zeitplan', 'Planification', 'Programación', 'Agendamento', '计划', 'スケジュール', '일정', 'الجدول'],
    'Trigger': ['Триггер', 'Auslöser', 'Déclencheur', 'Disparador', 'Gatilho', '触发器', 'トリガー', '트리거', 'المشغّل'],
    'Run now': ['Запустить сейчас', 'Jetzt ausführen', 'Exécuter maintenant', 'Ejecutar ahora', 'Executar agora', '立即运行', '今すぐ実行', '지금 실행', 'تشغيل الآن'],
    'Last run': ['Последний запуск', 'Letzte Ausführung', 'Dernière exécution', 'Última ejecución', 'Última execução', '上次运行', '前回の実行', '마지막 실행', 'آخر تشغيل'],
    'Next run': ['Следующий запуск', 'Nächste Ausführung', 'Prochaine exécution', 'Próxima ejecución', 'Próxima execução', '下次运行', '次回の実行', '다음 실행', 'التشغيل التالي'],
    'History': ['История', 'Verlauf', 'Historique', 'Historial', 'Histórico', '历史记录', '履歴', '기록', 'السجل'],
    'Logs': ['Логи', 'Protokolle', 'Journaux', 'Registros', 'Logs', '日志', 'ログ', '로그', 'السجلات'],
    'No automations yet': ['Пока нет автоматизаций', 'Noch keine Automatisierungen', 'Aucune automatisation', 'Aún no hay automatizaciones', 'Ainda não há automações', '暂无自动化', 'オートメーションはまだありません', '아직 자동화가 없습니다', 'لا توجد أتمتة بعد'],
    'Search plugins': ['Поиск плагинов', 'Plugins durchsuchen', 'Rechercher des extensions', 'Buscar complementos', 'Pesquisar plugins', '搜索插件', 'プラグインを検索', '플러그인 검색', 'البحث في الإضافات'],
    'Featured': ['Рекомендуемые', 'Empfohlen', 'En vedette', 'Destacados', 'Em destaque', '精选', 'おすすめ', '추천', 'مميزة'],
    'Official': ['Официальные', 'Offiziell', 'Officiel', 'Oficial', 'Oficial', '官方', '公式', '공식', 'رسمي'],
    'Community': ['Сообщество', 'Community', 'Communauté', 'Comunidad', 'Comunidade', '社区', 'コミュニティ', '커뮤니티', 'المجتمع'],
    'Enable': ['Включить', 'Aktivieren', 'Activer', 'Activar', 'Ativar', '启用', '有効化', '활성화', 'تفعيل'],
    'Disable': ['Отключить', 'Deaktivieren', 'Désactiver', 'Desactivar', 'Desativar', '禁用', '無効化', '비활성화', 'تعطيل'],
    'Update': ['Обновить', 'Aktualisieren', 'Mettre à jour', 'Actualizar', 'Atualizar', '更新', '更新', '업데이트', 'تحديث'],
    'Details': ['Подробнее', 'Details', 'Détails', 'Detalles', 'Detalhes', '详情', '詳細', '세부 정보', 'التفاصيل'],
    'Connected': ['Подключено', 'Verbunden', 'Connecté', 'Conectado', 'Conectado', '已连接', '接続済み', '연결됨', 'متصل'],
    'Paid Pro': ['Платный Про', 'Paid Pro', 'Pro payant', 'Pro de pago', 'Pro pago', '付费 Pro', '有料 Pro', '유료 Pro', 'Pro مدفوع'],
    'Paid Ultra': ['Платный Ультра', 'Paid Ultra', 'Ultra payant', 'Ultra de pago', 'Ultra pago', '付费 Ultra', '有料 Ultra', '유료 Ultra', 'Ultra مدفوع'],
    'Available on paid Google AI Pro and Ultra plans. Not included with your current plan.': [
      'Доступно в платных планах Google AI Pro и Ultra. Не включено в ваш текущий план.',
      'Verfügbar in kostenpflichtigen Google AI Pro- und Ultra-Plänen. Nicht in Ihrem aktuellen Plan enthalten.',
      'Disponible dans les forfaits payants Google AI Pro et Ultra. Non inclus dans votre forfait actuel.',
      'Disponible en planes de pago Google AI Pro y Ultra. No incluido en tu plan actual.',
      'Disponível nos planos pagos Google AI Pro e Ultra. Não incluído no seu plano atual.',
      '在付费 Google AI Pro 和 Ultra 方案中可用。未包含在您当前的方案中。',
      '有料の Google AI Pro および Ultra プランで利用可能です。現在のプランには含まれていません。',
      '유료 Google AI Pro 및 Ultra 요금제에서 사용할 수 있습니다. 현재 요금제에는 포함되어 있지 않습니다.',
      'متاح في خطط Google AI Pro وUltra المدفوعة. غير مشمول في خطتك الحالية.'
    ],
    'Available on paid Google AI Ultra plan. Not included with your current plan.': [
      'Доступно в платном плане Google AI Ultra. Не включено в ваш текущий план.',
      'Verfügbar im kostenpflichtigen Google AI Ultra-Plan. Nicht in Ihrem aktuellen Plan enthalten.',
      'Disponible dans le forfait payant Google AI Ultra. Non inclus dans votre forfait actuel.',
      'Disponible en el plan de pago Google AI Ultra. No incluido en tu plan actual.',
      'Disponível no plano pago Google AI Ultra. Não incluído no seu plano atual.',
      '在付费 Google AI Ultra 方案中可用。未包含在您当前的方案中。',
      '有料の Google AI Ultra プランで利用可能です。現在のプランには含まれていません。',
      '유료 Google AI Ultra 요금제에서 사용할 수 있습니다. 현재 요금제에는 포함되어 있지 않습니다.',
      'متاح في خطة Google AI Ultra المدفوعة. غير مشمول في خطتك الحالية.'
    ],
    'Availability': ['Доступность', 'Verfügbarkeit', 'Disponibilité', 'Disponibilidad', 'Disponibilidade', '可用性', '利用可能プラン', '사용 가능 여부', 'التوفر'],
    'Like base model': ['Как у базовой модели', 'Wie Basismodell', 'Comme le modèle de base', 'Como el modelo base', 'Como o modelo base', '与基础模型相同', 'ベースモデルと同じ', '기본 모델과 동일', 'مثل النموذج الأساسي'],
    'Everywhere (available)': ['Везде (доступна)', 'Überall (verfügbar)', 'Partout (disponible)', 'En todas partes (disponible)', 'Em todo lugar (disponível)', '随处可用', 'すべて（利用可能）', '어디서나 (사용 가능)', 'في كل مكان (متاح)'],
    'Everywhere': ['Везде', 'Überall', 'Partout', 'En todas partes', 'Em todo lugar', '随处可用', 'すべて', '어디서나', 'في كل مكان'],
    'Disconnected': ['Отключено', 'Getrennt', 'Déconnecté', 'Desconectado', 'Desconectado', '已断开', '未接続', '연결 끊김', 'غير متصل'],
    'Connect': ['Подключить', 'Verbinden', 'Connecter', 'Conectar', 'Conectar', '连接', '接続', '연결', 'اتصال'],
    'Disconnect': ['Отключить', 'Trennen', 'Déconnecter', 'Desconectar', 'Desconectar', '断开连接', '切断', '연결 해제', 'قطع الاتصال'],
    'Reconnect': ['Переподключить', 'Neu verbinden', 'Reconnecter', 'Reconectar', 'Reconectar', '重新连接', '再接続', '다시 연결', 'إعادة الاتصال'],

    // Context menus, model tooltips, General settings & sidebar extras
    'Split': ['Разделить', 'Teilen', 'Diviser', 'Dividir', 'Dividir', '分屏', '分割', '분할', 'تقسيم'],
    'Fork': ['Ответвить', 'Forken', 'Dupliquer en branche', 'Bifurcar', 'Ramificar', '分支', 'フォーク', '포크', 'تفريع'],
    'For most deep reasoning and complex problems': ['Для глубокого анализа и сложных задач', 'Für tiefgehendes Denken und komplexe Probleme', 'Pour le raisonnement approfondi et les problèmes complexes', 'Para razonamiento profundo y problemas complejos', 'Para raciocínio profundo e problemas complexos', '适用于深度推理和复杂问题', '深い推論や複雑な問題向け', '심층 추론 및 복잡한 문제용', 'لمعظم مهام التفكير العميق والمشكلات المعقدة'],
    'Configure agent execution, queued message delivery, and permissions.': ['Настройте выполнение агента, очередь сообщений и разрешения.', 'Agentenausführung, Nachrichtenwarteschlange und Berechtigungen konfigurieren.', 'Configurez l\'exécution de l\'agent, la file de messages et les autorisations.', 'Configura la ejecución del agente, la cola de mensajes y los permisos.', 'Configure a execução do agente, a fila de mensagens e as permissões.', '配置智能体执行、排队消息发送和权限。', 'エージェントの実行、キュー内のメッセージ配信、権限を構成します。', '에이전트 실행, 대기 중인 메시지 전송 및 권한을 구성합니다.', 'اضبط تنفيذ الوكيل، وتسليم الرسائل المنتظرة، والأذونات.'],
    'Interface Layout': ['Макет интерфейса', 'Oberflächenlayout', 'Disposition de l\'interface', 'Diseño de la interfaz', 'Layout da interface', '界面布局', 'インターフェースレイアウト', '인터페이스 레이아웃', 'تخطيط الواجهة'],
    'Knowledge Work': ['Работа со знаниями', 'Wissensarbeit', 'Travail intellectuel', 'Trabajo de conocimiento', 'Trabalho de conhecimento', '知识工作', 'ナレッジワーク', '지식 작업', 'العمل المعرفي'],
    'Simplified interface for research, writing, and everyday tasks.': ['Упрощённый интерфейс для исследований, текстов и повседневных задач.', 'Vereinfachte Oberfläche für Recherche, Schreiben und Alltagsaufgaben.', 'Interface simplifiée pour la recherche, l\'écriture et les tâches quotidiennes.', 'Interfaz simplificada para investigación, escritura y tareas diarias.', 'Interface simplificada para pesquisa, escrita e tarefas diárias.', '适用于研究、写作和日常任务的简化界面。', '調査、執筆、日常タスク向けのシンプルなインターフェース。', '리서치, 글쓰기 및 일상 작업을 위한 간소화된 인터페이스입니다.', 'واجهة مبسطة للبحث والكتابة والمهام اليومية.'],
    'Software Engineering': ['Разработка ПО', 'Softwareentwicklung', 'Génie logiciel', 'Ingeniería de software', 'Engenharia de software', '软件工程', 'ソフトウェア開発', '소프트웨어 엔지니어링', 'هندسة البرمجيات'],
    'Full interface for coding, developer tools, and managing agents.': ['Полный интерфейс для кода, инструментов разработчика и управления агентами.', 'Vollständige Oberfläche für Code, Entwicklertools und Agentenverwaltung.', 'Interface complète pour le code, les outils de développement et la gestion des agents.', 'Interfaz completa para programar, herramientas de desarrollo y gestión de agentes.', 'Interface completa para código, ferramentas de desenvolvimento e gestão de agentes.', '适用于编码、开发工具和管理智能体的完整界面。', 'コーディング、開発ツール、エージェント管理向けのフルインターフェース。', '코딩, 개발자 도구 및 에이전트 관리를 위한 전체 인터페이스입니다.', 'واجهة كاملة للبرمجة وأدوات المطورين وإدارة الوكلاء.'],
    'Configure what the agent can do in local and remote conversations.': ['Настройте, что агент может делать в локальных и удалённых чатах.', 'Lege fest, was der Agent in lokalen und Remote-Unterhaltungen tun darf.', 'Configurez ce que l\'agent peut faire dans les conversations locales et distantes.', 'Configura qué puede hacer el agente en conversaciones locales y remotas.', 'Configure o que o agente pode fazer em conversas locais e remotas.', '配置智能体在本地和远程对话中可以执行的操作。', 'ローカルおよびリモートの会話でエージェントができることを設定します。', '로컬 및 원격 대화에서 에이전트가 수행할 수 있는 작업을 구성합니다.', 'اضبط ما يمكن للوكيل فعله في المحادثات المحلية والبعيدة.'],
    'Learn more.': ['Подробнее.', 'Mehr erfahren.', 'En savoir plus.', 'Más información.', 'Saiba mais.', '了解更多。', '詳細を見る。', '자세히 알아보기.', 'معرفة المزيد.'],
    'Learn more': ['Подробнее', 'Mehr erfahren', 'En savoir plus', 'Más información', 'Saiba mais', '了解更多', '詳細を見る', '자세히 알아보기', 'معرفة المزيد'],
    'Controls the actions the agent can take.': ['Определяет действия, которые агент может выполнять.', 'Steuert die Aktionen, die der Agent ausführen kann.', 'Contrôle les actions que l\'agent peut effectuer.', 'Controla las acciones que puede realizar el agente.', 'Controla as ações que o agente pode executar.', '控制智能体可以执行的操作。', 'エージェントが実行できるアクションを制御します。', '에이전트가 수행할 수 있는 작업을 제어합니다.', 'يتحكم في الإجراءات التي يمكن للوكيل تنفيذها.'],
    'Controls permissions for remote conversations.': ['Управляет разрешениями для удалённых чатов.', 'Steuert Berechtigungen für Remote-Unterhaltungen.', 'Contrôle les autorisations pour les conversations distantes.', 'Controla los permisos para conversaciones remotas.', 'Controla as permissões para conversas remotas.', '控制远程对话的权限。', 'リモート会話の権限を制御します。', '원격 대화의 권한을 제어합니다.', 'يتحكم في أذونات المحادثات البعيدة.'],
    'Show All': ['Показать все', 'Alle anzeigen', 'Tout afficher', 'Mostrar todo', 'Mostrar tudo', '显示全部', 'すべて表示', '모두 표시', 'عرض الكل'],
    'Not in Project': ['Вне проекта', 'Keinem Projekt zugeordnet', 'Hors projet', 'Sin proyecto', 'Fora de projeto', '未归属项目', 'プロジェクト外', '프로젝트 외', 'خارج المشروع'],
    'Give Feedback': ['Оставить отзыв', 'Feedback geben', 'Donner un avis', 'Enviar comentarios', 'Enviar feedback', '提供反馈', 'フィードバックを送信', '피드백 보내기', 'إرسال ملاحظات'],
    'Input Box': ['Поле ввода', 'Eingabefeld', 'Zone de saisie', 'Cuadro de entrada', 'Caixa de entrada', '输入框', '入力ボックス', '입력 상자', 'مربع الإدخال'],
    'Queued messages': ['Сообщения в очереди', 'Nachrichten in der Warteschlange', 'Messages en file d\'attente', 'Mensajes en cola', 'Mensagens na fila', '排队消息', 'キュー内のメッセージ', '대기 중인 메시지', 'الرسائل المنتظرة'],
    'Configure when follow-up messages are sent.': ['Настройте, когда отправляются последующие сообщения.', 'Lege fest, wann Folgenachrichten gesendet werden.', 'Configurez le moment d\'envoi des messages de suivi.', 'Configura cuándo se envían los mensajes de seguimiento.', 'Configure quando as mensagens de acompanhamento são enviadas.', '配置何时发送后续消息。', 'フォローアップメッセージの送信タイミングを設定します。', '후속 메시지가 전송되는 시점을 구성합니다.', 'اضبط وقت إرسال رسائل المتابعة.'],
    'Queue': ['В очередь', 'Warteschlange', 'File d\'attente', 'En cola', 'Fila', '排队', 'キュー', '대기열', 'قائمة الانتظار'],
    'Send Immediately': ['Отправлять сразу', 'Sofort senden', 'Envoyer immédiatement', 'Enviar de inmediato', 'Enviar imediatamente', '立即发送', 'すぐに送信', '즉시 전송', 'إرسال فورًا'],
    'Choose which key sends a message in the chat composer.': ['Выберите клавишу для отправки сообщения в чате.', 'Wähle, welche Taste eine Nachricht im Chat sendet.', 'Choisissez la touche permettant d\'envoyer un message dans le chat.', 'Elige qué tecla envía un mensaje en el chat.', 'Escolha qual tecla envia uma mensagem no chat.', '选择在聊天输入框中发送消息的按键。', 'チャット入力欄でメッセージを送信するキーを選択します。', '채팅 입력창에서 메시지를 보내는 키를 선택합니다.', 'اختر المفتاح الذي يرسل الرسالة في محرر المحادثة.'],
    'Voice mode': ['Голосовой режим', 'Sprachmodus', 'Mode vocal', 'Modo de voz', 'Modo de voz', '语音模式', '音声モード', '음성 모드', 'الوضع الصوتي'],
    'Voice': ['Голос', 'Stimme', 'Voix', 'Voz', 'Voz', '语音', '音声', '음성', 'الصوت'],
    'The voice used in Voice mode. Powered by Gemini Live.': ['Голос для голосового режима. Работает на базе Gemini Live.', 'Die Stimme im Sprachmodus. Bereitgestellt von Gemini Live.', 'La voix utilisée en mode vocal. Propulsée par Gemini Live.', 'La voz utilizada en el modo de voz. Con tecnología de Gemini Live.', 'A voz usada no modo de voz. Com tecnologia Gemini Live.', '语音模式使用的声音。由 Gemini Live 提供支持。', '音声モードで使用される音声。Gemini Live 搭載。', '음성 모드에서 사용되는 음성입니다. Gemini Live 기반.', 'الصوت المستخدم في الوضع الصوتي. مدعوم من Gemini Live.'],
    'Not set': ['Не задано', 'Nicht festgelegt', 'Non défini', 'No configurado', 'Não definido', '未设置', '未設定', '설정 안 됨', 'غير محدد'],
    'Change': ['Изменить', 'Ändern', 'Modifier', 'Cambiar', 'Alterar', '更改', '変更', '변경', 'تغيير'],
    'Microphone': ['Микрофон', 'Mikrofon', 'Microphone', 'Micrófono', 'Microfone', '麦克风', 'マイク', '마이크', 'الميكروفون'],
    'Input device for voice mode and dictation.': ['Устройство ввода для голосового режима и диктовки.', 'Eingabegerät für Sprachmodus und Diktat.', 'Périphérique d\'entrée pour le mode vocal et la dictée.', 'Dispositivo de entrada para el modo de voz y el dictado.', 'Dispositivo de entrada para modo de voz e ditado.', '用于语音模式和听写的输入设备。', '音声モードと音声入力用の入力デバイス。', '음성 모드 및 받아쓰기용 입력 장치입니다.', 'جهاز الإدخال للوضع الصوتي والإملاء.'],
    'System default': ['Системный по умолчанию', 'Systemstandard', 'Par défaut du système', 'Predeterminado del sistema', 'Padrão do sistema', '系统默认', 'システムのデフォルト', '시스템 기본값', 'افتراضي النظام'],
    'Volume': ['Громкость', 'Lautstärke', 'Volume', 'Volumen', 'Volume', '音量', '音量', '볼륨', 'مستوى الصوت'],
    'How loud Antigravity\'s voice is.': ['Громкость голоса Antigravity.', 'Wie laut die Stimme von Antigravity ist.', 'Niveau sonore de la voix d\'Antigravity.', 'Qué tan alta es la voz de Antigravity.', 'Quão alta é a voz do Antigravity.', 'Antigravity 的语音音量。', 'Antigravity の音声の大きさ。', 'Antigravity 음성의 크기입니다.', 'مدى ارتفاع صوت Antigravity.'],
    'For your hardest, long-horizon tasks': ['Для самых сложных и долгосрочных задач', 'Für deine schwierigsten, langfristigen Aufgaben', 'Pour vos tâches les plus complexes et de longue haleine', 'Para tus tareas más difíciles y de largo plazo', 'Para suas tarefas mais difíceis e de longo prazo', '适用于最复杂、长周期的任务', '最も複雑で長期的なタスク向け', '가장 어렵고 장기적인 작업용', 'لأصعب المهام طويلة الأمد'],
    'For fast, everyday tasks': ['Для быстрых повседневных задач', 'Für schnelle, alltägliche Aufgaben', 'Pour les tâches rapides du quotidien', 'Para tareas rápidas y cotidianas', 'Para tarefas rápidas do dia a dia', '适用于快速的日常任务', '高速な日常タスク向け', '빠른 일상 작업용', 'للمهام اليومية السريعة'],
    'Customizations': ['Расширения', 'Anpassungen', 'Personnalisations', 'Personalizaciones', 'Personalizações', '自定义', 'カスタマイズ', '사용자 지정', 'التخصيصات'],
    'Search customizations...': ['Поиск расширений...', 'Anpassungen durchsuchen...', 'Rechercher des personnalisations...', 'Buscar personalizaciones...', 'Pesquisar personalizações...', '搜索自定义项...', 'カスタマイズを検索...', '사용자 지정 검색...', 'البحث في التخصيصات...'],
    'Preset': ['Пресет', 'Voreinstellung', 'Préréglage', 'Preajuste', 'Predefinição', '预设', 'プリセット', '프리셋', 'الإعداد المسبق'],
    'Evening': ['Вечерняя', 'Abend', 'Soirée', 'Atardecer', 'Noturno', '夜晚', 'イブニング', '이브닝', 'مسائي'],
    'Background': ['Фон', 'Hintergrund', 'Arrière-plan', 'Fondo', 'Fundo', '背景', '背景', '배경', 'الخلفية'],
    'Foreground': ['Текст', 'Vordergrund', 'Premier plan', 'Primer plano', 'Primeiro plano', '前景', '前景', '전경', 'الأمامية'],
    'Accent': ['Акцент', 'Akzent', 'Accentuation', 'Acento', 'Destaque', '强调色', 'アクセント', '강조색', 'اللون المميز'],
    'Code preview': ['Предпросмотр кода', 'Code-Vorschau', 'Aperçu du code', 'Vista previa de código', 'Prévia do código', '代码预览', 'コードプレビュー', '코드 미리보기', 'معاينة الكود'],
    'Subtle festive touches until Jan 1': ['Лёгкие праздничные элементы до 1 января', 'Dezente festliche Akzente bis 1. Jan.', 'Touches festives subtiles jusqu\'au 1er janv.', 'Detalles festivos sutiles hasta el 1 de ene.', 'Toques festivos sutis até 1º de jan.', '1月1日前的精致节日装饰', '1月1日までの控えめなホリデー演出', '1월 1일까지 은은한 연말 효과', 'لمسات احتفالية لطيفة حتى 1 يناير'],
    'Add Model': ['Добавить модель', 'Modell hinzufügen', 'Ajouter un modèle', 'Añadir modelo', 'Adicionar modelo', '添加模型', 'モデルを追加', '모델 추가', 'إضافة نموذج'],
    'New Custom Model': ['Новая своя модель', 'Neues eigenes Modell', 'Nouveau modèle personnalisé', 'Nuevo modelo personalizado', 'Novo modelo personalizado', '新建自定义模型', '新しいカスタムモデル', '새 사용자 지정 모델', 'نموذج مخصص جديد'],
    'Edit Custom Model': ['Редактировать модель', 'Modell bearbeiten', 'Modifier le modèle', 'Editar modelo', 'Editar modelo', '编辑自定义模型', 'カスタムモデルを編集', '사용자 지정 모델 편집', 'تعديل النموذج المخصص'],
    'Model Name': ['Название модели', 'Modellname', 'Nom du modèle', 'Nombre del modelo', 'Nome do modelo', '模型名称', 'モデル名', '모델 이름', 'اسم النموذج'],
    'Base Model': ['Базовая модель', 'Basismodell', 'Modèle de base', 'Modelo base', 'Modelo base', '基础模型', 'ベースモデル', '기본 모델', 'النموذج الأساسي'],
    'Show in Orchestrator': ['Показывать в Orchestrator', 'Im Orchestrator anzeigen', 'Afficher dans Orchestrator', 'Mostrar en Orchestrator', 'Mostrar no Orchestrator', '在 Orchestrator 中显示', 'Orchestrator に表示', 'Orchestrator에 표시', 'إظهار في Orchestrator'],
    'System Prompt': ['Системный промпт', 'System-Prompt', 'Prompt système', 'Prompt del sistema', 'Prompt do sistema', '系统提示词', 'システムプロンプト', '시스템 프롬프트', 'موجه النظام'],
    'Custom Model': ['Своя модель', 'Eigenes Modell', 'Modèle personnalisé', 'Modelo personalizado', 'Modelo personalizado', '自定义模型', 'カスタムモデル', '사용자 지정 모델', 'نموذج مخصص'],
    'Info Badge': ['Бейдж / Инфо', 'Info-Badge', 'Badge / Info', 'Insignia / Info', 'Selo / Info', '信息标签', '情報バッジ', '정보 배지', 'شارة المعلومات'],
    'None': ['Нет', 'Keine', 'Aucun', 'Ninguno', 'Nenhum', '无', 'なし', '없음', 'لا شيء'],
    'Tooltip text': ['Текст подсказки', 'Tooltip-Text', 'Texte de l\'infobulle', 'Texto del tooltip', 'Texto da dica', '提示文本', 'ツールチップテキスト', '툴팁 텍스트', 'نص التلميح'],
    'Upload custom...': ['Загрузить свою...', 'Eigene hochladen...', 'Importer une icône...', 'Subir propia...', 'Enviar personalizada...', '上传自定义图标...', 'カスタム画像をアップロード...', '사용자 지정 업로드...', 'رفع أيقونة مخصصة...'],

    // Top bar, plan footer, model selector, modes & settings chrome
    'Open IDE': ['Открыть IDE', 'IDE öffnen', 'Ouvrir l\'IDE', 'Abrir IDE', 'Abrir IDE', '打开 IDE', 'IDE を開く', 'IDE 열기', 'فتح بيئة التطوير'],
    'Open Antigravity IDE': ['Открыть Antigravity IDE', 'Antigravity IDE öffnen', 'Ouvrir Antigravity IDE', 'Abrir Antigravity IDE', 'Abrir Antigravity IDE', '打开 Antigravity IDE', 'Antigravity IDE を開く', 'Antigravity IDE 열기', 'فتح Antigravity IDE'],
    'Open in Antigravity IDE': ['Открыть в Antigravity IDE', 'In Antigravity IDE öffnen', 'Ouvrir dans Antigravity IDE', 'Abrir en Antigravity IDE', 'Abrir no Antigravity IDE', '在 Antigravity IDE 中打开', 'Antigravity IDE で開く', 'Antigravity IDE에서 열기', 'فتح في Antigravity IDE'],
    'Google AI Pro': ['Google AI Pro', 'Google AI Pro', 'Google AI Pro', 'Google AI Pro', 'Google AI Pro', 'Google AI Pro', 'Google AI Pro', 'Google AI Pro', 'Google AI Pro'],
    'Google AI Ultra': ['Google AI Ultra', 'Google AI Ultra', 'Google AI Ultra', 'Google AI Ultra', 'Google AI Ultra', 'Google AI Ultra', 'Google AI Ultra', 'Google AI Ultra', 'Google AI Ultra'],
    'Google AI Plus': ['Google AI Plus', 'Google AI Plus', 'Google AI Plus', 'Google AI Plus', 'Google AI Plus', 'Google AI Plus', 'Google AI Plus', 'Google AI Plus', 'Google AI Plus'],
    'Trial': ['Пробная версия', 'Testversion', 'Essai', 'Prueba', 'Avaliação', '试用版', 'トライアル', '평가판', 'تجريبي'],
    'Start paid Pro for Argon & Neon': ['Оформите Pro для Argon и Neon', 'Kostenpflichtiges Pro für Argon & Neon starten', 'Passer à Pro payant pour Argon & Neon', 'Inicia Pro de pago para Argon y Neon', 'Assine o Pro pago para Argon e Neon', '开通付费 Pro 以使用 Argon 和 Neon', 'Argon と Neon 向けに有料版 Pro を開始', 'Argon 및 Neon용 유료 Pro 시작', 'ابدأ خطة Pro المدفوعة لاستخدام Argon وNeon'],
    'Higher limits on AI Pro': ['Повышенные лимиты в AI Pro', 'Höhere Limits mit AI Pro', 'Limites plus élevées avec AI Pro', 'Límites más altos en AI Pro', 'Limites maiores no AI Pro', '在 AI Pro 中享有更高额度', 'AI Pro でより高い上限を利用', 'AI Pro에서 더 높은 한도 이용', 'حدود أعلى في AI Pro'],
    'Higher limits on AI Ultra': ['Повышенные лимиты в AI Ultra', 'Höhere Limits mit AI Ultra', 'Limites plus élevées avec AI Ultra', 'Límites más altos en AI Ultra', 'Limites maiores no AI Ultra', '在 AI Ultra 中享有更高额度', 'AI Ultra でより高い上限を利用', 'AI Ultra에서 더 높은 한도 이용', 'حدود أعلى في AI Ultra'],
    'Upgrade to AI Ultra': ['Перейти на AI Ultra', 'Auf AI Ultra upgraden', 'Passer à AI Ultra', 'Actualizar a AI Ultra', 'Atualizar para AI Ultra', '升级到 AI Ultra', 'AI Ultra にアップグレード', 'AI Ultra로 업그레이드', 'الترقية إلى AI Ultra'],
    'Upgrade for highest rate limits': ['Улучшите план для максимальных лимитов', 'Upgrade für höchste Nutzungslimits', 'Passez à la formule supérieure pour des limites maximales', 'Mejora tu plan para los límites más altos', 'Faça upgrade para os maiores limites', '升级以获取最高速率限制', 'アップグレードして最高レート上限を利用', '최고 속도 제한을 위해 업그레이드', 'قم بالترقية للحصول على أعلى حدود استخدام'],
    'Upgrade for access': ['Улучшите план для доступа', 'Für Zugriff upgraden', 'Mettre à niveau pour accéder', 'Actualizar para acceder', 'Faça upgrade para acessar', '升级以获取访问权限', 'アップグレードしてアクセス', '액세스하려면 업그레이드', 'قم بالترقية للوصول'],
    'Antigravity Starter Quota': ['Стартовая квота Antigravity', 'Antigravity-Startkontingent', 'Quota de démarrage Antigravity', 'Cuota inicial de Antigravity', 'Cota inicial do Antigravity', 'Antigravity 入门配额', 'Antigravity スタータークォータ', 'Antigravity 스타터 할당량', 'حصة البداية في Antigravity'],
    'Starter Quota': ['Стартовая квота', 'Startkontingent', 'Quota de démarrage', 'Cuota inicial', 'Cota inicial', '入门配额', 'スタータークォータ', '스타터 할당량', 'حصة البداية'],
    'View plans': ['Посмотреть планы', 'Pläne ansehen', 'Voir les forfaits', 'Ver planes', 'Ver planos', '查看方案', 'プランを見る', '요금제 보기', 'عرض الخطط'],
    'Best of N': ['Лучшее из N', 'Best of N', 'Best of N', 'Best of N', 'Best of N', '多路择优 (Best of N)', 'Best of N', 'Best of N', 'الأفضل من N'],
    'Best of N Models': ['Модели Best of N', 'Best of N-Modelle', 'Modèles Best of N', 'Modelos Best of N', 'Modelos Best of N', 'Best of N 模型', 'Best of N モデル', 'Best of N 모델', 'نماذج Best of N'],
    'Default (Gemini Pro)': ['По умолчанию (Gemini Pro)', 'Standard (Gemini Pro)', 'Par défaut (Gemini Pro)', 'Predeterminado (Gemini Pro)', 'Padrão (Gemini Pro)', '默认 (Gemini Pro)', 'デフォルト (Gemini Pro)', '기본값 (Gemini Pro)', 'الافتراضي (Gemini Pro)'],
    'The Orchestrator\'s own planner': ['Собственный планировщик Orchestrator', 'Eigener Planer des Orchestrators', 'Planificateur propre à l\'Orchestrator', 'Planificador propio de Orchestrator', 'Planejador próprio do Orchestrator', 'Orchestrator 自带规划器', 'Orchestrator 独自のプランナー', 'Orchestrator 자체 플래너', 'مخطط Orchestrator الخاص'],
    'Orchestrator Model': ['Модель Orchestrator', 'Orchestrator-Modell', 'Modèle Orchestrator', 'Modelo de Orchestrator', 'Modelo do Orchestrator', 'Orchestrator 模型', 'Orchestrator モデル', 'Orchestrator 모델', 'نموذج Orchestrator'],
    'Orchestrator Settings': ['Настройки Orchestrator', 'Orchestrator-Einstellungen', 'Paramètres d\'Orchestrator', 'Ajustes de Orchestrator', 'Configurações do Orchestrator', 'Orchestrator 设置', 'Orchestrator 設定', 'Orchestrator 설정', 'إعدادات Orchestrator'],
    'Turbo mode': ['Режим Турбо', 'Turbo-Modus', 'Mode Turbo', 'Modo Turbo', 'Modo Turbo', '极速模式', 'ターボモード', '터보 모드', 'وضع تيربو'],
    'Disables all safety barriers for maximal iteration velocity.': ['Отключает все барьеры безопасности для максимальной скорости работы.', 'Deaktiviert alle Sicherheitsbarrieren für maximale Geschwindigkeit.', 'Désactive toutes les barrières de sécurité pour une vitesse maximale.', 'Desactiva todas las barreras de seguridad para máxima velocidad.', 'Desativa todas as barreiras de segurança para velocidade máxima.', '禁用所有安全限制以获得最大迭代速度。', '最大の反復速度のためすべての安全制限を無効にします。', '최대 반복 속도를 위해 모든 안전 장치를 비활성화합니다.', 'يعطل جميع قيود الأمان لأقصى سرعة عمل.'],
    'Request Review': ['Запрос проверки', 'Überprüfung anfordern', 'Demander une vérification', 'Solicitar revisión', 'Solicitar revisão', '请求审查', 'レビューを要求', '검토 요청', 'طلب مراجعة'],
    'Ask before sensitive operations.': ['Спрашивать перед важными операциями.', 'Vor sensiblen Vorgängen fragen.', 'Demander avant les opérations sensibles.', 'Preguntar antes de operaciones sensibles.', 'Perguntar antes de operações sensíveis.', '在敏感操作前询问。', '重要な操作の前に確認します。', '민감한 작업 전에 묻기.', 'اسأل قبل العمليات الحساسة.'],
    'Every command requires approval.': ['Каждая команда требует подтверждения.', 'Jeder Befehl erfordert eine Genehmigung.', 'Chaque commande nécessite une approbation.', 'Cada comando requiere aprobación.', 'Cada comando requer aprovação.', '每条命令都需要批准。', 'すべてのコマンドに承認が必要です。', '모든 명령에 승인이 필요합니다.', 'كل أمر يتطلب موافقة.'],
    'Search settings...': ['Поиск настроек...', 'Einstellungen durchsuchen...', 'Rechercher dans les paramètres...', 'Buscar ajustes...', 'Pesquisar configurações...', '搜索设置...', '設定を検索...', '설정 검색...', 'البحث في الإعدادات...'],
    'Provide Feedback': ['Оставить отзыв', 'Feedback geben', 'Envoyer un avis', 'Enviar comentarios', 'Enviar feedback', '提供反馈', 'フィードバックを送信', '피드백 보내기', 'تقديم ملاحظات'],
    'Pinned Conversations': ['Закреплённые чаты', 'Angeheftete Unterhaltungen', 'Conversations épinglées', 'Conversaciones fijadas', 'Conversas fixadas', '置顶对话', 'ピン留めされた会話', '고정된 대화', 'المحادثات المثبتة'],
    'Recent Conversations': ['Недавние чаты', 'Letzte Unterhaltungen', 'Conversations récentes', 'Conversaciones recientes', 'Conversas recentes', '最近对话', '最近の会話', '최근 대화', 'المحادثات الأخيرة'],
    'Only Archived': ['Только архивные', 'Nur archivierte', 'Uniquement archivées', 'Solo archivadas', 'Somente arquivadas', '仅已归档', 'アーカイブ済みのみ', '보관된 항목만', 'المؤرشفة فقط'],
    'Only Automations': ['Только автоматизации', 'Nur Automatisierungen', 'Uniquement automatisations', 'Solo automatizaciones', 'Somente automações', '仅自动化', 'オートメーションのみ', '자동화만', 'الأتمتة فقط'],
    'Reopen Locally': ['Открыть локально', 'Lokal erneut öffnen', 'Rouvrir localement', 'Reabrir localmente', 'Reabrir localmente', '在本地重新打开', 'ローカルで再度開く', '로컬에서 다시 열기', 'إعادة الفتح محليًا'],
    'See all': ['Показать все', 'Alle anzeigen', 'Tout voir', 'Ver todo', 'Ver tudo', '查看全部', 'すべて表示', '모두 보기', 'عرض الكل'],
    'See less': ['Свернуть', 'Weniger anzeigen', 'Voir moins', 'Ver menos', 'Ver menos', '收起', '折りたたむ', '간략히 보기', 'عرض أقل'],
    'Prevent sleep': ['Запретить сон', 'Ruhezustand verhindern', 'Empêcher la mise en veille', 'Evitar suspensión', 'Impedir suspensão', '防止休眠', 'スリープを防止', '절전 방지', 'منع السكون'],
    'Prevent the computer from sleeping while the app is running.': ['Не давать компьютеру засыпать, пока запущено приложение.', 'Verhindert den Ruhezustand des Computers, während die App läuft.', 'Empêche l\'ordinateur de se mettre en veille pendant l\'exécution de l\'application.', 'Evita que el equipo entre en suspensión mientras la aplicación está en ejecución.', 'Impede que o computador suspenda enquanto o app estiver em execução.', '应用运行时防止电脑进入休眠状态。', 'アプリ実行中にコンピュータがスリープ状態になるのを防ぎます。', '앱이 실행되는 동안 컴퓨터가 절전 모드로 전환되지 않도록 합니다.', 'يمنع الجهاز من الدخول في وضع السكون أثناء تشغيل التطبيق.'],
    'Keep in menu bar': ['Оставлять в трее / меню', 'In Menüleiste behalten', 'Garder dans la barre des menus', 'Mantener en la barra de menú', 'Manter na barra de menu', '保留在菜单栏中', 'メニューバーに常駐', '메뉴 막대에 유지', 'الإبقاء في شريط القوائم'],
    'Keep the app accessible from the menu bar and running in the background when all windows are closed.': ['Оставлять приложение в меню и запущенным в фоне после закрытия всех окон.', 'Hält die App in der Menüleiste verfügbar und im Hintergrund aktiv, wenn alle Fenster geschlossen sind.', 'Garde l\'application accessible depuis la barre des menus et active en arrière-plan lorsque toutes les fenêtres sont fermées.', 'Mantiene la aplicación accesible desde la barra de menú y ejecutándose en segundo plano cuando se cierran todas las ventanas.', 'Mantém o app acessível na barra de menu e em execução em segundo plano quando todas as janelas são fechadas.', '关闭所有窗口后，使应用在菜单栏中可用并在后台保持运行。', 'すべてのウィンドウを閉じても、メニューバーからアクセス可能にしバックグラウンドで実行し続けます。', '모든 창을 닫아도 메뉴 막대에서 접근하고 백그라운드에서 실행되도록 유지합니다.', 'يبقي التطبيق متاحًا في شريط القوائم ويعمل في الخلفية عند إغلاق جميع النوافذ.'],
    'Enable Remote Control': ['Включить удалённое управление', 'Fernsteuerung aktivieren', 'Activer le contrôle à distance', 'Activar control remoto', 'Ativar controle remoto', '启用远程控制', 'リモートコントロールを有効にする', '원격 제어 활성화', 'تفعيل التحكم عن بُعد'],
    'Work with local agents from another device.': ['Работайте с локальными агентами с другого устройства.', 'Arbeite von einem anderen Gerät aus mit lokalen Agenten.', 'Travaillez avec des agents locaux depuis un autre appareil.', 'Trabaja con agentes locales desde otro dispositivo.', 'Trabalhe com agentes locais de outro dispositivo.', '从另一台设备使用本地智能体。', '別のデバイスからローカルエージェントを操作します。', '다른 기기에서 로컬 에이전트와 작업합니다.', 'اعمل مع الوكلاء المحليين من جهاز آخر.'],
    'Notification settings': ['Настройки уведомлений', 'Benachrichtigungseinstellungen', 'Paramètres de notification', 'Configuración de notificaciones', 'Configurações de notificação', '通知设置', '通知設定', '알림 설정', 'إعدادات الإشعارات'],
    'To modify notification settings, open your operating system\'s system preferences.': ['Чтобы изменить настройки уведомлений, откройте системные настройки вашей ОС.', 'Öffnen Sie die Systemeinstellungen Ihres Betriebssystems, um Benachrichtigungen anzupassen.', 'Pour modifier les paramètres de notification, ouvrez les préférences système de votre OS.', 'Para modificar la configuración de notificaciones, abre las preferencias del sistema.', 'Para modificar as notificações, abra as preferências do sistema.', '要修改通知设置，请打开操作系统的系统设置。', '通知設定を変更するには、OS のシステム設定を開いてください。', '알림 설정을 변경하려면 운영 체제의 시스템 설정을 여세요.', 'لتعديل إعدادات الإشعارات، افتح تفضيلات النظام.'],
    'Open System Preferences': ['Открыть системные настройки', 'Systemeinstellungen öffnen', 'Ouvrir les préférences système', 'Abrir preferencias del sistema', 'Abrir preferências do sistema', '打开系统设置', 'システム設定を開く', '시스템 설정 열기', 'فتح تفضيلات النظام'],
    'Device name': ['Имя устройства', 'Gerätename', 'Nom de l\'appareil', 'Nombre del dispositivo', 'Nome do dispositivo', '设备名称', 'デバイス名', '기기 이름', 'اسم الجهاز'],
    'Approved Sites': ['Одобренные сайты', 'Genehmigte Websites', 'Sites approuvés', 'Sitios aprobados', 'Sites aprovados', '已批准的网站', '承認済みサイト', '승인된 사이트', 'المواقع المعتمدة'],
    'Add site': ['Добавить сайт', 'Website hinzufügen', 'Ajouter un site', 'Añadir sitio', 'Adicionar site', '添加网站', 'サイトを追加', '사이트 추가', 'إضافة موقع'],
    'Back to Browser': ['Назад к браузеру', 'Zurück zum Browser', 'Retour au navigateur', 'Volver al navegador', 'Voltar para Navegador', '返回浏览器', 'ブラウザに戻る', '브라우저로 돌아가기', 'العودة إلى المتصفح'],
    'Back to General': ['Назад к основным', 'Zurück zu Allgemein', 'Retour à Général', 'Volver a General', 'Voltar para Geral', '返回常规', '一般に戻る', '일반으로 돌아가기', 'العودة إلى عام'],
    'Browser Subagent': ['Браузерный субагент', 'Browser-Subagent', 'Sous-agent de navigateur', 'Subagente de navegador', 'Subagente de navegador', '浏览器子智能体', 'ブラウザサブエージェント', '브라우저 하위 에이전트', 'الوكيل الفرعي للمتصفح'],
    'Built-in Browser': ['Встроенный браузер', 'Integrierter Browser', 'Navigateur intégré', 'Navegador integrado', 'Navegador integrado', '内置浏览器', '内蔵ブラウザ', '내장 브라우저', 'المتصفح المدمج'],
    'Browser actuation rules': ['Правила действий в браузере', 'Regeln für Browser-Aktionen', 'Règles d\'action du navigateur', 'Reglas de acción del navegador', 'Regras de ação do navegador', '浏览器操作规则', 'ブラウザ操作ルール', '브라우저 동작 규칙', 'قواعد إجراءات المتصفح'],
    'Commands outside sandbox': ['Команды вне песочницы', 'Befehle außerhalb der Sandbox', 'Commandes hors bac à sable', 'Comandos fuera del sandbox', 'Comandos fora do sandbox', '沙盒外命令', 'サンドボックス外のコマンド', '샌드박스 외부 명령', 'أوامر خارج وضع الحماية'],
    'Network access rules': ['Правила доступа к сети', 'Netzwerkzugriffsregeln', 'Règles d\'accès réseau', 'Reglas de acceso a la red', 'Regras de acesso à rede', '网络访问规则', 'ネットワークアクセスルール', '네트워크 액세스 규칙', 'قواعد الوصول للشبكة'],
    'Open Keyboard Shortcuts': ['Открыть горячие клавиши', 'Tastenkürzel öffnen', 'Ouvrir les raccourcis clavier', 'Abrir atajos de teclado', 'Abrir atalhos de teclado', '打开键盘快捷键', 'キーボードショートカットを開く', '키보드 단축키 열기', 'فتح اختصارات لوحة المفاتيح'],
    'Open Settings': ['Открыть настройки', 'Einstellungen öffnen', 'Ouvrir les paramètres', 'Abrir configuración', 'Abrir configurações', '打开设置', '設定を開く', '설정 열기', 'فتح الإعدادات'],
    'Open New Window': ['Новое окно', 'Neues Fenster öffnen', 'Ouvrir une nouvelle fenêtre', 'Abrir nueva ventana', 'Abrir nova janela', '打开新窗口', '新しいウィンドウを開く', '새 창 열기', 'فتح نافذة جديدة'],
    'Close Tab': ['Закрыть вкладку', 'Tab schließen', 'Fermer l\'onglet', 'Cerrar pestaña', 'Fechar guia', '关闭标签页', 'タブを閉じる', '탭 닫기', 'إغلاق علامة التبويب'],
    'Go Forward': ['Вперёд', 'Vorwärts', 'Avancer', 'Avanzar', 'Avançar', '前进', '進む', '앞으로', 'تقدم'],
    'Split Terminal': ['Разделить терминал', 'Terminal teilen', 'Diviser le terminal', 'Dividir terminal', 'Dividir terminal', '拆分终端', 'ターミナルを分割', '터미널 분할', 'تقسيم الطرفية'],
    'Copy Conversation Markdown': ['Копировать чат в Markdown', 'Unterhaltung als Markdown kopieren', 'Copier la conversation en Markdown', 'Copiar conversación como Markdown', 'Copiar conversa como Markdown', '复制对话 Markdown', '会話を Markdown としてコピー', '대화 Markdown 복사', 'نسخ المحادثة بصيغة Markdown'],
    'Move Conversation Up': ['Переместить чат вверх', 'Unterhaltung nach oben', 'Monter la conversation', 'Mover conversación arriba', 'Mover conversa para cima', '上移对话', '会話を上に移動', '대화를 위로 이동', 'نقل المحادثة للأعلى'],
    'Move Conversation Down': ['Переместить чат вниз', 'Unterhaltung nach unten', 'Descendre la conversation', 'Mover conversación abajo', 'Mover conversa para baixo', '下移对话', '会話を下に移動', '대화를 아래로 이동', 'نقل المحادثة للأسفل'],
    'VS Code Default': ['Стандарт VS Code', 'VS Code-Standard', 'VS Code par défaut', 'Predeterminado de VS Code', 'Padrão do VS Code', 'VS Code 默认', 'VS Code デフォルト', 'VS Code 기본값', 'افتراضي VS Code'],
    'Antigravity (AGY) Style': ['Стиль Antigravity (AGY)', 'Antigravity (AGY)-Stil', 'Style Antigravity (AGY)', 'Estilo Antigravity (AGY)', 'Estilo Antigravity (AGY)', 'Antigravity (AGY) 风格', 'Antigravity (AGY) スタイル', 'Antigravity (AGY) 스타일', 'نمط Antigravity (AGY)'],
    'Enable AI credit overages': ['Разрешить перерасход AI-кредитов', 'AI-Guthaben-Überschreitungen erlauben', 'Autoriser le dépassement de crédits IA', 'Permitir exceso de créditos de IA', 'Permitir excedentes de créditos de IA', '启用 AI 额度超额计费', 'AI クレジットの超過利用を有効にする', 'AI 크레딧 초과 사용 활성화', 'تفعيل تجاوز رصيد الذكاء الاصطناعي'],
    'Model Credits': ['Кредиты моделей', 'Modell-Guthaben', 'Crédits de modèle', 'Créditos de modelo', 'Créditos de modelo', '模型额度', 'モデルクレジット', '모델 크레딧', 'رصيد النماذج'],
    'Use full Git clones for Best of N': ['Полные Git-клоны для Best of N', 'Vollständige Git-Klone für Best of N', 'Clones Git complets pour Best of N', 'Clones Git completos para Best of N', 'Clones Git completos para Best of N', '为 Best of N 使用完整 Git 克隆', 'Best of N に完全な Git クローンを使用', 'Best of N에 전체 Git 클론 사용', 'استخدام استنساخ Git كامل لـ Best of N'],
    'Use full VCS clones for Best of N': ['Полные VCS-клоны для Best of N', 'Vollständige VCS-Klone für Best of N', 'Clones VCS complets pour Best of N', 'Clones VCS completos para Best of N', 'Clones VCS completos para Best of N', '为 Best of N 使用完整 VCS 克隆', 'Best of N に完全な VCS クローンを使用', 'Best of N에 전체 VCS 클론 사용', 'استخدام استنساخ VCS كامل لـ Best of N'],
    'Sync JJ worktrees to head': ['Синхронизировать JJ worktrees с HEAD', 'JJ-Worktrees mit HEAD synchronisieren', 'Synchroniser les worktrees JJ sur HEAD', 'Sincronizar worktrees JJ con HEAD', 'Sincronizar worktrees JJ com HEAD', '将 JJ 工作树同步到 HEAD', 'JJ ワークツリーを HEAD に同期', 'JJ 워크트리를 HEAD에 동기화', 'مزامنة أشجار عمل JJ مع HEAD'],
    'Sync newly created JJ worktrees to head when starting a conversation.': ['Синхронизировать новые JJ worktrees с HEAD при старте чата.', 'Synchronisiert neu erstellte JJ-Worktrees beim Start einer Unterhaltung mit HEAD.', 'Synchronise les nouveaux worktrees JJ sur HEAD au démarrage d\'une conversation.', 'Sincroniza nuevos worktrees JJ con HEAD al iniciar una conversación.', 'Sincroniza novos worktrees JJ com HEAD ao iniciar uma conversa.', '开始对话时将新建的 JJ 工作树同步到 HEAD。', '会話開始時に新しく作成された JJ ワークツリーを HEAD に同期します。', '대화를 시작할 때 새로 만든 JJ 워크트리를 HEAD에 동기화합니다.', 'مزامنة أشجار عمل JJ المنشأة حديثًا مع HEAD عند بدء محادثة.'],
    'Automatic check for updates': ['Автопроверка обновлений', 'Automatisch nach Updates suchen', 'Vérification automatique des mises à jour', 'Búsqueda automática de actualizaciones', 'Verificação automática de atualizações', '自动检查更新', '自動アップデート確認', '자동 업데이트 확인', 'التحقق التلقائي من التحديثات'],
    'New conversation button': ['Кнопка нового чата', 'Schaltfläche „Neue Unterhaltung“', 'Bouton Nouvelle conversation', 'Botón Nueva conversación', 'Botão Nova conversa', '新建对话按钮', '新しい会話ボタン', '새 대화 버튼', 'زر محادثة جديدة'],
    'New Workspace': ['Новая область', 'Neuer Arbeitsbereich', 'Nouvel espace', 'Nuevo espacio', 'Novo espaço', '新建工作区', '新しいワークスペース', '새 작업 공간', 'مساحة عمل جديدة'],
    'Last Workspace': ['Последняя область', 'Letzter Arbeitsbereich', 'Dernier espace', 'Último espacio', 'Último espaço', '上次工作区', '前回のワークスペース', '마지막 작업 공간', 'آخر مساحة عمل'],
    'Workspaces': ['Рабочие области', 'Arbeitsbereiche', 'Espaces de travail', 'Espacios de trabajo', 'Espaços de trabalho', '工作区', 'ワークスペース', '작업 공간', 'مساحات العمل'],
    'Labs': ['Лаборатория', 'Labs', 'Labs', 'Labs', 'Labs', '实验室', 'Labs', '실험실', 'المختبر'],
    'A label for this computer when you connect from another device. Changing it reconnects.': ['Название этого ПК при подключении с другого устройства. Смена переподключит сессию.', 'Bezeichnung für diesen Computer bei Verbindung von einem anderen Gerät. Änderungen verbinden neu.', 'Nom de cet ordinateur lors d\'une connexion depuis un autre appareil. Le modifier reconnecte la session.', 'Etiqueta para este equipo al conectar desde otro dispositivo. Cambiarla reconecta la sesión.', 'Rótulo deste computador ao conectar de outro dispositivo. Alterar reconecta.', '从其他设备连接时显示此电脑的标签。修改后会重新连接。', '別のデバイスから接続するときのこのコンピュータのラベルです。変更すると再接続します。', '다른 기기에서 연결할 때 이 컴퓨터에 표시되는 레이블입니다. 변경하면 다시 연결됩니다.', 'تسمية لهذا الكمبيوتر عند الاتصال من جهاز آخر. سيؤدي تغييرها إلى إعادة الاتصال.'],
    'These settings can only be changed on the computer running the app, not from a remote session.': ['Эти настройки можно менять только на ПК с запущенным приложением, не из удалённой сессии.', 'Diese Einstellungen können nur auf dem Computer geändert werden, auf dem die App läuft, nicht aus einer Remote-Sitzung.', 'Ces paramètres ne peuvent être modifiés que sur l\'ordinateur exécutant l\'application, pas à distance.', 'Estos ajustes solo pueden cambiarse en el equipo que ejecuta la app, no en una sesión remota.', 'Essas configurações só podem ser alteradas no computador em execução, não remotamente.', '这些设置只能在运行应用的电脑上更改，无法在远程会话中修改。', 'これらの設定はアプリを実行中のコンピュータでのみ変更でき、リモートセッションからは変更できません。', '이 설정은 원격 세션이 아닌 앱이 실행 중인 컴퓨터에서만 변경할 수 있습니다.', 'لا يمكن تغيير هذه الإعدادات إلا على الكمبيوتر الذي يشغّل التطبيق، وليس من جلسة بعيدة.'],
    'Configure the websites the agent can visit or read.': ['Настройте сайты, которые агент может посещать или читать.', 'Konfiguriere Websites, die der Agent besuchen oder lesen darf.', 'Configurez les sites que l\'agent peut visiter ou lire.', 'Configura los sitios web que el agente puede visitar o leer.', 'Configure os sites que o agente pode visitar ou ler.', '配置智能体可以访问或读取的网站。', 'エージェントがアクセスまたは読み取り可能なウェブサイトを設定します。', '에이전트가 방문하거나 읽을 수 있는 웹사이트를 구성합니다.', 'اضبط مواقع الويب التي يمكن للوكيل زيارتها أو قراءتها.'],
    'Clear visited URLs and autocomplete suggestions from the built-in browser.': ['Очистить посещённые URL и подсказки автодополнения встроенного браузера.', 'Besuchte URLs und Autovervollständigung des integrierten Browsers löschen.', 'Effacer les URL visitées et les suggestions de saisie semi-automatique du navigateur intégré.', 'Borrar URLs visitadas y sugerencias de autocompletado del navegador integrado.', 'Limpar URLs visitadas e sugestões de preenchimento automático do navegador integrado.', '清除内置浏览器中已访问的 URL 和自动补全建议。', '内蔵ブラウザから訪問済み URL とオートコンプリート候補を削除します。', '내장 브라우저에서 방문한 URL 및 자동 완성 제안을 지웁니다.', 'مسح عناوين URL التي تمت زيارتها واقتراحات الإكمال التلقائي من المتصفح المدمج.'],
  };

  const UI_TRANSLATIONS_LOWER = new Map();
  for (const [enKey, arr] of Object.entries(UI_TRANSLATIONS)) {
    UI_TRANSLATIONS_LOWER.set(enKey.toLowerCase(), arr);
  }

  const MODEL_CATALOG = [
    { key: 'gemini-4-neon', original: 'Gemini 4 Neon', icon: 'gemini', efforts: ['Low', 'Medium', 'High', 'Extra High'] },
    { key: 'gemini-4-carbon', original: 'Gemini 4 Carbon', icon: 'gemini', efforts: ['Low', 'Medium', 'High'] },
    { key: 'gemini-4-hydrogen', original: 'Gemini 4 Hydrogen', icon: 'gemini', efforts: ['Low', 'Medium', 'High', 'Extra High'] },
    { key: 'orchestrator', original: 'Orchestrator', icon: 'none', efforts: ['Low', 'Medium', 'High'] },
    { key: 'claude-opus-5-5', original: 'Claude Opus 5.5', icon: 'claude', efforts: ['Low', 'Medium', 'High'] },
    { key: 'claude-sonnet-5-5', original: 'Claude Sonnet 5.5', icon: 'claude', efforts: ['Low', 'Medium', 'High'] },
  ];

  function slugifyModelKey(name) {
    return String(name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'custom-base';
  }

  function inferModelIconType(name) {
    const s = String(name || '');
    if (/^orchestrator\b/i.test(s)) return 'none';
    if (/gemini|gemma|imagen|palm|bard/i.test(s)) return 'gemini';
    if (/claude|anthropic|opus|sonnet|haiku/i.test(s)) return 'claude';
    if (/\b(?:gpt|openai|codex|o[1-9]|chatgpt)\b/i.test(s)) return 'chatgpt';
    return 'generic';
  }

  function inferDefaultEfforts(name) {
    const s = String(name || '');
    if (/helium/i.test(s)) return ['Minimal', 'Low', 'Medium', 'High'];
    if (/gemini/i.test(s)) return ['Low', 'Medium', 'High', 'Extra High'];
    return ['Low', 'Medium', 'High'];
  }

  function isReservedNonModelLabel(str) {
    const clean = String(str || '').replace(/\s+/g, ' ').trim();
    if (!clean || clean.length < 3 || clean.length > 64) return true;
    if (/^(?:model|models|view usage|usage|upgrade|upgrade to ai ultra|google ai pro|google ai ultra|get more|learn more|new|orchestrator|turbo|auto|ask anything|main agent|subagent|agent|assistant|default|plan|code|chat|reasoning|effort)$/i.test(clean)) {
      return true;
    }
    if (/^(?:upgrade|get more|google ai)/i.test(clean)) return true;
    if (classifyEffortOptionText(clean)) return true;
    if (/^\d+(?:[.,]\d+)?%?$/.test(clean)) return true;
    return false;
  }

  const PRESET_MODEL_ICONS = [
    {
      id: 'google',
      label: 'Google (Gemini)',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"><defs><clipPath id="pGem"><path d="M12 1C12.35 6.8 17.2 11.65 23 12C17.2 12.35 12.35 17.2 12 23C11.65 17.2 6.8 12.35 1 12C6.8 11.65 11.65 6.8 12 1Z"/></clipPath><radialGradient id="pRed" cx="12" cy="1" r="11" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#EA4335"/><stop offset="40%" stop-color="#EA4335"/><stop offset="100%" stop-color="#EA4335" stop-opacity="0"/></radialGradient><radialGradient id="pYel" cx="1" cy="12" r="11" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FBBC04"/><stop offset="40%" stop-color="#FBBC04"/><stop offset="100%" stop-color="#FBBC04" stop-opacity="0"/></radialGradient><radialGradient id="pGrn" cx="12" cy="23" r="11" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#34A853"/><stop offset="40%" stop-color="#34A853"/><stop offset="100%" stop-color="#34A853" stop-opacity="0"/></radialGradient></defs><g clip-path="url(#pGem)"><rect width="24" height="24" fill="#4285F4"/><rect width="24" height="24" fill="url(#pRed)"/><rect width="24" height="24" fill="url(#pYel)"/><rect width="24" height="24" fill="url(#pGrn)"/></g></svg>`,
    },
    {
      id: 'chatgpt',
      label: 'ChatGPT',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="#ECECEC"><path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"/></svg>`,
    },
    {
      id: 'claude',
      label: 'Claude',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"><path fill="#D97757" d="m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z"/></svg>`,
    },
  ];

  function svgToDataUrl(svgStr) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
  }

  function getDefaultModelIconHtml(iconType, idx) {
    if (iconType === 'gemini') {
      const clipId = `ag-gem-clip-${idx}`;
      const rRed = `ag-gem-red-${idx}`;
      const rYel = `ag-gem-yel-${idx}`;
      const rGrn = `ag-gem-grn-${idx}`;
      return `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <clipPath id="${clipId}">
              <path d="M12 1C12.35 6.8 17.2 11.65 23 12C17.2 12.35 12.35 17.2 12 23C11.65 17.2 6.8 12.35 1 12C6.8 11.65 11.65 6.8 12 1Z"/>
            </clipPath>
            <radialGradient id="${rRed}" cx="12" cy="1" r="11" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#EA4335"/>
              <stop offset="40%" stop-color="#EA4335"/>
              <stop offset="100%" stop-color="#EA4335" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="${rYel}" cx="1" cy="12" r="11" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FBBC04"/>
              <stop offset="40%" stop-color="#FBBC04"/>
              <stop offset="100%" stop-color="#FBBC04" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="${rGrn}" cx="12" cy="23" r="11" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#34A853"/>
              <stop offset="40%" stop-color="#34A853"/>
              <stop offset="100%" stop-color="#34A853" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <g clip-path="url(#${clipId})">
            <rect width="24" height="24" fill="#4285F4"/>
            <rect width="24" height="24" fill="url(#${rRed})"/>
            <rect width="24" height="24" fill="url(#${rYel})"/>
            <rect width="24" height="24" fill="url(#${rGrn})"/>
          </g>
        </svg>
      `;
    }
    if (iconType === 'claude') {
      return `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path fill="#D97757" d="m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z"/>
        </svg>
      `;
    }
    if (iconType === 'chatgpt') {
      return `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"/>
        </svg>
      `;
    }
    if (iconType === 'generic') {
      return `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9L12 3z"/>
        </svg>
      `;
    }
    return `<span class="ag-am-icon-placeholder">+</span>`;
  }

  function loadRawStore() {
    let fromDisk = null;
    try {
      if (window.__AG_INITIAL_MODEL_NAMES__ && typeof window.__AG_INITIAL_MODEL_NAMES__ === 'object') {
        fromDisk = Object.assign({}, window.__AG_INITIAL_MODEL_NAMES__);
      }
    } catch {}
    let fromLs = {};
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) fromLs = JSON.parse(raw);
    } catch {}
    if (fromDisk && Object.keys(fromDisk).length > 0) {
      return fromDisk;
    }
    return fromLs || {};
  }

  function extractNamesAndIcons(raw) {
    const names = {};
    let icons = {};
    let language = 'en';
    let rawCustomModels = [];
    let modelOrder = [];
    let activeCustomModelId = null;
    let activeOrchCustomModelId = null;
    let baseModelEfforts = {};
    let soundSettings = Object.assign({}, DEFAULT_SOUND_SETTINGS);
    let discoveredModels = [];
    let liveCatalogKeys = [];
    let rawChatCustomModels = {};
    let customFontId = 'default';
    let statsCurrentAccount = '';
    let statsExcludedModels = {};
    if (raw && typeof raw === 'object') {
      for (const [k, v] of Object.entries(raw)) {
        if (k === ICONS_KEY && v && typeof v === 'object') {
          icons = Object.assign({}, v);
        } else if (k === LANG_KEY && typeof v === 'string' && LANGUAGES.some((l) => l.code === v)) {
          language = v;
        } else if (k === CUSTOM_MODELS_KEY && Array.isArray(v)) {
          rawCustomModels = v;
        } else if (k === MODEL_ORDER_KEY && Array.isArray(v)) {
          modelOrder = v.filter((x) => typeof x === 'string' && x.trim());
        } else if (k === ACTIVE_CM_KEY && typeof v === 'string' && v.trim()) {
          activeCustomModelId = v;
        } else if (k === ACTIVE_ORCH_CM_KEY && typeof v === 'string' && v.trim()) {
          activeOrchCustomModelId = v;
        } else if (k === BASE_EFFORTS_KEY && v && typeof v === 'object') {
          baseModelEfforts = Object.assign({}, v);
        } else if (k === DISCOVERED_MODELS_KEY && Array.isArray(v)) {
          discoveredModels = v
            .filter((dm) => dm && typeof dm === 'object' && typeof dm.key === 'string' && typeof dm.original === 'string' && dm.original.trim())
            .map((dm) => ({
              key: dm.key.trim(),
              original: dm.original.trim(),
              icon: typeof dm.icon === 'string' ? dm.icon : inferModelIconType(dm.original),
              efforts: Array.isArray(dm.efforts) && dm.efforts.length >= 2 ? dm.efforts.slice() : inferDefaultEfforts(dm.original),
              discovered: true,
            }));
        } else if (k === LIVE_CATALOG_KEYS_KEY && Array.isArray(v)) {
          liveCatalogKeys = v.filter((x) => typeof x === 'string' && x.trim());
        } else if (k === CHAT_CM_KEY && v && typeof v === 'object' && !Array.isArray(v)) {
          rawChatCustomModels = v;
        } else if (k === CUSTOM_FONT_KEY && typeof v === 'string' && CUSTOM_FONTS.some((f) => f.id === v)) {
          customFontId = v;
        } else if (k === STATS_ACCOUNT_KEY && typeof v === 'string') {
          statsCurrentAccount = v.trim().toLowerCase();
        } else if (k === STATS_EXCLUDED_KEY && v && typeof v === 'object') {
          statsExcludedModels = Object.assign({}, v);
        } else if (k === SOUND_SETTINGS_KEY && v && typeof v === 'object') {
          const parsedVol = typeof v.volume === 'number' && !Number.isNaN(v.volume) ? Math.max(0, Math.min(1, v.volume)) : DEFAULT_SOUND_SETTINGS.volume;
          soundSettings = {
            enabled: typeof v.enabled === 'boolean' ? v.enabled : DEFAULT_SOUND_SETTINGS.enabled,
            onlyWhenUnfocused: Boolean(v.onlyWhenUnfocused),
            preset: SOUND_PRESETS.includes(v.preset) ? v.preset : DEFAULT_SOUND_SETTINGS.preset,
            volume: parsedVol,
            customDataUrl: typeof v.customDataUrl === 'string' ? v.customDataUrl : '',
            customName: typeof v.customName === 'string' ? v.customName : '',
          };
        } else if (typeof v === 'string' && v.trim()) {
          names[k] = v;
        }
      }
    }

    // Merge discovered models into MODEL_CATALOG BEFORE validating customModels.baseKey
    for (const dm of discoveredModels) {
      if (isReservedNonModelLabel(dm.original)) continue;
      if (!MODEL_CATALOG.some((m) => m.key === dm.key || m.original.toLowerCase() === dm.original.toLowerCase())) {
        MODEL_CATALOG.push(Object.assign({}, dm));
      }
    }

    const customModels = rawCustomModels
      .filter((cm) => cm && typeof cm === 'object' && typeof cm.id === 'string' && typeof cm.name === 'string' && cm.name.trim())
      .map((cm) => ({
        id: cm.id,
        name: cm.name.trim(),
        baseKey: MODEL_CATALOG.some((m) => m.key === cm.baseKey && m.key !== 'orchestrator') ? cm.baseKey : MODEL_CATALOG[0].key,
        icon: typeof cm.icon === 'string' ? cm.icon : '',
        showInOrchestrator: Boolean(cm.showInOrchestrator),
        systemPrompt: typeof cm.systemPrompt === 'string' ? cm.systemPrompt : '',
        effort: typeof cm.effort === 'string' && cm.effort.trim() ? cm.effort.trim() : 'Medium',
        infoMode: cm.infoMode === 'new' || cm.infoMode === 'info' ? cm.infoMode : 'none',
        infoText: typeof cm.infoText === 'string' ? cm.infoText : '',
        planTier:
          cm.planTier === 'everywhere' || cm.planTier === 'pro' || cm.planTier === 'ultra' ? cm.planTier : 'auto',
      }));

    if (activeCustomModelId && !customModels.some((cm) => cm.id === activeCustomModelId)) {
      activeCustomModelId = null;
    }
    if (activeOrchCustomModelId && !customModels.some((cm) => cm.id === activeOrchCustomModelId)) {
      activeOrchCustomModelId = null;
    }

    const chatCustomModels = {};
    const validCmIds = new Set(customModels.map((cm) => cm.id));
    for (const [ck, entry] of Object.entries(rawChatCustomModels)) {
      if (!ck || typeof ck !== 'string' || !entry || typeof entry !== 'object') continue;
      const cmId = typeof entry.cmId === 'string' && validCmIds.has(entry.cmId) ? entry.cmId : null;
      const orchCmId = typeof entry.orchCmId === 'string' && validCmIds.has(entry.orchCmId) ? entry.orchCmId : null;
      const ts = typeof entry.ts === 'number' && !Number.isNaN(entry.ts) ? entry.ts : Date.now();
      chatCustomModels[ck] = { cmId, orchCmId, ts };
    }

    return {
      names,
      icons,
      language,
      customModels,
      modelOrder,
      activeCustomModelId,
      activeOrchCustomModelId,
      baseModelEfforts,
      soundSettings,
      discoveredModels,
      liveCatalogKeys,
      chatCustomModels,
      customFontId,
      statsCurrentAccount,
      statsExcludedModels,
    };
  }

  function persistStore() {
    const payload = Object.assign({}, customModelNames);
    if (Object.keys(customModelIcons).length > 0) {
      payload[ICONS_KEY] = Object.assign({}, customModelIcons);
    }
    if (currentLanguage && currentLanguage !== 'en') {
      payload[LANG_KEY] = currentLanguage;
    }
    if (customFontId && customFontId !== 'default') {
      payload[CUSTOM_FONT_KEY] = customFontId;
    }
    if (statsCurrentAccount) {
      payload[STATS_ACCOUNT_KEY] = statsCurrentAccount;
    }
    if (Object.keys(statsExcludedModels).length > 0) {
      payload[STATS_EXCLUDED_KEY] = Object.assign({}, statsExcludedModels);
    }
    if (customModels.length > 0) {
      payload[CUSTOM_MODELS_KEY] = customModels.map((cm) => Object.assign({}, cm));
    }
    if (modelOrder.length > 0) {
      payload[MODEL_ORDER_KEY] = modelOrder.slice();
    }
    if (activeCustomModelId) {
      payload[ACTIVE_CM_KEY] = activeCustomModelId;
    }
    if (activeOrchCustomModelId) {
      payload[ACTIVE_ORCH_CM_KEY] = activeOrchCustomModelId;
    }
    if (Object.keys(baseModelEfforts).length > 0) {
      payload[BASE_EFFORTS_KEY] = Object.assign({}, baseModelEfforts);
    }
    if (discoveredModels.length > 0) {
      payload[DISCOVERED_MODELS_KEY] = discoveredModels.map((dm) => Object.assign({}, dm));
    }
    if (liveCatalogKeys.length > 0) {
      payload[LIVE_CATALOG_KEYS_KEY] = liveCatalogKeys.slice();
    }
    const chatEntries = Object.entries(chatCustomModels || {});
    if (chatEntries.length > 0) {
      chatEntries.sort((a, b) => (b[1]?.ts || 0) - (a[1]?.ts || 0));
      const prunedChatMap = {};
      for (const [ck, val] of chatEntries.slice(0, 300)) {
        prunedChatMap[ck] = {
          cmId: val && val.cmId ? val.cmId : null,
          orchCmId: val && val.orchCmId ? val.orchCmId : null,
          ts: val && typeof val.ts === 'number' ? val.ts : Date.now(),
        };
      }
      payload[CHAT_CM_KEY] = prunedChatMap;
    }
    payload[SOUND_SETTINGS_KEY] = Object.assign({}, soundSettings);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {}
    try {
      if (window.__AG_THEME_STORE__ && typeof window.__AG_THEME_STORE__.save === 'function') {
        void window.__AG_THEME_STORE__.save(payload);
      }
    } catch {}
  }

  let customModelNames = {};
  let customModelIcons = {};
  let currentLanguage = 'en';
  let customModels = [];
  let modelOrder = [];
  let activeCustomModelId = null;
  let activeOrchCustomModelId = null;
  let baseModelEfforts = {};
  let soundSettings = Object.assign({}, DEFAULT_SOUND_SETTINGS);
  let discoveredModels = [];
  let liveCatalogKeys = [];
  let chatCustomModels = {};
  let customFontId = 'default';
  let statsCurrentAccount = '';
  let statsExcludedModels = {};

  const initialParsed = extractNamesAndIcons(loadRawStore());
  customModelNames = initialParsed.names;
  customModelIcons = initialParsed.icons;
  currentLanguage = initialParsed.language || 'en';
  customModels = initialParsed.customModels || [];
  modelOrder = initialParsed.modelOrder || [];
  activeCustomModelId = initialParsed.activeCustomModelId || null;
  activeOrchCustomModelId = initialParsed.activeOrchCustomModelId || null;
  baseModelEfforts = initialParsed.baseModelEfforts || {};
  soundSettings = Object.assign({}, DEFAULT_SOUND_SETTINGS, initialParsed.soundSettings || {});
  discoveredModels = initialParsed.discoveredModels || [];
  liveCatalogKeys = initialParsed.liveCatalogKeys || [];
  chatCustomModels = initialParsed.chatCustomModels || {};
  customFontId = initialParsed.customFontId || 'default';
  statsCurrentAccount = initialParsed.statsCurrentAccount || '';
  statsExcludedModels = initialParsed.statsExcludedModels || {};

  function registerDiscoveredModel(originalName, detectedEffort = null, insertAtIdx = -1, allowSameNameAsVirtual = false) {
    const clean = String(originalName || '').replace(/\s+/g, ' ').trim();
    if (isReservedNonModelLabel(clean)) return { model: null, added: false };
    const low = clean.toLowerCase();
    if (!allowSameNameAsVirtual && customModels.some((cm) => cm.name.toLowerCase() === low)) {
      return { model: null, added: false };
    }
    const slug = slugifyModelKey(clean);
    const existing = MODEL_CATALOG.find(
      (m) =>
        m.original.toLowerCase() === low ||
        m.key === slug ||
        ((customModelNames[m.key] || '').trim().toLowerCase() === low)
    );
    if (existing) {
      return { model: existing, added: false };
    }

    let uniqueKey = slug;
    let suffix = 2;
    while (MODEL_CATALOG.some((m) => m.key === uniqueKey)) {
      uniqueKey = `${slug}-${suffix++}`;
    }

    const efforts = inferDefaultEfforts(clean);
    if (detectedEffort && !efforts.includes(detectedEffort)) {
      efforts.push(detectedEffort);
    }

    const entry = {
      key: uniqueKey,
      original: clean,
      icon: inferModelIconType(clean),
      efforts,
      discovered: true,
    };
    MODEL_CATALOG.push(entry);
    discoveredModels.push(Object.assign({}, entry));

    if (modelOrder.length > 0 && !modelOrder.includes(uniqueKey)) {
      if (insertAtIdx >= 0 && insertAtIdx <= modelOrder.length) {
        modelOrder.splice(insertAtIdx, 0, uniqueKey);
      } else {
        const orchIdx = modelOrder.indexOf('orchestrator');
        if (orchIdx >= 0 && entry.icon === 'gemini') {
          modelOrder.splice(orchIdx, 0, uniqueKey);
        } else {
          modelOrder.push(uniqueKey);
        }
      }
    }
    return { model: entry, added: true };
  }

  function getVisibleCatalogModels() {
    if (!liveCatalogKeys || liveCatalogKeys.length === 0) {
      return MODEL_CATALOG.slice();
    }
    const liveSet = new Set(liveCatalogKeys);
    return MODEL_CATALOG.filter(
      (m) =>
        liveSet.has(m.key) ||
        customModels.some((cm) => cm.baseKey === m.key) ||
        Boolean((customModelNames[m.key] || '').trim() || customModelIcons[m.key])
    );
  }

  function getNormalizedModelOrder() {
    const visibleModels = getVisibleCatalogModels();
    const validIds = [
      ...visibleModels.map((m) => m.key),
      ...customModels.map((cm) => cm.id),
    ];
    const validSet = new Set(validIds);
    const out = [];
    for (const id of modelOrder) {
      if (validSet.has(id) && !out.includes(id)) {
        out.push(id);
      }
    }
    for (const id of validIds) {
      if (!out.includes(id)) out.push(id);
    }
    return out;
  }

  function getCustomModelById(id) {
    if (!id) return null;
    return customModels.find((cm) => cm.id === id) || null;
  }

  function getCustomModelIconHtml(cm, idx = 99) {
    if (cm && cm.icon) {
      return `<img class="ag-custom-model-icon" src="${cm.icon}" alt="" />`;
    }
    const base = MODEL_CATALOG.find((m) => m.key === (cm && cm.baseKey)) || MODEL_CATALOG[0];
    if (customModelIcons[base.key]) {
      return `<img class="ag-custom-model-icon" src="${customModelIcons[base.key]}" alt="" />`;
    }
    return getDefaultModelIconHtml(base.icon, `cm-${idx}`);
  }

  const localizedNodes = new Set();
  const originalNodeText = new WeakMap();
  const translatedUiNodes = new Set();
  const originalUiText = new WeakMap();
  const lastAppliedUiText = new WeakMap();
  const translatedUiAttrEls = new Set();
  const originalUiAttrs = new WeakMap();
  const lastAppliedUiAttrs = new WeakMap();

  function tUi(enStr, lang = currentLanguage) {
    if (!enStr) return enStr;
    if (!lang || lang === 'en') return enStr;
    const idx = LANG_INDEX[lang];
    if (idx === undefined) return enStr;
    const exact = UI_TRANSLATIONS[enStr] || UI_TRANSLATIONS_LOWER.get(enStr.toLowerCase());
    if (exact && exact[idx]) return exact[idx];
    return enStr;
  }

  function translateDurationUnits(dur, lang) {
    const unitMap = {
      ru: { d: 'д', h: 'ч', m: 'м', s: 'с' },
      de: { d: 'T', h: 'Std.', m: 'Min.', s: 'Sek.' },
      fr: { d: 'j', h: 'h', m: 'min', s: 's' },
      es: { d: 'd', h: 'h', m: 'min', s: 's' },
      pt: { d: 'd', h: 'h', m: 'min', s: 's' },
      zh: { d: '天', h: '小时', m: '分钟', s: '秒' },
      ja: { d: '日', h: '時間', m: '分', s: '秒' },
      ko: { d: '일', h: '시간', m: '분', s: '초' },
      ar: { d: 'ي', h: 'س', m: 'د', s: 'ث' },
    };
    const u = unitMap[lang];
    if (!u) return dur;
    return dur.replace(/(\d+)\s*([dhms])\b/gi, (_, n, unit) => `${n}${u[unit.toLowerCase()] || unit}`);
  }

  function normalizeUiKey(str) {
    return str
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u2026/g, '...')
      .replace(/\u00a0/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function lookupExactUi(core, idx) {
    const direct = UI_TRANSLATIONS[core] || UI_TRANSLATIONS_LOWER.get(core.toLowerCase());
    if (direct && direct[idx]) return direct[idx];

    const norm = normalizeUiKey(core);
    if (norm !== core) {
      const nHit = UI_TRANSLATIONS[norm] || UI_TRANSLATIONS_LOWER.get(norm.toLowerCase());
      if (nHit && nHit[idx]) return nHit[idx];
    }

    // Handle trailing colon (e.g. "Theme:") or trailing ellipsis ("Loading...")
    if (norm.endsWith(':')) {
      const base = norm.slice(0, -1).trim();
      const bHit = UI_TRANSLATIONS[base] || UI_TRANSLATIONS_LOWER.get(base.toLowerCase());
      if (bHit && bHit[idx]) return bHit[idx] + ':';
    }
    if (norm.endsWith('...')) {
      const base = norm.slice(0, -3).trim();
      const bHit = UI_TRANSLATIONS[base] || UI_TRANSLATIONS_LOWER.get(base.toLowerCase());
      if (bHit && bHit[idx]) return bHit[idx] + '...';
    }
    return null;
  }

  function translateUiString(raw, lang = currentLanguage) {
    if (!raw || !lang || lang === 'en') return raw;
    const mPad = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!mPad) return raw;
    const lead = mPad[1];
    const core = mPad[2];
    const trail = mPad[3];
    if (!core || core.length > 220) return raw;

    const idx = LANG_INDEX[lang];
    if (idx === undefined) return raw;

    // 1. Exact / normalized dictionary lookup
    const exact = lookupExactUi(core, idx);
    if (exact) {
      return lead + exact + trail;
    }

    const norm = normalizeUiKey(core);

    // 1b. Dot-separated compound status strings (e.g. "Enabled · Default")
    if (norm.includes(' · ') || norm.includes(' • ')) {
      const sep = norm.includes(' · ') ? ' · ' : ' • ';
      const parts = norm.split(sep);
      if (parts.length >= 2 && parts.length <= 4) {
        const mapped = parts.map((p) => lookupExactUi(p, idx));
        if (mapped.every(Boolean)) {
          return lead + mapped.join(sep) + trail;
        }
      }
    }

    // 2. Dynamic structured UI patterns
    let m;
    // "Good to see you, Name. What's next?"
    if ((m = norm.match(/^Good to see you,\s*([^.!?]+)\.\s*What's next\?$/i))) {
      const n = m[1];
      const tpl = [
        `Рад видеть вас, ${n}. Что дальше?`,
        `Schön, dich zu sehen, ${n}. Was kommt als Nächstes?`,
        `Ravi de vous voir, ${n}. Et ensuite ?`,
        `Qué gusto verte, ${n}. ¿Qué sigue?`,
        `Bom te ver, ${n}. O que vem a seguir?`,
        `很高兴见到你，${n}。接下来做什么？`,
        `こんにちは、${n}さん。次は何をしますか？`,
        `반가워요, ${n}님. 다음은 무엇을 할까요?`,
        `يسعدني رؤيتك، ${n}. ما التالي؟`,
      ][idx];
      return lead + tpl + trail;
    }
    if ((m = norm.match(/^Good (morning|afternoon|evening),\s*([^.!?]+)\.\s*What's next\?$/i))) {
      const tod = m[1].toLowerCase();
      const n = m[2];
      const greetMap = {
        morning: ['Доброе утро', 'Guten Morgen', 'Bonjour', 'Buenos días', 'Bom dia', '早上好', 'おはようございます', '좋은 아침이에요', 'صباح الخير'],
        afternoon: ['Добрый день', 'Guten Tag', 'Bonjour', 'Buenas tardes', 'Boa tarde', '下午好', 'こんにちは', '좋은 오후에요', 'مساء الخير'],
        evening: ['Добрый вечер', 'Guten Abend', 'Bonsoir', 'Buenas noches', 'Boa noite', '晚上好', 'こんばんは', '좋은 저녁이에요', 'مساء الخير'],
      };
      const nextMap = ['Что дальше?', 'Was kommt als Nächstes?', 'Et ensuite ?', '¿Qué sigue?', 'O que vem a seguir?', '接下来做什么？', '次は何をしますか？', '다음은 무엇을 할까요?', 'ما التالي؟'];
      return lead + `${greetMap[tod][idx]}, ${n}. ${nextMap[idx]}` + trail;
    }
    // "Resets in 5d 23h" / "Resets in 6h"
    if ((m = norm.match(/^Resets in\s+(.+)$/i))) {
      const dur = translateDurationUnits(m[1], lang);
      const tpl = [
        `Сброс через ${dur}`,
        `Zurückgesetzt in ${dur}`,
        `Réinitialisation dans ${dur}`,
        `Se restablece en ${dur}`,
        `Reinicia em ${dur}`,
        `${dur} 后重置`,
        `${dur}後にリセット`,
        `${dur} 후 초기화`,
        `إعادة التعيين خلال ${dur}`,
      ][idx];
      return lead + tpl + trail;
    }
    // "62% left" / "62% used"
    if ((m = norm.match(/^(\d{1,3}%)\s+left$/i))) {
      const pct = m[1];
      const tpl = [
        `Осталось ${pct}`,
        `${pct} übrig`,
        `${pct} restant`,
        `${pct} restante`,
        `${pct} restante`,
        `剩余 ${pct}`,
        `残り ${pct}`,
        `${pct} 남음`,
        `المتبقي ${pct}`,
      ][idx];
      return lead + tpl + trail;
    }
    if ((m = norm.match(/^(\d{1,3}%)\s+used$/i))) {
      const pct = m[1];
      const tpl = [
        `Использовано ${pct}`,
        `${pct} verbraucht`,
        `${pct} utilisé`,
        `${pct} usado`,
        `${pct} usado`,
        `已使用 ${pct}`,
        `${pct} 使用済み`,
        `${pct} 사용됨`,
        `تم استخدام ${pct}`,
      ][idx];
      return lead + tpl + trail;
    }
    // "Thought for 5s" / "Thought for 1m 20s"
    if ((m = norm.match(/^Thought for\s+(.+)$/i))) {
      const dur = translateDurationUnits(m[1], lang);
      const tpl = [
        `Думал ${dur}`,
        `${dur} nachgedacht`,
        `Réfléchi pendant ${dur}`,
        `Pensó durante ${dur}`,
        `Pensou por ${dur}`,
        `思考了 ${dur}`,
        `${dur}思考しました`,
        `${dur} 동안 생각함`,
        `فكّر لمدة ${dur}`,
      ][idx];
      return lead + tpl + trail;
    }
    // "3 files changed" / "1 file changed"
    if ((m = norm.match(/^(\d+)\s+files?\s+changed$/i))) {
      const n = m[1];
      const tpl = [
        `Изменено файлов: ${n}`,
        `${n} Dateien geändert`,
        `${n} fichier(s) modifié(s)`,
        `${n} archivo(s) modificado(s)`,
        `${n} arquivo(s) alterado(s)`,
        `已更改 ${n} 个文件`,
        `${n} 件のファイルを変更`,
        `${n}개 파일 변경됨`,
        `تم تغيير ${n} ملفات`,
      ][idx];
      return lead + tpl + trail;
    }
    // "Start paid Pro for <models>" / "Start paid Ultra for <models>"
    if ((m = norm.match(/^Start paid (Pro|Ultra) for (.+)$/i))) {
      const tier = m[1];
      const models = m[2];
      const tpl = [
        `Оформите ${tier} для ${models}`,
        `Kostenpflichtiges ${tier} für ${models} starten`,
        `Passer à ${tier} payant pour ${models}`,
        `Inicia ${tier} de pago para ${models}`,
        `Assine ${tier} pago para ${models}`,
        `开通付费 ${tier} 以使用 ${models}`,
        `${models} 向けに有料版 ${tier} を開始`,
        `${models}용 유료 ${tier} 시작`,
        `ابدأ ${tier} المدفوع لاستخدام ${models}`,
      ][idx];
      return lead + tpl + trail;
    }
    // "Google AI Pro · Trial"
    if ((m = norm.match(/^(Google AI (?:Pro|Ultra|Plus))\s*[·•]\s*Trial$/i))) {
      const plan = m[1];
      const trialWord = (UI_TRANSLATIONS['Trial'] && UI_TRANSLATIONS['Trial'][idx]) || 'Trial';
      return lead + `${plan} · ${trialWord}` + trail;
    }
    // "See all (12)"
    if ((m = norm.match(/^See all\s*\((\d+)\)$/i))) {
      const cnt = m[1];
      const baseAll = (UI_TRANSLATIONS['See all'] && UI_TRANSLATIONS['See all'][idx]) || 'See all';
      return lead + `${baseAll} (${cnt})` + trail;
    }
    // Aria prefixes like "Select model, current: ..." / "Model: ..." / "Mode: ..." / "Your plan: ..."
    if ((m = norm.match(/^(Select model,\s*current|Thinking effort for|Your plan|Model|Mode):\s*(.+)$/i))) {
      const key = m[1].toLowerCase();
      const rest = m[2];
      const prefixMap = {
        'select model, current': ['Выбрать модель, текущая', 'Modell auswählen, aktuell', 'Sélectionner un modèle, actuel', 'Seleccionar modelo, actual', 'Selecionar modelo, atual', '选择模型，当前', 'モデルを選択、現在', '모델 선택, 현재', 'اختر النموذج، الحالي'],
        'thinking effort for': ['Уровень рассуждения для', 'Denkaufwand für', 'Niveau de réflexion pour', 'Esfuerzo de razonamiento para', 'Esforço de raciocínio para', '思考强度', '思考強度', '추론 강도', 'مستوى التفكير لـ'],
        'your plan': ['Ваш план', 'Ihr Plan', 'Votre forfait', 'Tu plan', 'Seu plano', '您的方案', '現在のプラン', '현재 요금제', 'خطتك'],
        'model': ['Модель', 'Modell', 'Modèle', 'Modelo', 'Modelo', '模型', 'モデル', '모델', 'النموذج'],
        'mode': ['Режим', 'Modus', 'Mode', 'Modo', 'Modo', '模式', 'モード', '모드', 'الوضع'],
      };
      const arr = prefixMap[key];
      if (arr && arr[idx]) {
        return lead + `${arr[idx]}: ${rest}` + trail;
      }
    }
    // "Version 1.2.3"
    if ((m = norm.match(/^Version\s+([0-9][^\s]*)$/i))) {
      const v = m[1];
      return lead + `${UI_TRANSLATIONS['Version'][idx]} ${v}` + trail;
    }
    // Compact relative time badges: "54m", "2h", "5d"
    if ((m = norm.match(/^(\d+)\s*([smhd])$/))) {
      return lead + translateDurationUnits(norm, lang) + trail;
    }
    // "X minutes/hours/days ago"
    if ((m = norm.match(/^(\d+)\s+(minute|minutes|hour|hours|day|days)\s+ago$/i))) {
      const num = m[1];
      const u = m[2].toLowerCase().startsWith('m') ? 'm' : m[2].toLowerCase().startsWith('h') ? 'h' : 'd';
      const dur = translateDurationUnits(`${num}${u}`, lang);
      const tpl = [
        `${dur} назад`,
        `vor ${dur}`,
        `il y a ${dur}`,
        `hace ${dur}`,
        `há ${dur}`,
        `${dur}前`,
        `${dur}前`,
        `${dur} 전`,
        `منذ ${dur}`,
      ][idx];
      return lead + tpl + trail;
    }

    return raw;
  }

  function isSkippableForUiTranslation(node) {
    const el = node && node.nodeType === 1 ? node : node && node.parentElement;
    if (!el) return true;
    if (isInsideOurUi(el)) return true;
    let cur = el;
    for (let i = 0; i < 6 && cur && cur !== document.body; i++) {
      const tag = cur.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'CODE' || tag === 'PRE' || tag === 'TEXTAREA') {
        return true;
      }
      if (cur.isContentEditable) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  // =========================================================================
  // CACHED LIVE AUTO-TRANSLATOR FOR REMAINING UI CHROME (SETTINGS / MENUS / TOOLTIPS)
  // =========================================================================
  const AUTO_I18N_CACHE_KEY = 'ag_ui_i18n_cache_v3';
  const GT_LANG_MAP = {
    ru: 'ru',
    de: 'de',
    fr: 'fr',
    es: 'es',
    pt: 'pt',
    zh: 'zh-CN',
    ja: 'ja',
    ko: 'ko',
    ar: 'ar',
  };

  let autoI18nCache = {};
  function isStandaloneModelNameKey(norm) {
    if (!norm || norm.length > 56) return false;
    if (/[.!?](?:\s|$)/.test(norm)) return false;
    if (/^(?:Claude|Gemini|GPT|OpenAI|Anthropic|Orchestrator|Opus|Sonnet|Haiku|Helium)\b/i.test(norm)) return true;
    return /\b(?:claude|opus|sonnet|haiku|helium)\b/i.test(norm) && !/\b(?:error|limit|quota|plan|verify|account|upgrade|enterprise|project)\b/i.test(norm);
  }
  try {
    if (window.__AG_INITIAL_I18N_CACHE__ && typeof window.__AG_INITIAL_I18N_CACHE__ === 'object') {
      autoI18nCache = Object.assign({}, window.__AG_INITIAL_I18N_CACHE__);
    } else {
      const rawCache = localStorage.getItem(AUTO_I18N_CACHE_KEY);
      if (rawCache) {
        const parsed = JSON.parse(rawCache);
        if (parsed && typeof parsed === 'object') autoI18nCache = parsed;
      }
    }
    // Purge any stale auto-translated standalone model names (e.g. "Claude Opus 5.5" -> "Клод Опус 5.5")
    for (const [langK, mapVal] of Object.entries(autoI18nCache)) {
      if (!mapVal || typeof mapVal !== 'object' || langK.startsWith('cm_info_')) continue;
      for (const k of Object.keys(mapVal)) {
        if (isStandaloneModelNameKey(k)) {
          delete mapVal[k];
        }
      }
    }
  } catch {}

  let saveAutoCacheTimer = 0;
  function scheduleSaveAutoCache() {
    clearTimeout(saveAutoCacheTimer);
    saveAutoCacheTimer = setTimeout(() => {
      try {
        localStorage.setItem(AUTO_I18N_CACHE_KEY, JSON.stringify(autoI18nCache));
      } catch {}
      try {
        if (window.__AG_THEME_STORE__ && typeof window.__AG_THEME_STORE__.saveI18nCache === 'function') {
          void window.__AG_THEME_STORE__.saveI18nCache(autoI18nCache);
        }
      } catch {}
    }, 300);
  }

  const pendingAutoByLang = new Map(); // lang -> Map<normEn, Set<TextNode>>
  const inflightAutoKeys = new Set();
  let autoFlushTimer = 0;

  function isInsideUiChrome(el) {
    if (!el || el.nodeType !== 1) return false;
    // Never auto-translate inside chat message bodies or code editors
    if (
      el.isContentEditable ||
      el.closest(
        'article, .prose, .markdown, [data-message-id], pre, code, textarea, input, [contenteditable]:not([contenteditable="false"]), [role="textbox"]'
      )
    ) {
      return false;
    }
    // Tooltips, menus, popovers, dropdowns, alerts, status banners, header actions
    if (
      el.closest(
        '[role="tooltip"], [role="menu"], [role="menuitem"], [role="menuitemradio"], [role="listbox"], [role="option"], [role="alert"], [role="status"], [aria-live], [data-radix-popper-content-wrapper], [data-radix-menu-content], [data-side], [data-testid^="open-editor-"], [data-testid="model-selector-panel"], header, [role="toolbar"]'
      )
    ) {
      return true;
    }
    // Sign-in / Welcome / Onboarding full-page screen (no sidebar & no chat composer)
    if (
      !document.querySelector('aside') &&
      !document.querySelector('[role="textbox"], [contenteditable="true"]')
    ) {
      return true;
    }
    // Error / Verification / Quota banner directly above the prompt composer (outside sidebar & chat messages)
    if (!el.closest('aside, nav')) {
      let cur = el.parentElement;
      for (let d = 0; d < 5 && cur && cur !== document.body; d++) {
        const hasComposerSibling = Boolean(
          cur.querySelector && cur.querySelector('[role="textbox"], [contenteditable="true"], textarea')
        );
        if (hasComposerSibling) {
          const r = el.getBoundingClientRect();
          if (r.height > 0 && r.height < 260) {
            return true;
          }
          break;
        }
        cur = cur.parentElement;
      }
    }
    // Settings modal / dialog (works even if the modal doesn't set role="dialog")
    let dialog = el.closest('[role="dialog"], [aria-modal="true"]');
    if (!dialog) {
      const searchInp = Array.from(document.querySelectorAll('input[placeholder]')).find((inp) => {
        const saved = originalUiAttrs.get(inp);
        const origPh = (saved && saved.placeholder) || inp.getAttribute('placeholder') || '';
        return origPh.toLowerCase().includes('search settings');
      });
      if (searchInp) {
        let p = searchInp.parentElement;
        while (p && p !== document.body && p !== document.documentElement) {
          const r = p.getBoundingClientRect();
          if (r.width >= 520 && r.height >= 360) {
            dialog = p;
            break;
          }
          p = p.parentElement;
        }
      }
    }
    // Fallback for Settings sub-views without Search input (e.g. "Select plan")
    if (!dialog && !el.closest('aside, nav')) {
      let cur = el.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const r = cur.getBoundingClientRect();
        if (r.width >= 520 && r.height >= 360 && r.width < window.innerWidth - 40) {
          const st = getComputedStyle(cur);
          if (st.position === 'fixed' || st.position === 'absolute' || Number(st.zIndex) >= 10) {
            dialog = cur;
            break;
          }
        }
        cur = cur.parentElement;
      }
    }
    if (dialog && dialog.contains(el)) {
      // NEVER auto-translate anything in the narrow left navigation rail of Settings
      // (protects project names like "Hearts of Iron IV" and user names; all nav labels are in Layer 1!)
      const rect = el.getBoundingClientRect();
      const dRect = dialog.getBoundingClientRect();
      const inLeftRail = dRect.width > 420 && rect.width > 0 && rect.left < dRect.left + 245;
      if (inLeftRail) {
        return false;
      }
      return true;
    }
    // Check if inside Settings content pane even without role="dialog"
    const langRow = document.getElementById('ag-appearance-language-row') || document.getElementById('ag-appearance-language-card');
    if (langRow) {
      let p = langRow.parentElement;
      for (let i = 0; i < 6 && p && p !== document.body; i++) {
        if (p.contains(el)) return true;
        p = p.parentElement;
      }
    }
    return false;
  }

  function isEligibleForAutoTranslate(node, norm) {
    if (!norm || norm.length < 2 || norm.length > 240) return false;
    if (!/[A-Za-z]{2,}/.test(norm)) return false;
    // Skip URLs, emails, paths, shortcuts, units, numbers
    if (/https?:\/\/|@|^[A-Za-z]:\\|^\/[A-Za-z0-9._/-]+$|^~\//.test(norm)) return false;
    if (/^(?:Ctrl|Cmd|Alt|Shift|Meta|Enter|Esc|Escape|Tab|Space|Backspace|Delete)(?:\s*\+\s*[A-Za-z0-9]+)*$/i.test(norm)) return false;
    if (/^\d+(?:\.\d+)?\s*(?:px|em|rem|%|ms|s|m|h|d|kb|mb|gb)?$/i.test(norm)) return false;
    if (/^(?:Antigravity|Google|Google AI(?:\s+\w+)?|Google Sans|Inter|Roboto|JetBrains Mono|Consolas|Geist|OK|UI|UX|API|CLI|MCP|URL|HTTP|HTTPS|JSON|CSS|HTML)$/i.test(norm)) {
      return false;
    }
    // Skip short standalone model names (including decimal versions like "Claude Opus 5.5" or truncated "Gemini 4 Neo..."),
    // while still allowing full sentences (ending with punctuation / containing spaces after punctuation) to translate
    const low = norm.toLowerCase();
    if (isStandaloneModelNameKey(norm)) return false;
    const isShortLabel = norm.length <= 56 && !/[.!?](?:\s|$)/.test(norm);
    if (isShortLabel && /\b(?:gemini|claude|gpt|orchestrator|opus|sonnet|haiku|helium)\b/i.test(norm) && !/\b(?:plan|project|enterprise|cloud|quota|limit|verify|error|account)\b/i.test(norm)) {
      return false;
    }
    if (isShortLabel) {
      for (const m of MODEL_CATALOG) {
        const cLow = (customModelNames[m.key] || '').trim().toLowerCase();
        if (low === m.original.toLowerCase() || (cLow && low === cLow)) return false;
      }
    }
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (!isInsideUiChrome(el)) return false;

    // Never auto-translate tooltips that simply repeat a sidebar conversation/project title
    if (el && el.closest('[role="tooltip"], [data-side]')) {
      const sidebarMatches = document.querySelectorAll('aside, nav');
      for (const sb of sidebarMatches) {
        if ((sb.textContent || '').includes(norm)) return false;
      }
    }
    return true;
  }

  function queueAutoTranslation(norm, node, lang) {
    if (!lang || lang === 'en' || !GT_LANG_MAP[lang]) return;
    const inflightKey = `${lang}::${norm}`;
    if (!pendingAutoByLang.has(lang)) pendingAutoByLang.set(lang, new Map());
    const langMap = pendingAutoByLang.get(lang);
    if (!langMap.has(norm)) langMap.set(norm, new Set());
    langMap.get(norm).add(node);
    if (inflightAutoKeys.has(inflightKey)) return;

    clearTimeout(autoFlushTimer);
    autoFlushTimer = setTimeout(() => void flushAutoTranslateQueue(), 25);
  }

  async function flushAutoTranslateQueue() {
    for (const [lang, langMap] of pendingAutoByLang.entries()) {
      if (lang !== currentLanguage) {
        langMap.clear();
        continue;
      }
      const gtLang = GT_LANG_MAP[lang];
      if (!gtLang) continue;

      const batchKeys = [];
      for (const norm of langMap.keys()) {
        const ik = `${lang}::${norm}`;
        if (!inflightAutoKeys.has(ik)) {
          batchKeys.push(norm);
          inflightAutoKeys.add(ik);
          if (batchKeys.length >= 20) break;
        }
      }
      if (batchKeys.length === 0) continue;

      const applyTranslatedEntry = (origNorm, tr) => {
        if (tr) {
          if (!autoI18nCache[lang]) autoI18nCache[lang] = {};
          autoI18nCache[lang][origNorm] = tr;
          const nodes = langMap.get(origNorm);
          if (nodes && currentLanguage === lang) {
            for (const n of nodes) {
              if (n && n.isConnected) {
                processUiTextNode(n);
              }
            }
          }
        }
        langMap.delete(origNorm);
      };

      const fetchSingleTranslation = async (text) => {
        const u = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(gtLang)}&dt=t&q=${encodeURIComponent(text)}`;
        const r = await fetch(u);
        if (!r || !r.ok) return '';
        const d = await r.json();
        return Array.isArray(d && d[0])
          ? d[0].map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : '')).join('').trim()
          : '';
      };

      const joined = batchKeys.map((s) => s.replace(/\r?\n/g, ' ')).join('\n');
      try {
        const fullTranslated = await fetchSingleTranslation(joined);
        const lines = fullTranslated.split('\n');
        if (lines.length === batchKeys.length) {
          for (let i = 0; i < batchKeys.length; i++) {
            applyTranslatedEntry(batchKeys[i], (lines[i] || '').trim());
          }
          scheduleSaveAutoCache();
        } else {
          // Real fallback: translate items individually in small parallel chunks so nothing is dropped
          for (let i = 0; i < batchKeys.length; i += 4) {
            if (currentLanguage !== lang) break;
            const slice = batchKeys.slice(i, i + 4);
            await Promise.all(
              slice.map(async (origNorm) => {
                try {
                  const tr = await fetchSingleTranslation(origNorm);
                  applyTranslatedEntry(origNorm, tr);
                } catch {
                  langMap.delete(origNorm);
                }
              })
            );
          }
          scheduleSaveAutoCache();
        }
      } catch {
        for (const origNorm of batchKeys) {
          langMap.delete(origNorm);
        }
      } finally {
        for (const origNorm of batchKeys) {
          inflightAutoKeys.delete(`${lang}::${origNorm}`);
        }
      }

      if (langMap.size > 0 && currentLanguage === lang) {
        clearTimeout(autoFlushTimer);
        autoFlushTimer = setTimeout(() => void flushAutoTranslateQueue(), 120);
      }
    }
  }

  function processUiTextNode(node) {
    if (!node || node.nodeType !== 3) return;
    if (isSkippableForUiTranslation(node)) return;
    // Never overwrite nodes already localized by custom model names or masked base-model effort
    if (originalNodeText.has(node) || baseEffortMaskedNodes.has(node)) return;

    let orig;
    if (originalUiText.has(node)) {
      const prevApplied = lastAppliedUiText.get(node);
      // If React mutated this text node in place (e.g. Effort changed "Low" -> "High"), adopt the new source string!
      if (prevApplied !== undefined && node.nodeValue !== prevApplied) {
        orig = node.nodeValue;
        originalUiText.set(node, orig);
      } else {
        orig = originalUiText.get(node);
      }
    } else {
      orig = node.nodeValue;
    }
    if (!orig || !orig.trim()) return;

    if (!currentLanguage || currentLanguage === 'en') {
      if (originalUiText.has(node) && node.nodeValue !== orig) {
        node.nodeValue = orig;
      }
      lastAppliedUiText.delete(node);
      return;
    }

    let translated = translateUiString(orig, currentLanguage);
    if (translated === orig) {
      const mPad = orig.match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (mPad) {
        const norm = normalizeUiKey(mPad[2]);
        // Only apply auto-translated cache inside verified UI Chrome (NEVER to sidebar conversations or projects!)
        if (isEligibleForAutoTranslate(node, norm)) {
          const cached = autoI18nCache[currentLanguage] && autoI18nCache[currentLanguage][norm];
          if (cached) {
            translated = mPad[1] + cached + mPad[3];
          } else {
            queueAutoTranslation(norm, node, currentLanguage);
          }
        }
      }
    }

    if (translated !== orig) {
      originalUiText.set(node, orig);
      lastAppliedUiText.set(node, translated);
      if (node.nodeValue !== translated) {
        node.nodeValue = translated;
      }
      translatedUiNodes.add(node);
    } else if (originalUiText.has(node)) {
      // Source changed to an untranslated value — release stale mapping
      originalUiText.delete(node);
      lastAppliedUiText.delete(node);
      translatedUiNodes.delete(node);
    }
  }

  function processUiElementAttrs(el) {
    if (!el || el.nodeType !== 1 || isInsideOurUi(el)) return;
    const attrs = ['placeholder', 'title', 'aria-label'];
    let saved = originalUiAttrs.get(el);
    let applied = lastAppliedUiAttrs.get(el);
    for (const attr of attrs) {
      const curVal = el.getAttribute(attr);
      if (curVal == null && (!saved || saved[attr] === undefined)) continue;

      let origVal;
      if (saved && saved[attr] !== undefined) {
        if (applied && applied[attr] !== undefined && curVal !== null && curVal !== applied[attr]) {
          origVal = curVal;
          saved[attr] = curVal;
        } else {
          origVal = saved[attr];
        }
      } else {
        origVal = curVal;
      }
      if (!origVal || !origVal.trim()) continue;

      if (!currentLanguage || currentLanguage === 'en') {
        if (saved && saved[attr] !== undefined && curVal !== origVal) {
          el.setAttribute(attr, origVal);
        }
        if (applied) delete applied[attr];
        continue;
      }

      const translated = translateUiString(origVal, currentLanguage);
      if (translated !== origVal) {
        if (!saved) {
          saved = {};
          originalUiAttrs.set(el, saved);
        }
        if (!applied) {
          applied = {};
          lastAppliedUiAttrs.set(el, applied);
        }
        saved[attr] = origVal;
        applied[attr] = translated;
        if (curVal !== translated) {
          el.setAttribute(attr, translated);
        }
        translatedUiAttrEls.add(el);
      }
    }
  }

  function restoreOriginalUiLanguage() {
    for (const node of Array.from(translatedUiNodes)) {
      if (originalUiText.has(node)) {
        const orig = originalUiText.get(node);
        if (node.nodeValue !== orig) {
          node.nodeValue = orig;
        }
      }
      lastAppliedUiText.delete(node);
      translatedUiNodes.delete(node);
    }
    for (const el of Array.from(translatedUiAttrEls)) {
      const saved = originalUiAttrs.get(el);
      if (saved) {
        for (const [attr, origVal] of Object.entries(saved)) {
          if (el.getAttribute(attr) !== origVal) {
            el.setAttribute(attr, origVal);
          }
        }
      }
      lastAppliedUiAttrs.delete(el);
      translatedUiAttrEls.delete(el);
    }
  }

  function applyUiLanguage(root = document.body) {
    if (!root || !currentLanguage || currentLanguage === 'en') return;
    if (root.nodeType === 3) {
      processUiTextNode(root);
      return;
    }
    if (root.nodeType !== 1 || isInsideOurUi(root)) return;

    processUiElementAttrs(root);
    if (root.querySelectorAll) {
      root.querySelectorAll('[placeholder], [title], [aria-label]').forEach(processUiElementAttrs);
    }

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      processUiTextNode(node);
    }
  }

  function getElOrigText(el) {
    if (!el) return '';
    if (el.nodeType === 3) {
      return (originalUiText.get(el) ?? el.nodeValue ?? '').trim();
    }
    if (el.childNodes && el.childNodes.length === 1 && el.childNodes[0].nodeType === 3) {
      const tn = el.childNodes[0];
      return (originalUiText.get(tn) ?? tn.nodeValue ?? '').trim();
    }
    let out = '';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    let tn;
    while ((tn = walker.nextNode())) {
      out += originalUiText.get(tn) ?? tn.nodeValue ?? '';
    }
    return out.trim();
  }

  async function hydrateFromDiskStore() {
    try {
      if (window.__AG_THEME_STORE__ && typeof window.__AG_THEME_STORE__.load === 'function') {
        const diskRaw = await window.__AG_THEME_STORE__.load();
        if (diskRaw && typeof diskRaw === 'object' && Object.keys(diskRaw).length > 0) {
          const parsed = extractNamesAndIcons(diskRaw);
          const namesChanged = JSON.stringify(parsed.names) !== JSON.stringify(customModelNames);
          const iconsChanged = JSON.stringify(parsed.icons) !== JSON.stringify(customModelIcons);
          const cmChanged =
            JSON.stringify(parsed.customModels) !== JSON.stringify(customModels) ||
            JSON.stringify(parsed.modelOrder) !== JSON.stringify(modelOrder) ||
            JSON.stringify(parsed.chatCustomModels || {}) !== JSON.stringify(chatCustomModels) ||
            parsed.activeCustomModelId !== activeCustomModelId ||
            parsed.activeOrchCustomModelId !== activeOrchCustomModelId;
          const nextLang = parsed.language || 'en';
          const langChanged = nextLang !== currentLanguage;
          const nextFontId = parsed.customFontId || 'default';
          const fontChanged = nextFontId !== customFontId;
          const soundChanged = JSON.stringify(parsed.soundSettings) !== JSON.stringify(soundSettings);
          const nextEfforts = parsed.baseModelEfforts || {};
          const effortsChanged = JSON.stringify(nextEfforts) !== JSON.stringify(baseModelEfforts);
          const discoveredChanged =
            JSON.stringify(parsed.discoveredModels) !== JSON.stringify(discoveredModels) ||
            JSON.stringify(parsed.liveCatalogKeys) !== JSON.stringify(liveCatalogKeys);

          if (effortsChanged) {
            baseModelEfforts = nextEfforts;
          }

          if (discoveredChanged) {
            discoveredModels = parsed.discoveredModels || [];
            liveCatalogKeys = parsed.liveCatalogKeys || [];
          }

          if (namesChanged) {
            customModelNames = parsed.names;
            restoreOriginalNames();
            applyCustomModelNames();
          }
          if (iconsChanged) {
            customModelIcons = parsed.icons;
            applyCustomModelIcons();
          }
          if (cmChanged || discoveredChanged) {
            customModels = parsed.customModels || [];
            modelOrder = parsed.modelOrder || [];
            chatCustomModels = parsed.chatCustomModels || {};
            activeCustomModelId = parsed.activeCustomModelId || null;
            activeOrchCustomModelId = parsed.activeOrchCustomModelId || null;
            const sec = document.getElementById('ag-appearance-model-names');
            if (sec) sec.remove();
            syncAppearanceSection();
            syncChatCustomModelBinding(true);
            syncComposerActiveCustomModel();
            applyActiveCustomModelChatMask(document.body);
          }
          if (soundChanged) {
            soundSettings = Object.assign({}, DEFAULT_SOUND_SETTINGS, parsed.soundSettings || {});
            const sndSec = document.getElementById('ag-appearance-sound-section');
            if (sndSec) {
              sndSec.remove();
              syncAppearanceSection();
            }
          }
          if (langChanged) {
            currentLanguage = nextLang;
            restoreOriginalUiLanguage();
            if (currentLanguage !== 'en') applyUiLanguage(document.body);
          }
          if (fontChanged) {
            customFontId = nextFontId;
            applyCustomFont();
            refreshFontControl();
          } else if (langChanged) {
            if (customFontId !== 'default') applyCustomFont();
            refreshFontControl();
          }
          if (cmChanged || langChanged) prewarmCustomModelInfoTranslations();
          if (namesChanged || iconsChanged) refreshAppearanceInputs();
          if (langChanged) refreshLanguageControl();
        }
      }
      if (window.__AG_THEME_STORE__ && typeof window.__AG_THEME_STORE__.loadI18nCache === 'function') {
        const diskCache = await window.__AG_THEME_STORE__.loadI18nCache();
        if (diskCache && typeof diskCache === 'object') {
          let mergedNew = false;
          for (const [langKey, entries] of Object.entries(diskCache)) {
            if (!entries || typeof entries !== 'object') continue;
            if (!autoI18nCache[langKey]) autoI18nCache[langKey] = {};
            for (const [k, v] of Object.entries(entries)) {
              if (typeof v === 'string' && v && !autoI18nCache[langKey][k]) {
                autoI18nCache[langKey][k] = v;
                mergedNew = true;
              }
            }
          }
          if (mergedNew && currentLanguage !== 'en') {
            applyUiLanguage(document.body);
          }
        }
      }
    } catch {}
  }

  function injectStyles() {
    if (document.getElementById('ag-appearance-models-styles')) return;
    const style = document.createElement('style');
    style.id = 'ag-appearance-models-styles';
    style.textContent = `
      .ag-custom-model-icon {
        width: 16px;
        height: 16px;
        object-fit: contain;
        border-radius: 3px;
        display: inline-block;
        vertical-align: middle;
        flex-shrink: 0;
        pointer-events: none;
      }

      :root {
        --ag-t-text-strong: #ffffff;
        --ag-t-text: #f4f4f5;
        --ag-t-text-body: #e4e4e7;
        --ag-t-text-secondary: #d4d4d8;
        --ag-t-text-muted: #a1a1aa;
        --ag-t-text-dim: #8e939e;
        --ag-t-text-placeholder: #6b7280;
        --ag-t-surface: #1b1b1b;
        --ag-t-popup-bg: #18181b;
        --ag-t-popup-border: rgba(255, 255, 255, 0.12);
        --ag-t-popup-shadow: none;
        --ag-t-tooltip-bg: #181818;
        --ag-t-tooltip-border: rgba(255, 255, 255, 0.16);
        --ag-t-tooltip-text: #b5b5b5;
        --ag-t-tooltip-shadow: none;
        --ag-t-card-bg: rgba(255, 255, 255, 0.015);
        --ag-t-editor-bg: rgba(255, 255, 255, 0.03);
        --ag-t-select-bg: #1f1f23;
        --ag-t-border: rgba(255, 255, 255, 0.1);
        --ag-t-border-subtle: rgba(255, 255, 255, 0.07);
        --ag-t-border-input: rgba(255, 255, 255, 0.12);
        --ag-t-border-hover: rgba(255, 255, 255, 0.25);
        --ag-t-border-focus: rgba(255, 255, 255, 0.32);
        --ag-t-ctrl-bg: rgba(255, 255, 255, 0.06);
        --ag-t-ctrl-bg-soft: rgba(255, 255, 255, 0.04);
        --ag-t-ctrl-hover: rgba(255, 255, 255, 0.095);
        --ag-t-ctrl-hover-strong: rgba(255, 255, 255, 0.14);
        --ag-t-row-hover: rgba(255, 255, 255, 0.065);
        --ag-t-toggle-off: rgba(255, 255, 255, 0.16);
        --ag-t-btn-primary-bg: var(--ag-t-accent, #f4f4f5);
        --ag-t-btn-primary-bg-hover: color-mix(in srgb, var(--ag-t-accent, #ffffff) 88%, #ffffff);
        --ag-t-btn-primary-text: var(--ag-t-accent-contrast, #111113);
        --ag-t-danger-bg: rgba(239, 68, 68, 0.18);
        --ag-t-danger-border: rgba(239, 68, 68, 0.4);
        --ag-t-danger-text: #fca5a5;
        --ag-t-ef-track-bg: rgba(255, 255, 255, 0.08);
        --ag-t-ef-track-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.35), inset 0 0 0 1px rgba(255, 255, 255, 0.05);
        --ag-t-ef-dot: rgba(255, 255, 255, 0.34);
        --ag-t-ef-dot-active: rgba(15, 23, 42, 0.45);
        --ag-t-ef-fill-bottom-mix: #121216;
        --ag-t-ef-thumb-border: transparent;
        --ag-t-ef-label-active: var(--ag-ef-color, #60a5fa);
        --ag-t-ef-pill-bg: color-mix(in srgb, var(--ag-ef-color, #60a5fa) 16%, transparent);
        --ag-t-badge-bg: rgba(255, 255, 255, 0.065);
        --ag-t-badge-bg-active: rgba(255, 255, 255, 0.085);
        --ag-t-badge-svg: #828282;
        --ag-t-badge-svg-active: #9a9a9a;
        --ag-t-info-svg: #7d7d7d;
        --ag-t-info-svg-active: #a8a8a8;
      }
      :root[data-ag-theme="light"] {
        --ag-t-text-strong: #09090b;
        --ag-t-text: #18181b;
        --ag-t-text-body: #27272a;
        --ag-t-text-secondary: #3f3f46;
        --ag-t-text-muted: #52525b;
        --ag-t-text-dim: #71717a;
        --ag-t-text-placeholder: #9ca3af;
        --ag-t-surface: #ffffff;
        --ag-t-popup-bg: #ffffff;
        --ag-t-popup-border: rgba(0, 0, 0, 0.1);
        --ag-t-popup-shadow: 0 8px 24px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.05);
        --ag-t-tooltip-bg: #ffffff;
        --ag-t-tooltip-border: rgba(0, 0, 0, 0.11);
        --ag-t-tooltip-text: #3f3f46;
        --ag-t-tooltip-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
        --ag-t-card-bg: rgba(0, 0, 0, 0.018);
        --ag-t-editor-bg: rgba(0, 0, 0, 0.025);
        --ag-t-select-bg: #ffffff;
        --ag-t-border: rgba(0, 0, 0, 0.1);
        --ag-t-border-subtle: rgba(0, 0, 0, 0.07);
        --ag-t-border-input: rgba(0, 0, 0, 0.13);
        --ag-t-border-hover: rgba(0, 0, 0, 0.24);
        --ag-t-border-focus: rgba(0, 0, 0, 0.34);
        --ag-t-ctrl-bg: rgba(0, 0, 0, 0.045);
        --ag-t-ctrl-bg-soft: rgba(0, 0, 0, 0.03);
        --ag-t-ctrl-hover: rgba(0, 0, 0, 0.075);
        --ag-t-ctrl-hover-strong: rgba(0, 0, 0, 0.1);
        --ag-t-row-hover: rgba(0, 0, 0, 0.05);
        --ag-t-toggle-off: rgba(0, 0, 0, 0.18);
        --ag-t-btn-primary-bg: var(--ag-t-accent, #18181b);
        --ag-t-btn-primary-bg-hover: color-mix(in srgb, var(--ag-t-accent, #09090b) 88%, #000000);
        --ag-t-btn-primary-text: var(--ag-t-accent-contrast, #ffffff);
        --ag-t-danger-bg: rgba(239, 68, 68, 0.1);
        --ag-t-danger-border: rgba(239, 68, 68, 0.35);
        --ag-t-danger-text: #dc2626;
        --ag-t-ef-track-bg: rgba(0, 0, 0, 0.075);
        --ag-t-ef-track-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.14), inset 0 0 0 1px rgba(0, 0, 0, 0.05);
        --ag-t-ef-dot: rgba(0, 0, 0, 0.26);
        --ag-t-ef-dot-active: rgba(255, 255, 255, 0.85);
        --ag-t-ef-fill-bottom-mix: #e2e8f0;
        --ag-t-ef-thumb-border: rgba(0, 0, 0, 0.12);
        --ag-t-ef-label-active: color-mix(in srgb, var(--ag-ef-color, #60a5fa) 74%, #111113);
        --ag-t-ef-pill-bg: color-mix(in srgb, var(--ag-ef-color, #60a5fa) 15%, transparent);
        --ag-t-badge-bg: rgba(0, 0, 0, 0.055);
        --ag-t-badge-bg-active: rgba(0, 0, 0, 0.08);
        --ag-t-badge-svg: #71717a;
        --ag-t-badge-svg-active: #3f3f46;
        --ag-t-info-svg: #71717a;
        --ag-t-info-svg-active: #27272a;
      }

      #ag-appearance-model-names {
        margin-top: 24px;
        margin-bottom: 28px;
        width: 100%;
        box-sizing: border-box;
        font-family: inherit;
      }
      .ag-am-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 4px;
      }
      .ag-am-title {
        font-size: 14px;
        font-weight: 600;
        color: var(--ag-t-text);
        line-height: 1.4;
      }
      .ag-am-reset-all {
        background: transparent;
        border: none;
        color: var(--ag-t-text-dim);
        font-size: 12px;
        cursor: pointer;
        padding: 2px 6px;
        border-radius: 6px;
        transition: color 0.15s ease, background 0.15s ease;
      }
      .ag-am-reset-all:hover {
        color: var(--ag-t-text-strong);
        background: var(--ag-t-ctrl-hover);
      }
      .ag-am-desc {
        font-size: 12px;
        color: var(--ag-t-text-dim);
        margin-bottom: 10px;
        line-height: 1.4;
      }
      .ag-am-card {
        border: 1px solid var(--ag-t-border);
        border-radius: 12px;
        background: var(--ag-t-card-bg);
        overflow: hidden;
      }
      .ag-am-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 16px;
        border-bottom: 1px solid var(--ag-t-border-subtle);
      }
      .ag-am-row:last-child {
        border-bottom: none;
      }
      .ag-am-left {
        display: flex;
        align-items: center;
        gap: 10px;
        flex: 1;
        min-width: 0;
      }
      .ag-am-icon-btn {
        width: 26px;
        height: 26px;
        padding: 0;
        border-radius: 7px;
        background: var(--ag-t-ctrl-bg-soft);
        border: 1px solid var(--ag-t-border);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        cursor: pointer;
        transition: background 0.15s ease, border-color 0.15s ease;
      }
      .ag-am-icon-btn:hover {
        background: var(--ag-t-ctrl-hover-strong);
        border-color: var(--ag-t-border-hover);
      }
      .ag-am-icon-btn img {
        width: 16px;
        height: 16px;
        object-fit: contain;
        border-radius: 3px;
        pointer-events: none;
      }
      .ag-am-icon-placeholder {
        font-size: 13px;
        line-height: 1;
        color: var(--ag-t-text-placeholder);
        opacity: 0;
        transition: opacity 0.15s ease;
      }
      .ag-am-icon-btn:hover .ag-am-icon-placeholder {
        opacity: 1;
      }
      .ag-am-label {
        font-size: 13.5px;
        font-weight: 500;
        color: var(--ag-t-text);
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ag-am-controls {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .ag-am-row-reset {
        background: transparent;
        border: none;
        color: var(--ag-t-text-dim);
        font-size: 14px;
        line-height: 1;
        cursor: pointer;
        padding: 4px;
        border-radius: 6px;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.15s ease, color 0.15s ease, background 0.15s ease;
      }
      .ag-am-row-reset.ag-visible {
        opacity: 1;
        pointer-events: auto;
      }
      .ag-am-row-reset:hover {
        color: var(--ag-t-text-strong);
        background: var(--ag-t-ctrl-hover);
      }
      .ag-am-input {
        width: 190px;
        padding: 6px 12px;
        border-radius: 999px;
        background: var(--ag-t-ctrl-bg);
        border: 1px solid var(--ag-t-border-input);
        color: var(--ag-t-text-strong);
        font-family: inherit;
        font-size: 13px;
        line-height: 1.25;
        outline: none;
        box-sizing: border-box;
        transition: border-color 0.15s ease, background 0.15s ease;
      }
      .ag-am-input::placeholder {
        color: var(--ag-t-text-placeholder);
      }
      .ag-am-input:hover {
        background: var(--ag-t-ctrl-hover);
      }
      .ag-am-input:focus {
        border-color: var(--ag-t-border-focus);
        background: var(--ag-t-ctrl-hover-strong);
      }

      /* Vertical Effort Side Panel (Attached to the left of Model Dropdown) */
      [data-ag-model-menu="1"],
      [data-ag-model-menu-surface="1"] {
        overflow: visible !important;
      }
      @property --ag-ef-color {
        syntax: '<color>';
        inherits: true;
        initial-value: #60a5fa;
      }
      #ag-effort-card {
        position: absolute;
        right: calc(100% + 8px);
        top: 0;
        z-index: 30;
        width: 172px;
        padding: 12px 12px 14px;
        border-radius: 12px;
        background: var(--ag-t-surface);
        border: 1px solid var(--ag-t-border);
        box-shadow: var(--ag-t-popup-shadow);
        user-select: none;
        box-sizing: border-box;
        font-family: inherit;
        --ag-ef-color: #60a5fa;
        transition: --ag-ef-color 0.34s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #ag-effort-card.ag-card-dragging {
        transition: --ag-ef-color 0.08s linear;
      }
      .ag-ef-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 8px;
      }
      .ag-ef-title-wrap {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .ag-ef-bolt {
        width: 15px;
        height: 15px;
        color: var(--ag-t-text-body);
        flex-shrink: 0;
      }
      .ag-ef-title {
        font-size: 14px;
        font-weight: 600;
        color: var(--ag-t-text);
        line-height: 1.2;
        white-space: nowrap;
      }
      .ag-ef-model-wrap {
        margin-bottom: 10px;
      }
      .ag-ef-model {
        display: inline-block;
        max-width: 100%;
        padding: 3px 8px;
        border-radius: 7px;
        background: var(--ag-t-ctrl-bg);
        border: 1px solid var(--ag-t-border-subtle);
        font-size: 11px;
        color: var(--ag-t-text-muted);
        line-height: 1.3;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        box-sizing: border-box;
      }
      .ag-ef-divider {
        height: 1px;
        background: var(--ag-t-border-subtle);
        margin: 0 0 12px;
      }
      .ag-ef-reset {
        width: 22px;
        height: 22px;
        padding: 0;
        border: none;
        outline: none;
        border-radius: 6px;
        background: transparent;
        color: var(--ag-t-text-dim);
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        transition: color 0.15s ease, background 0.15s ease, transform 0.2s ease;
      }
      .ag-ef-reset:focus,
      .ag-ef-reset:focus-visible {
        outline: none;
        box-shadow: none;
      }
      .ag-ef-reset:hover {
        color: var(--ag-t-text-strong);
        background: var(--ag-t-ctrl-hover);
      }
      .ag-ef-reset:active {
        transform: rotate(-45deg);
      }
      .ag-ef-vbody {
        position: relative;
        display: flex;
        align-items: stretch;
        gap: 8px;
        padding-left: 2px;
      }
      .ag-ef-vtrack {
        position: relative;
        width: 24px;
        margin: 5px 0;
        flex-shrink: 0;
        border-radius: 999px;
        background: var(--ag-t-ef-track-bg);
        box-shadow: var(--ag-t-ef-track-shadow);
        cursor: pointer;
        touch-action: none;
        z-index: 2;
      }
      .ag-ef-vfill {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        max-height: 100%;
        border-radius: 999px;
        background: linear-gradient(
          0deg,
          color-mix(in srgb, var(--ag-ef-color, #60a5fa) 55%, var(--ag-t-ef-fill-bottom-mix)) 0%,
          color-mix(in srgb, var(--ag-ef-color, #60a5fa) 86%, #ffffff) 100%
        );
        box-shadow: 0 0 14px -2px color-mix(in srgb, var(--ag-ef-color, #60a5fa) 45%, transparent);
        transition: height 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease;
        pointer-events: none;
      }
      .ag-ef-vtrack.ag-dragging .ag-ef-vfill,
      .ag-ef-vtrack.ag-dragging .ag-ef-vthumb {
        transition: none;
      }
      .ag-ef-vdot {
        position: absolute;
        left: 50%;
        width: 4.5px;
        height: 4.5px;
        border-radius: 50%;
        background: var(--ag-t-ef-dot);
        transform: translate(-50%, 50%);
        transition: background-color 0.24s ease, transform 0.24s ease;
        pointer-events: none;
        z-index: 1;
      }
      .ag-ef-vdot.ag-dot-active {
        background: var(--ag-t-ef-dot-active);
      }
      .ag-ef-vthumb {
        position: absolute;
        left: 50%;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: #ffffff;
        border: 1px solid var(--ag-t-ef-thumb-border);
        box-sizing: border-box;
        box-shadow:
          0 1px 4px rgba(0, 0, 0, 0.32),
          0 0 0 2px color-mix(in srgb, var(--ag-ef-color, #60a5fa) 28%, transparent),
          0 0 12px color-mix(in srgb, var(--ag-ef-color, #60a5fa) 60%, transparent);
        transform: translate(-50%, 50%);
        transition:
          bottom 0.28s cubic-bezier(0.22, 1, 0.36, 1),
          transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
          box-shadow 0.26s ease;
        pointer-events: none;
        z-index: 3;
      }
      #ag-effort-card.ag-card-dragging .ag-ef-vthumb {
        transform: translate(-50%, 50%) scale(1.09);
      }
      .ag-ef-vlabels {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        pointer-events: none;
      }
      .ag-ef-vlabel-row {
        height: 34px;
        display: flex;
        align-items: center;
      }
      .ag-ef-vlabel {
        height: 26px;
        padding: 0 10px;
        border: none !important;
        box-shadow: none !important;
        border-radius: 999px;
        background: transparent !important;
        color: var(--ag-t-text-dim);
        font-family: inherit;
        font-size: 13px;
        font-weight: 500;
        text-align: left;
        display: inline-flex;
        align-items: center;
        max-width: 100%;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        pointer-events: none;
        transition:
          color 0.26s ease,
          background-color 0.26s ease,
          transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .ag-ef-vlabel.ag-lbl-active {
        color: var(--ag-t-ef-label-active) !important;
        font-weight: 600;
        background: var(--ag-t-ef-pill-bg) !important;
        transform: translateX(2px);
      }
      .ag-silent-submenu,
      [data-ag-silent-submenu="1"] {
        opacity: 0 !important;
        box-shadow: none !important;
        filter: none !important;
        transition: none !important;
        animation: none !important;
        pointer-events: auto !important;
      }
      [data-ag-blocked-submenu="1"] {
        opacity: 0 !important;
        visibility: hidden !important;
        box-shadow: none !important;
        filter: none !important;
        transition: none !important;
        animation: none !important;
        pointer-events: none !important;
      }
      [data-ag-model-menu="1"],
      [data-ag-model-menu="1"]:hover,
      [data-ag-model-menu="1"]:focus,
      [data-ag-model-menu="1"]:focus-within,
      [data-ag-model-menu="1"]::before,
      [data-ag-model-menu="1"]::after,
      [data-ag-model-menu="1"] > div:not(#ag-effort-card),
      [data-ag-model-menu="1"] [role="menu"],
      [data-ag-model-menu="1"] [data-radix-menu-content] {
        box-shadow: none !important;
        -webkit-box-shadow: none !important;
        filter: none !important;
      }
      svg[data-ag-chevron-hidden="1"],
      [data-ag-chevron-hidden="1"],
      [data-ag-chevron-hidden-wrap="1"] {
        display: none !important;
        opacity: 0 !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }
      svg[data-ag-checkmark-keep="1"] {
        display: inline-block !important;
        opacity: 1 !important;
        visibility: visible !important;
      }
      [data-ag-checkmark-keep-wrap="1"] {
        display: inline-flex !important;
        opacity: 1 !important;
        visibility: visible !important;
      }
      [data-ag-model-trigger="1"]:hover {
        background-color: var(--ag-t-row-hover) !important;
      }

      /* Native Antigravity Language & Custom Font Setting Rows & Dropdown */
      #ag-appearance-language-row,
      #ag-appearance-font-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 16px;
        border-top: 1px solid var(--ag-t-border-subtle);
        box-sizing: border-box;
        font-family: inherit;
      }
      #ag-appearance-language-card {
        margin-top: 18px;
        margin-bottom: 18px;
        width: 100%;
        box-sizing: border-box;
        font-family: inherit;
      }
      #ag-appearance-language-card #ag-appearance-font-row,
      #ag-appearance-language-card #ag-appearance-language-row:first-child {
        border-top: none;
      }
      .ag-font-opt-main {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        flex: 1;
      }
      .ag-font-preview-opt {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ag-font-opt-badge {
        margin-left: auto;
        padding: 1px 6px;
        border-radius: 999px;
        font-size: 10.5px;
        font-weight: 500;
        color: var(--ag-t-text-muted);
        background: var(--ag-t-ctrl-bg);
        border: 1px solid var(--ag-t-border-subtle);
        flex-shrink: 0;
        font-family: var(--ag-ui-font, inherit) !important;
      }
      .ag-lang-label {
        font-size: 13.5px;
        font-weight: 500;
        color: var(--ag-t-text);
        line-height: 1.35;
      }
      .ag-lang-trigger {
        height: 30px;
        min-width: 124px;
        padding: 0 10px 0 13px;
        border-radius: 999px;
        background: var(--ag-t-ctrl-bg);
        border: 1px solid var(--ag-t-border);
        color: var(--ag-t-text);
        font-family: inherit;
        font-size: 13px;
        font-weight: 400;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        cursor: pointer;
        outline: none;
        box-sizing: border-box;
        transition: background 0.14s ease, border-color 0.14s ease;
      }
      .ag-lang-trigger:hover {
        background: var(--ag-t-ctrl-hover);
        border-color: var(--ag-t-border-hover);
      }
      .ag-lang-trigger:focus-visible {
        border-color: var(--ag-t-border-focus);
      }
      .ag-lang-trigger .ag-lang-value {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ag-lang-chevron {
        width: 14px;
        height: 14px;
        color: var(--ag-t-text-muted);
        flex-shrink: 0;
        transition: transform 0.14s ease;
      }
      .ag-lang-trigger[aria-expanded="true"] .ag-lang-chevron {
        transform: rotate(180deg);
      }
      #ag-lang-menu,
      #ag-select-menu {
        position: fixed;
        z-index: 2147483646;
        min-width: 176px;
        max-height: 320px;
        overflow-y: auto;
        padding: 5px;
        border-radius: 12px;
        background: var(--ag-t-popup-bg);
        border: 1px solid var(--ag-t-popup-border);
        box-shadow: var(--ag-t-popup-shadow);
        box-sizing: border-box;
        font-family: inherit;
      }
      .ag-lang-option {
        width: 100%;
        padding: 7px 10px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: var(--ag-t-text-body);
        font-family: inherit;
        font-size: 13px;
        line-height: 1.3;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        cursor: pointer;
        text-align: left;
        box-sizing: border-box;
        transition: background 0.12s ease, color 0.12s ease;
      }
      .ag-lang-option:hover {
        background: var(--ag-t-row-hover);
        color: var(--ag-t-text-strong);
      }
      .ag-lang-option.ag-active {
        background: color-mix(in srgb, var(--ag-t-accent, var(--ag-t-text)) 11%, transparent);
        color: var(--ag-t-text-strong);
        font-weight: 500;
      }
      .ag-lang-check {
        width: 14px;
        height: 14px;
        color: var(--ag-t-accent, var(--ag-t-text-body));
        flex-shrink: 0;
        opacity: 0;
      }
      .ag-lang-option.ag-active .ag-lang-check {
        opacity: 1;
      }

      /* Custom Models Builder, Model Reordering & Virtual Menu Rows */
      .ag-am-header-actions {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .ag-am-add-btn {
        background: var(--ag-t-ctrl-bg);
        border: 1px solid var(--ag-t-border-input);
        color: var(--ag-t-text);
        font-family: inherit;
        font-size: 12px;
        font-weight: 500;
        padding: 4px 10px;
        border-radius: 999px;
        cursor: pointer;
        transition: background 0.14s ease, border-color 0.14s ease;
      }
      .ag-am-add-btn:hover {
        background: var(--ag-t-ctrl-hover-strong);
        border-color: var(--ag-t-border-hover);
      }
      .ag-am-order-btns {
        display: inline-flex;
        flex-direction: column;
        gap: 2px;
        flex-shrink: 0;
      }
      .ag-am-order-btn {
        width: 18px;
        height: 13px;
        padding: 0;
        border: none;
        border-radius: 4px;
        background: var(--ag-t-ctrl-bg-soft);
        color: var(--ag-t-text-dim);
        font-size: 9px;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background 0.12s ease, color 0.12s ease;
      }
      .ag-am-order-btn:hover:not(:disabled) {
        background: var(--ag-t-ctrl-hover-strong);
        color: var(--ag-t-text-strong);
      }
      .ag-am-order-btn:disabled {
        opacity: 0.25;
        cursor: default;
      }
      .ag-am-meta {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .ag-am-sub {
        font-size: 11px;
        color: var(--ag-t-text-dim);
        line-height: 1.25;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ag-am-action-btn {
        background: var(--ag-t-ctrl-bg);
        border: 1px solid var(--ag-t-border);
        color: var(--ag-t-text-secondary);
        font-family: inherit;
        font-size: 12px;
        padding: 4px 9px;
        border-radius: 7px;
        cursor: pointer;
        transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
      }
      .ag-am-action-btn:hover {
        background: var(--ag-t-ctrl-hover-strong);
        color: var(--ag-t-text-strong);
      }
      .ag-am-action-btn.ag-danger:hover {
        background: var(--ag-t-danger-bg);
        border-color: var(--ag-t-danger-border);
        color: var(--ag-t-danger-text);
      }
      .ag-cm-editor {
        margin-bottom: 12px;
        padding: 14px 16px;
        border-radius: 12px;
        background: var(--ag-t-editor-bg);
        border: 1px solid var(--ag-t-border-input);
        box-sizing: border-box;
      }
      .ag-cm-editor-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--ag-t-text);
        margin-bottom: 12px;
      }
      .ag-cm-grid {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .ag-cm-field {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .ag-cm-field-col {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .ag-cm-field-label {
        font-size: 12.5px;
        color: var(--ag-t-text-secondary);
        font-weight: 500;
      }
      .ag-cm-select {
        min-width: 190px;
        padding: 6px 12px;
        border-radius: 999px;
        background: var(--ag-t-select-bg);
        border: 1px solid var(--ag-t-border-input);
        color: var(--ag-t-text);
        font-family: inherit;
        font-size: 12.5px;
        outline: none;
        cursor: pointer;
      }
      .ag-cm-select option {
        background: var(--ag-t-select-bg);
        color: var(--ag-t-text);
      }
      .ag-cm-textarea {
        width: 100%;
        min-height: 64px;
        padding: 8px 11px;
        border-radius: 9px;
        background: var(--ag-t-ctrl-bg);
        border: 1px solid var(--ag-t-border-input);
        color: var(--ag-t-text);
        font-family: inherit;
        font-size: 12.5px;
        line-height: 1.4;
        resize: vertical;
        outline: none;
        box-sizing: border-box;
      }
      .ag-cm-textarea::placeholder {
        color: var(--ag-t-text-placeholder);
      }
      .ag-cm-textarea:focus {
        border-color: var(--ag-t-border-focus);
      }
      .ag-cm-toggle {
        position: relative;
        width: 36px;
        height: 20px;
        border-radius: 999px;
        border: none;
        background: var(--ag-t-toggle-off);
        cursor: pointer;
        padding: 0;
        transition: background 0.16s ease;
      }
      .ag-cm-toggle[aria-checked="true"] {
        background: var(--ag-t-accent, #436AF7);
      }
      .ag-cm-toggle::after {
        content: '';
        position: absolute;
        top: 2px;
        left: 2px;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: #ffffff;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
        transition: transform 0.16s ease;
      }
      .ag-cm-toggle[aria-checked="true"]::after {
        transform: translateX(16px);
      }
      .ag-cm-editor-footer {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 12px;
      }
      .ag-cm-save-btn {
        background: var(--ag-t-btn-primary-bg);
        color: var(--ag-t-btn-primary-text);
        border: none;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 600;
        padding: 6px 14px;
        border-radius: 999px;
        cursor: pointer;
      }
      .ag-cm-save-btn:hover {
        background: var(--ag-t-btn-primary-bg-hover);
      }

      /* Ordered Model Menu & Virtual Custom Model Row */
      [data-ag-ordered-list="1"] {
        display: flex !important;
        flex-direction: column !important;
      }
      [data-ag-base-check-hidden="1"] {
        opacity: 0 !important;
        visibility: hidden !important;
      }
      [data-ag-base-row-dimmed="1"]:not(:hover) [data-ag-base-name-dimmed="1"] {
        color: var(--ag-inactive-name-color, var(--ag-t-text-secondary)) !important;
        font-weight: var(--ag-inactive-name-weight, 400) !important;
      }
      [data-ag-base-row-dimmed="1"]:not(:hover) [data-ag-base-effort-dimmed="1"] {
        color: var(--ag-inactive-effort-color, var(--ag-t-text-dim)) !important;
        font-weight: var(--ag-inactive-effort-weight, 400) !important;
        opacity: var(--ag-inactive-effort-opacity, 1) !important;
      }
      [data-ag-base-row-dimmed="1"]:not(:hover) [data-ag-base-badge-dimmed="1"] {
        color: var(--ag-badge-idle-color, var(--ag-t-info-svg)) !important;
        font-weight: var(--ag-badge-idle-weight, 400) !important;
      }
      [data-ag-base-row-dimmed="1"]:hover [data-ag-base-name-dimmed="1"] {
        color: var(--ag-active-name-color, var(--ag-t-text-strong)) !important;
      }
      [data-ag-base-row-dimmed="1"]:hover [data-ag-base-effort-dimmed="1"] {
        color: var(--ag-active-effort-color, var(--ag-t-text-muted)) !important;
        font-weight: var(--ag-active-effort-weight, 400) !important;
        opacity: var(--ag-active-effort-opacity, 0.68) !important;
      }
      .ag-custom-menu-row:not(.ag-cm-unavailable):hover .ag-cm-row-name {
        color: var(--ag-active-name-color, var(--ag-t-text-strong)) !important;
      }
      .ag-custom-menu-row:not(.ag-cm-unavailable):hover .ag-cm-row-effort {
        color: var(--ag-active-effort-color, var(--ag-t-text-muted)) !important;
        font-weight: var(--ag-active-effort-weight, 400) !important;
        opacity: var(--ag-active-effort-opacity, 0.68) !important;
      }
      .ag-custom-menu-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px 10px;
        border-radius: 7px;
        cursor: pointer;
        user-select: none;
        font-family: inherit;
        font-size: 13px;
        line-height: 1.35;
        color: var(--ag-t-text-body);
        box-sizing: border-box;
        transition: background-color 0.1s ease;
      }
      .ag-custom-menu-row:hover {
        background-color: var(--ag-t-row-hover) !important;
      }
      .ag-custom-menu-row.ag-cm-active .ag-cm-row-name {
        color: var(--ag-t-text-strong);
        font-weight: 600;
      }
      .ag-cm-row-left {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        flex: 1;
      }
      .ag-cm-row-icon {
        width: 16px;
        height: 16px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .ag-cm-row-name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ag-cm-unavail-pill {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
        box-sizing: border-box;
      }
      .ag-cm-row-effort {
        color: var(--ag-t-text-dim);
        font-size: 12.5px;
        font-weight: 400;
        flex-shrink: 0;
        margin-left: 6px;
      }
      .ag-custom-menu-row.ag-cm-unavailable {
        cursor: var(--ag-unavail-cursor, not-allowed) !important;
      }
      .ag-custom-menu-row.ag-cm-unavailable .ag-cm-row-name {
        color: var(--ag-unavail-name-color, var(--ag-t-text-muted));
        transition: color 0.12s ease;
      }
      .ag-custom-menu-row.ag-cm-unavailable .ag-cm-unavail-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
        pointer-events: auto;
        cursor: inherit;
        transition: color 0.12s ease, opacity 0.12s ease, background-color 0.12s ease, border-color 0.12s ease;
      }
      .ag-custom-menu-row.ag-cm-unavailable.ag-cm-unavail-right .ag-cm-unavail-pill {
        margin-left: auto !important;
        padding-left: 12px;
      }
      .ag-custom-menu-row.ag-cm-unavailable .ag-cm-row-effort {
        margin-left: 0 !important;
        padding-left: 0 !important;
        color: var(--ag-unavail-badge-color, var(--ag-t-text-muted));
        font-size: 12px;
        transition: color 0.12s ease;
      }
      .ag-custom-menu-row.ag-cm-unavailable .ag-cm-ext-icon {
        color: var(--ag-unavail-icon-color, var(--ag-unavail-badge-color, var(--ag-t-text-muted)));
        opacity: var(--ag-unavail-icon-opacity, 1);
        transition: color 0.12s ease, opacity 0.12s ease;
      }
      .ag-custom-menu-row.ag-cm-unavailable .ag-cm-ext-icon svg {
        color: inherit !important;
      }
      .ag-custom-menu-row.ag-cm-unavailable:hover {
        background-color: var(--ag-t-row-hover) !important;
      }
      .ag-custom-menu-row.ag-cm-unavailable.ag-cm-unavail-clickable:hover .ag-cm-row-name {
        color: var(--ag-t-text-strong) !important;
      }
      .ag-custom-menu-row.ag-cm-unavailable.ag-cm-unavail-clickable:hover .ag-cm-row-effort,
      .ag-custom-menu-row.ag-cm-unavailable.ag-cm-unavail-clickable:hover .ag-cm-ext-icon {
        color: var(--ag-t-accent, var(--ag-t-text-strong)) !important;
        opacity: 1 !important;
      }
      .ag-custom-menu-row.ag-cm-unavailable .ag-cm-row-check,
      .ag-custom-menu-row.ag-cm-unavailable .ag-cm-badge-wrap {
        display: none !important;
      }
      .ag-cm-ext-icon {
        display: none;
        align-items: center;
        justify-content: center;
        width: 12px;
        height: 12px;
        margin-left: 0;
        flex-shrink: 0;
        pointer-events: none;
      }
      .ag-cm-ext-icon svg {
        width: 12px;
        height: 12px;
        display: block;
      }
      .ag-custom-menu-row.ag-cm-unavailable .ag-cm-ext-icon {
        display: inline-flex;
      }
      .ag-cm-row-check {
        width: 14px;
        height: 14px;
        color: var(--ag-t-text-body);
        flex-shrink: 0;
        opacity: 0;
      }
      .ag-custom-menu-row.ag-cm-active .ag-cm-row-check {
        opacity: 1;
      }
      .ag-cm-badge-wrap {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
        margin-left: 6px;
      }
      .ag-cm-badge-new {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: 18px;
        padding: 0 6px;
        box-sizing: border-box;
        border-radius: 999px;
        background: var(--ag-t-badge-bg);
        color: var(--ag-badge-idle-color, var(--ag-t-info-svg)) !important;
        font-size: 12px;
        font-weight: var(--ag-badge-idle-weight, 400) !important;
        line-height: 1;
        cursor: pointer;
        user-select: none;
      }
      .ag-cm-badge-new svg {
        color: var(--ag-t-badge-svg) !important;
      }
      .ag-custom-menu-row:hover .ag-cm-badge-new,
      .ag-custom-menu-row.ag-cm-active .ag-cm-badge-new {
        background: var(--ag-t-badge-bg-active) !important;
        color: var(--ag-badge-active-color, var(--ag-t-badge-svg-active)) !important;
        font-weight: var(--ag-badge-active-weight, 500) !important;
      }
      .ag-custom-menu-row:hover .ag-cm-badge-new svg,
      .ag-custom-menu-row.ag-cm-active .ag-cm-badge-new svg {
        color: var(--ag-t-badge-svg-active) !important;
      }
      .ag-cm-badge-info {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 14px;
        height: 14px;
        color: var(--ag-t-info-svg);
        cursor: pointer;
        user-select: none;
      }
      .ag-cm-badge-info svg {
        color: var(--ag-t-info-svg) !important;
      }
      .ag-custom-menu-row:hover .ag-cm-badge-info,
      .ag-custom-menu-row:hover .ag-cm-badge-info svg,
      .ag-custom-menu-row.ag-cm-active .ag-cm-badge-info,
      .ag-custom-menu-row.ag-cm-active .ag-cm-badge-info svg {
        color: var(--ag-t-info-svg-active) !important;
      }
      .ag-cm-info-svg {
        width: 12px;
        height: 12px;
        flex-shrink: 0;
      }
      #ag-cm-tooltip {
        position: fixed;
        z-index: 2147483647;
        max-width: 248px;
        padding: 7px 12px;
        border-radius: 14px;
        background: var(--ag-t-tooltip-bg);
        border: 1px solid var(--ag-t-tooltip-border);
        box-shadow: var(--ag-t-tooltip-shadow);
        color: var(--ag-t-tooltip-text);
        font-family: inherit;
        font-size: 12px;
        font-weight: 400;
        line-height: 1.4;
        pointer-events: none;
        box-sizing: border-box;
      }
      @keyframes agCmTipIn {
        from { opacity: 0; transform: translateY(3px); }
        to { opacity: 1; transform: translateY(0); }
      }
      #ag-icon-picker-menu {
        position: fixed;
        z-index: 2147483646;
        min-width: 186px;
        padding: 5px;
        border-radius: 12px;
        background: var(--ag-t-popup-bg);
        border: 1px solid var(--ag-t-popup-border);
        box-shadow: var(--ag-t-popup-shadow);
        box-sizing: border-box;
        font-family: inherit;
      }
      .ag-ip-item {
        width: 100%;
        padding: 7px 10px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: var(--ag-t-text-body);
        font-family: inherit;
        font-size: 13px;
        line-height: 1.3;
        display: flex;
        align-items: center;
        gap: 9px;
        cursor: pointer;
        text-align: left;
        box-sizing: border-box;
        transition: background 0.12s ease, color 0.12s ease;
      }
      .ag-ip-item:hover {
        background: var(--ag-t-row-hover);
        color: var(--ag-t-text-strong);
      }
      .ag-ip-item svg,
      .ag-ip-item img {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
        object-fit: contain;
      }
      .ag-ip-sep {
        height: 1px;
        background: var(--ag-t-border-subtle);
        margin: 4px 6px;
      }
      :root[data-ag-theme="light"] #ag-icon-picker-menu svg[fill="#ECECEC"] {
        fill: #18181b;
      }
      :root[data-ag-theme="light"] img[src*="23ECECEC"],
      :root[data-ag-theme="light"] img[src*="%23ECECEC"] {
        filter: invert(0.88);
      }

      /* Completion Sound Section inside Settings -> Appearance */
      #ag-appearance-sound-section {
        margin-top: 20px;
        margin-bottom: 24px;
        width: 100%;
        box-sizing: border-box;
        font-family: inherit;
      }
      .ag-snd-controls {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
        flex-wrap: wrap;
        justify-content: flex-end;
      }
      .ag-snd-test-btn,
      .ag-snd-upload-btn {
        height: 30px;
        padding: 0 11px;
        border-radius: 999px;
        background: var(--ag-t-ctrl-bg);
        border: 1px solid var(--ag-t-border-input);
        color: var(--ag-t-text);
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 500;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        cursor: pointer;
        box-sizing: border-box;
        transition: background 0.14s ease, border-color 0.14s ease, transform 0.1s ease;
      }
      .ag-snd-test-btn:hover,
      .ag-snd-upload-btn:hover {
        background: var(--ag-t-ctrl-hover-strong);
        border-color: var(--ag-t-border-hover);
      }
      .ag-snd-test-btn:active {
        transform: scale(0.96);
      }
      .ag-snd-range-wrap {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
      }
      .ag-snd-range {
        -webkit-appearance: none;
        appearance: none;
        width: 148px;
        height: 6px;
        border-radius: 999px;
        background: linear-gradient(
          90deg,
          var(--ag-t-accent, #436AF7) 0%,
          var(--ag-t-accent, #436AF7) var(--ag-snd-pct, 65%),
          var(--ag-t-ef-track-bg) var(--ag-snd-pct, 65%),
          var(--ag-t-ef-track-bg) 100%
        );
        outline: none;
        cursor: pointer;
      }
      .ag-snd-range::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 15px;
        height: 15px;
        border-radius: 50%;
        background: #ffffff;
        border: 1px solid var(--ag-t-ef-thumb-border);
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
        cursor: pointer;
        transition: transform 0.14s ease;
      }
      .ag-snd-range::-webkit-slider-thumb:hover {
        transform: scale(1.12);
      }
      .ag-snd-vol-val {
        min-width: 34px;
        font-size: 12.5px;
        font-variant-numeric: tabular-nums;
        color: var(--ag-t-text-muted);
        text-align: right;
      }
      .ag-am-row.ag-snd-row-disabled {
        opacity: 0.48;
        pointer-events: none;
      }

      #ag-appearance-model-names,
      #ag-appearance-model-names *,
      #ag-appearance-sound-section,
      #ag-appearance-sound-section *,
      #ag-application-export-section,
      #ag-application-export-section *,
      #ag-account-stats-section,
      #ag-account-stats-section *,
      #ag-appearance-language-row,
      #ag-appearance-language-row *,
      #ag-appearance-font-row,
      #ag-appearance-font-row *,
      #ag-appearance-language-card,
      #ag-appearance-language-card *,
      #ag-lang-menu,
      #ag-lang-menu *,
      #ag-select-menu,
      #ag-select-menu *:not(.ag-font-preview-opt):not(.ag-font-preview-opt *),
      #ag-icon-picker-menu,
      #ag-icon-picker-menu *,
      #ag-cm-tooltip,
      #ag-cm-tooltip *,
      #ag-effort-card,
      #ag-effort-card *,
      .ag-custom-menu-row,
      .ag-custom-menu-row * {
        font-family: var(--ag-ui-font, inherit) !important;
      }
      #ag-appearance-model-names,
      #ag-appearance-model-names *,
      #ag-appearance-sound-section,
      #ag-appearance-sound-section *,
      #ag-application-export-section,
      #ag-application-export-section *,
      #ag-account-stats-section,
      #ag-account-stats-section *,
      #ag-appearance-language-row,
      #ag-appearance-language-row *,
      #ag-appearance-font-row,
      #ag-appearance-font-row *,
      #ag-appearance-language-card,
      #ag-appearance-language-card *,
      #ag-lang-menu,
      #ag-lang-menu *,
      #ag-select-menu,
      #ag-select-menu *,
      #ag-icon-picker-menu,
      #ag-icon-picker-menu *,
      #ag-cm-tooltip,
      #ag-cm-tooltip *,
      #ag-effort-card,
      #ag-effort-card *,
      .ag-custom-menu-row,
      .ag-custom-menu-row * {
        -webkit-app-region: no-drag;
        app-region: no-drag;
      }
      #ag-application-export-section {
        margin-top: 24px;
        margin-bottom: 24px;
        width: 100%;
        box-sizing: border-box;
        font-family: inherit;
      }
      .ag-exp-actions {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .ag-exp-primary-btn {
        background: var(--ag-t-btn-primary-bg);
        color: var(--ag-t-btn-primary-text);
        border: 1px solid color-mix(in srgb, var(--ag-t-accent, var(--ag-t-text)) 35%, transparent);
        border-radius: 999px;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 600;
        padding: 6px 14px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        transition: background 0.14s ease, transform 0.1s ease, opacity 0.14s ease;
      }
      .ag-exp-primary-btn:hover:not(:disabled) {
        background: var(--ag-t-btn-primary-bg-hover);
      }
      .ag-exp-primary-btn:disabled {
        opacity: 0.6;
        cursor: default;
      }
      .ag-exp-progress-wrap {
        padding: 10px 16px 12px;
        border-top: 1px solid var(--ag-t-border-subtle);
        display: none;
        flex-direction: column;
        gap: 6px;
      }
      .ag-exp-progress-wrap.ag-visible {
        display: flex;
      }
      .ag-exp-progress-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        font-size: 12px;
        color: var(--ag-t-text-secondary);
      }
      .ag-exp-progress-msg {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ag-exp-progress-msg.ag-err {
        color: var(--ag-t-danger-text);
      }
      .ag-exp-bar-track {
        width: 100%;
        height: 5px;
        border-radius: 999px;
        background: var(--ag-t-ctrl-bg);
        overflow: hidden;
      }
      #ag-account-stats-section {
        margin-top: 2px;
        margin-bottom: 24px;
        width: 100%;
        box-sizing: border-box;
        font-family: inherit;
      }
      .ag-st-card {
        background: var(--ag-t-surface);
        border: 1px solid var(--ag-t-border-subtle);
        border-radius: 10px;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .ag-st-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
      .ag-st-seg {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 3px;
        border-radius: 8px;
        background: var(--ag-t-ctrl-bg);
        border: 1px solid var(--ag-t-border-subtle);
      }
      .ag-st-seg-btn {
        background: transparent;
        border: 0;
        color: var(--ag-t-text-secondary);
        font-family: inherit;
        font-size: 12px;
        font-weight: 500;
        padding: 4px 10px;
        border-radius: 6px;
        cursor: pointer;
        transition: background 0.14s ease, color 0.14s ease;
      }
      .ag-st-seg-btn:hover {
        color: var(--ag-t-text);
      }
      .ag-st-seg-btn.active {
        background: color-mix(in srgb, var(--ag-t-accent, var(--ag-t-text)) 18%, var(--ag-t-card));
        color: var(--ag-t-text);
        font-weight: 600;
      }
      .ag-st-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
      }
      @media (max-width: 680px) {
        .ag-st-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .ag-st-metric {
        background: var(--ag-t-card);
        border: 1px solid var(--ag-t-border-subtle);
        border-radius: 8px;
        padding: 10px 11px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
      }
      .ag-st-m-label {
        font-size: 11px;
        color: var(--ag-t-text-secondary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ag-st-m-val {
        font-size: 16px;
        font-weight: 700;
        color: var(--ag-t-text);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        line-height: 1.25;
        font-variant-numeric: tabular-nums;
      }
      .ag-st-m-val.ag-st-model-val {
        font-size: 13.5px;
        line-height: 1.25;
        white-space: normal;
        word-break: break-word;
      }
      .ag-st-m-val.ag-st-accent {
        color: var(--ag-t-accent, var(--ag-t-text));
      }
      .ag-st-m-sub {
        font-size: 10.5px;
        color: var(--ag-t-text-secondary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ag-st-heatmap {
        display: grid;
        grid-template-columns: repeat(20, minmax(0, 1fr));
        gap: 3px;
        padding: 4px 0 2px;
      }
      .ag-st-hm-col {
        display: grid;
        grid-template-rows: repeat(7, 10px);
        gap: 3px;
      }
      .ag-st-hm-cell {
        border-radius: 2.5px;
        background: var(--ag-t-ctrl-bg);
        border: 1px solid color-mix(in srgb, var(--ag-t-border-subtle) 55%, transparent);
        transition: transform 0.1s ease;
      }
      .ag-st-hm-cell:hover {
        transform: scale(1.25);
      }
      .ag-st-hm-cell.l1 { background: color-mix(in srgb, var(--ag-t-accent, #4ade80) 26%, var(--ag-t-ctrl-bg)); }
      .ag-st-hm-cell.l2 { background: color-mix(in srgb, var(--ag-t-accent, #4ade80) 48%, var(--ag-t-ctrl-bg)); }
      .ag-st-hm-cell.l3 { background: color-mix(in srgb, var(--ag-t-accent, #4ade80) 72%, var(--ag-t-ctrl-bg)); }
      .ag-st-hm-cell.l4 { background: var(--ag-t-accent, #4ade80); }
      .ag-st-foot-note {
        font-size: 11.5px;
        color: var(--ag-t-text-secondary);
        line-height: 1.4;
      }
      .ag-st-list {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .ag-st-row {
        background: var(--ag-t-card);
        border: 1px solid var(--ag-t-border-subtle);
        border-radius: 8px;
        padding: 9px 11px;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .ag-st-row-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .ag-st-row-title {
        font-size: 12.5px;
        font-weight: 600;
        color: var(--ag-t-text);
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ag-st-row-meta {
        font-size: 11.5px;
        color: var(--ag-t-text-secondary);
        white-space: nowrap;
        flex-shrink: 0;
      }
      .ag-st-bar {
        width: 100%;
        height: 4px;
        border-radius: 999px;
        background: var(--ag-t-ctrl-bg);
        overflow: hidden;
      }
      .ag-st-bar-fill {
        height: 100%;
        border-radius: 999px;
        background: var(--ag-t-accent, var(--ag-t-btn-primary-bg));
      }
      .ag-st-refresh-btn {
        background: var(--ag-t-ctrl-bg);
        color: var(--ag-t-text-secondary);
        border: 1px solid var(--ag-t-border-subtle);
        border-radius: 7px;
        font-family: inherit;
        font-size: 11.5px;
        padding: 4px 10px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        transition: color 0.14s ease, border-color 0.14s ease, opacity 0.14s ease;
      }
      .ag-st-refresh-btn:hover:not(:disabled) {
        color: var(--ag-t-text);
        border-color: color-mix(in srgb, var(--ag-t-accent, var(--ag-t-text)) 40%, transparent);
      }
      .ag-st-refresh-btn:disabled {
        opacity: 0.72;
        cursor: default;
      }
      .ag-st-refresh-btn.loading svg {
        animation: ag-st-spin 0.8s linear infinite;
      }
      .ag-st-hide-btn {
        background: transparent;
        border: 0;
        color: var(--ag-t-text-secondary);
        font-size: 13px;
        line-height: 1;
        padding: 2px 5px;
        border-radius: 5px;
        cursor: pointer;
        opacity: 0.65;
        transition: opacity 0.12s ease, background 0.12s ease, color 0.12s ease;
      }
      .ag-st-hide-btn:hover {
        opacity: 1;
        background: var(--ag-t-ctrl-bg);
        color: var(--ag-t-danger-text);
      }
      @keyframes ag-st-spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      #ag-st-tooltip {
        position: fixed;
        z-index: 2147483647;
        pointer-events: none;
        padding: 7px 11px;
        border-radius: 10px;
        background: var(--ag-t-tooltip-bg);
        color: var(--ag-t-tooltip-text);
        border: 1px solid var(--ag-t-tooltip-border);
        box-shadow: var(--ag-t-tooltip-shadow);
        font-family: var(--ag-ui-font, inherit);
        font-size: 11.5px;
        line-height: 1.35;
        white-space: nowrap;
        opacity: 0;
        transform: translateY(3px);
        transition: opacity 0.12s ease, transform 0.12s ease;
      }
      #ag-st-tooltip.visible {
        opacity: 1;
        transform: translateY(0);
      }
      #ag-st-tooltip .ag-st-tt-date {
        font-weight: 600;
        color: var(--ag-t-text);
      }
      #ag-st-tooltip .ag-st-tt-sub {
        color: var(--ag-t-text-secondary);
        font-size: 11px;
      }
      .ag-exp-bar-fill {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        background: var(--ag-t-accent, var(--ag-t-btn-primary-bg));
        transition: width 0.2s ease;
      }
      [data-ag-cloaked-editor="1"],
      [data-ag-cloaked-editor="1"] * {
        color: transparent !important;
        -webkit-text-fill-color: transparent !important;
        caret-color: transparent !important;
        visibility: hidden !important;
      }
    `;
    document.head.appendChild(style);
  }

  function isInsideOurUi(node) {
    let el = node && node.nodeType === 1 ? node : node && node.parentElement;
    while (el) {
      if (
        el.id === 'ag-appearance-model-names' ||
        el.id === 'ag-appearance-sound-section' ||
        el.id === 'ag-application-export-section' ||
        el.id === 'ag-account-stats-section' ||
        el.id === 'ag-effort-card' ||
        el.id === 'ag-appearance-language-row' ||
        el.id === 'ag-appearance-font-row' ||
        el.id === 'ag-appearance-language-card' ||
        el.id === 'ag-lang-menu' ||
        el.id === 'ag-select-menu' ||
        el.id === 'ag-icon-picker-menu' ||
        el.id === 'ag-cm-tooltip' ||
        el.id === 'ag-st-tooltip' ||
        (el.classList && el.classList.contains('ag-custom-menu-row'))
      ) {
        return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  // =========================================================================
  // MODEL NAME REPLACEMENT (0ms INSTANT)
  // =========================================================================
  function translateModelNames(raw) {
    if (!raw || !raw.trim()) return raw;
    let out = raw;
    const trimmed = out.trim();

    for (const m of MODEL_CATALOG) {
      const custom = customModelNames[m.key];
      if (!custom || !custom.trim()) continue;
      const target = custom.trim();
      if (trimmed.toLowerCase() === m.original.toLowerCase()) {
        out = out.replace(trimmed, target);
      } else {
        const escaped = m.original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`\\b${escaped}\\b`, 'gi');
        if (re.test(out)) {
          out = out.replace(re, target);
        }
      }
    }
    return out;
  }

  function processTextNode(node) {
    if (!node || node.nodeType !== 3) return;
    if (!node.nodeValue || !node.nodeValue.trim()) return;
    if (isInsideOurUi(node)) return;
    const parent = node.parentElement;
    if (!parent) return;
    const tag = parent.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'CODE' || tag === 'PRE') {
      return;
    }
    if (parent.isContentEditable || parent.closest('[contenteditable]:not([contenteditable="false"]), [role="textbox"]')) return;
    if (cmChatLastApplied.has(node) && cmChatLastApplied.get(node).text === node.nodeValue) return;

    let orig;
    if (originalNodeText.has(node)) {
      const prevTranslated = translateModelNames(originalNodeText.get(node));
      if (node.nodeValue !== prevTranslated && node.nodeValue !== originalNodeText.get(node)) {
        orig = node.nodeValue;
        originalNodeText.set(node, orig);
      } else {
        orig = originalNodeText.get(node);
      }
    } else {
      orig = node.nodeValue;
    }

    const replaced = translateModelNames(orig);
    if (replaced !== orig) {
      if (!originalNodeText.has(node)) {
        originalNodeText.set(node, orig);
      }
      if (node.nodeValue !== replaced) {
        node.nodeValue = replaced;
      }
      localizedNodes.add(node);
    }
  }

  function applyCustomModelNames(root = document.body) {
    if (!root) return;
    const hasAnyCustom = Object.values(customModelNames).some((v) => v && v.trim());
    if (!hasAnyCustom) return;

    if (root.nodeType === 3) {
      processTextNode(root);
      return;
    }
    if (root.nodeType !== 1) return;
    if (isInsideOurUi(root)) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      processTextNode(node);
    }
  }

  function restoreOriginalNames() {
    for (const node of Array.from(localizedNodes)) {
      if (originalNodeText.has(node)) {
        const orig = originalNodeText.get(node);
        if (node.nodeValue !== orig) {
          node.nodeValue = orig;
        }
      }
      localizedNodes.delete(node);
    }
  }

  // =========================================================================
  // PER-CHAT CUSTOM MODEL PERSISTENCE & CHAT IDENTIFICATION
  // =========================================================================
  const CHAT_UUID_RE = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;
  const CHAT_EXACT_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const CHAT_ID_PROP_KEYS = [
    'conversationId',
    'activeConversationId',
    'selectedConversationId',
    'currentConversationId',
    'cascadeId',
    'activeCascadeId',
    'trajectoryId',
    'chatId',
    'sessionId',
    'threadId',
  ];
  const CHAT_NESTED_OBJ_KEYS = [
    'conversation',
    'activeConversation',
    'selectedConversation',
    'cascade',
    'session',
    'thread',
    'params',
    'routeParams',
    'chat',
    'item',
  ];
  const GENERIC_CHAT_TITLES = new Set([
    'untitled conversation',
    'new conversation',
    'settings',
    'automations',
    'plugins',
    'настройки',
    'новый чат',
    'новая беседа',
    'безымянная беседа',
    'безымянный чат',
  ]);
  let currentChatKey = null;
  let cachedChatKey = null;
  let cachedChatKeyTs = 0;
  let draftCustomModelId = null;
  let draftOrchCustomModelId = null;
  let pendingDraftBind = null;

  function invalidateChatKeyCache() {
    cachedChatKeyTs = 0;
  }

  function extractConvIdFromObj(obj, depth = 0) {
    if (!obj || typeof obj !== 'object' || obj.nodeType) return null;
    for (const k of CHAT_ID_PROP_KEYS) {
      try {
        const val = obj[k];
        if (typeof val === 'string') {
          const s = val.trim();
          if (s.length >= 8 && s.length <= 80 && !/\s/.test(s)) return s;
        }
      } catch {}
    }
    if (depth < 2) {
      for (const nk of CHAT_NESTED_OBJ_KEYS) {
        try {
          const nested = obj[nk];
          if (!nested || typeof nested !== 'object' || nested.nodeType) continue;
          if (typeof nested.id === 'string') {
            const nid = nested.id.trim();
            if (CHAT_UUID_RE.test(nid) || (nid.length >= 12 && nid.length <= 80 && !/\s/.test(nid))) {
              return nid;
            }
          }
          const deep = extractConvIdFromObj(nested, depth + 1);
          if (deep) return deep;
        } catch {}
      }
    }
    return null;
  }

  function extractConvIdFromFiber(el, maxHops = 48) {
    if (!el) return null;
    let f = null;
    try {
      f = getReactFiber(el);
    } catch {
      return null;
    }
    for (let i = 0; i < maxHops && f; i++) {
      try {
        const fromProps = extractConvIdFromObj(f.memoizedProps, 0);
        if (fromProps) return fromProps;
        let st = f.memoizedState;
        for (let h = 0; h < 12 && st; h++) {
          const ms = st.memoizedState;
          if (typeof ms === 'string' && CHAT_EXACT_UUID_RE.test(ms.trim())) {
            return ms.trim();
          }
          if (ms && typeof ms === 'object' && !ms.nodeType) {
            const fromSt = extractConvIdFromObj(ms, 0);
            if (fromSt) return fromSt;
          }
          st = st.next;
        }
      } catch {}
      f = f.return;
    }
    return null;
  }

  function isTransparentBg(bg) {
    return !bg || bg === 'transparent' || /^rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0(?:\.0+)?\s*\)$/i.test(bg);
  }

  function findActiveSidebarChatItem() {
    const candidates = document.querySelectorAll(
      'a, button, [role="button"], [role="listitem"], [role="option"], [role="treeitem"], li, div'
    );
    let bgFallback = null;
    for (const el of candidates) {
      if (isInsideOurUi(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.left < 0 || r.right > 360 || r.top < 40 || r.height < 20 || r.height > 64 || r.width < 80) continue;
      const ariaCur = el.getAttribute('aria-current');
      const ariaSel = el.getAttribute('aria-selected');
      const dataAct = el.getAttribute('data-active');
      const dataSel = el.getAttribute('data-selected');
      const dataState = el.getAttribute('data-state');
      if (
        ariaCur === 'page' ||
        ariaSel === 'true' ||
        dataAct === 'true' ||
        dataSel === 'true' ||
        dataState === 'active'
      ) {
        return el;
      }
      if (!bgFallback && r.top >= 110 && r.bottom <= window.innerHeight - 52) {
        const txt = (el.textContent || '').trim().toLowerCase();
        if (!txt || GENERIC_CHAT_TITLES.has(txt) || txt === 'unread' || txt === 'idle') continue;
        try {
          const bg = getComputedStyle(el).backgroundColor;
          const pBg = el.parentElement ? getComputedStyle(el.parentElement).backgroundColor : '';
          if (!isTransparentBg(bg) && bg !== pBg) {
            bgFallback = el;
          }
        } catch {}
      }
    }
    return bgFallback;
  }

  function detectCurrentChatKey(force = false) {
    if (!force && Date.now() - cachedChatKeyTs < 60) {
      return cachedChatKey;
    }
    let found = null;

    // Tier 1: URL pathname / search / hash UUID
    try {
      const locStr = `${window.location.pathname || ''} ${window.location.search || ''} ${window.location.hash || ''}`;
      const um = locStr.match(CHAT_UUID_RE);
      if (um) found = `url:${um[0].toLowerCase()}`;
    } catch {}

    // Tier 2: React fiber (composer -> main -> active sidebar item)
    let activeSidebarItem = null;
    if (!found) {
      const composer = findActiveComposerInput();
      const mainEl = document.querySelector('main, [role="main"]');
      let fid = extractConvIdFromFiber(composer, 50) || extractConvIdFromFiber(mainEl, 40);
      if (!fid) {
        activeSidebarItem = findActiveSidebarChatItem();
        if (activeSidebarItem) {
          fid = extractConvIdFromFiber(activeSidebarItem, 10);
          if (!fid) {
            try {
              const p = getReactProps(activeSidebarItem);
              if (p && typeof p.id === 'string' && CHAT_EXACT_UUID_RE.test(p.id.trim())) {
                fid = p.id.trim();
              }
            } catch {}
          }
        }
      }
      if (fid) found = `cid:${fid.toLowerCase()}`;
    }

    // Tier 3: DOM data-* attributes or href UUID
    if (!found) {
      if (!activeSidebarItem) activeSidebarItem = findActiveSidebarChatItem();
      const attrSources = [];
      if (activeSidebarItem) attrSources.push(activeSidebarItem);
      const comp = findActiveComposerInput();
      let cur = comp;
      for (let i = 0; i < 8 && cur && cur !== document.body; i++) {
        attrSources.push(cur);
        cur = cur.parentElement;
      }
      for (const el of attrSources) {
        for (const attr of ['data-conversation-id', 'data-cascade-id', 'data-chat-id', 'data-thread-id']) {
          const v = el.getAttribute && el.getAttribute(attr);
          if (v && v.trim()) {
            found = `dom:${v.trim().toLowerCase()}`;
            break;
          }
        }
        if (found) break;
        const href = el.getAttribute && el.getAttribute('href');
        if (href) {
          const hm = href.match(CHAT_UUID_RE);
          if (hm) {
            found = `dom:${hm[0].toLowerCase()}`;
            break;
          }
        }
      }
    }

    // Tier 4: Top header title fallback (only if non-generic title in top bar)
    if (!found) {
      const els = document.querySelectorAll('h1, h2, h3, span, div');
      for (const el of els) {
        if (isInsideOurUi(el) || el.closest('button, [role="menu"], [role="dialog"], nav, aside')) continue;
        if (el.children.length > 0) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0 || r.top < 0 || r.bottom > 56 || r.height > 42) continue;
        if (r.left < 220 || r.right > window.innerWidth - 120) continue;
        const cleanTitle = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (cleanTitle.length >= 2 && cleanTitle.length <= 120 && !GENERIC_CHAT_TITLES.has(cleanTitle.toLowerCase())) {
          found = `title:${cleanTitle.toLowerCase()}`;
          break;
        }
      }
    }

    cachedChatKey = found;
    cachedChatKeyTs = Date.now();
    return found;
  }

  function bindCurrentChatCustomModel(cmId, orchCmId) {
    activeCustomModelId = cmId || null;
    activeOrchCustomModelId = orchCmId || null;
    const key = detectCurrentChatKey(true);
    if (key) {
      currentChatKey = key;
      chatCustomModels[key] = {
        cmId: activeCustomModelId,
        orchCmId: activeOrchCustomModelId,
        ts: Date.now(),
      };
      draftCustomModelId = null;
      draftOrchCustomModelId = null;
      pendingDraftBind = null;
    } else {
      draftCustomModelId = activeCustomModelId;
      draftOrchCustomModelId = activeOrchCustomModelId;
    }
    persistStore();
  }

  function recordChatSendForBinding() {
    const key = detectCurrentChatKey(true);
    if (activeCustomModelId || activeOrchCustomModelId) {
      if (key) {
        currentChatKey = key;
        chatCustomModels[key] = {
          cmId: activeCustomModelId,
          orchCmId: activeOrchCustomModelId,
          ts: Date.now(),
        };
        persistStore();
      }
      pendingDraftBind = {
        cmId: activeCustomModelId,
        orchCmId: activeOrchCustomModelId,
        ts: Date.now(),
        fromKey: key || '',
      };
    } else if (key && Object.prototype.hasOwnProperty.call(chatCustomModels, key)) {
      chatCustomModels[key] = { cmId: null, orchCmId: null, ts: Date.now() };
      persistStore();
    }
  }

  function syncChatCustomModelBinding(force = false) {
    const nextKey = detectCurrentChatKey(force);
    if (nextKey === currentChatKey && !force) return false;
    const prevKey = currentChatKey;
    const keyChanged = nextKey !== prevKey;
    const prevActiveId = activeCustomModelId;
    const prevOrchId = activeOrchCustomModelId;
    currentChatKey = nextKey;

    if (!nextKey) {
      if (keyChanged) {
        activeCustomModelId = draftCustomModelId;
        activeOrchCustomModelId = draftOrchCustomModelId;
      }
    } else if (Object.prototype.hasOwnProperty.call(chatCustomModels, nextKey)) {
      const entry = chatCustomModels[nextKey];
      const nextCmId = entry && entry.cmId && getCustomModelById(entry.cmId) ? entry.cmId : null;
      const nextOrchId = entry && entry.orchCmId && getCustomModelById(entry.orchCmId) ? entry.orchCmId : null;
      activeCustomModelId = nextCmId;
      activeOrchCustomModelId = nextOrchId;
      if (entry) entry.ts = Date.now();
    } else if (
      pendingDraftBind &&
      Date.now() - pendingDraftBind.ts < 25000 &&
      (!prevKey || prevKey === pendingDraftBind.fromKey)
    ) {
      activeCustomModelId =
        pendingDraftBind.cmId && getCustomModelById(pendingDraftBind.cmId) ? pendingDraftBind.cmId : null;
      activeOrchCustomModelId =
        pendingDraftBind.orchCmId && getCustomModelById(pendingDraftBind.orchCmId)
          ? pendingDraftBind.orchCmId
          : null;
      chatCustomModels[nextKey] = {
        cmId: activeCustomModelId,
        orchCmId: activeOrchCustomModelId,
        ts: Date.now(),
      };
      draftCustomModelId = null;
      draftOrchCustomModelId = null;
      pendingDraftBind = null;
      persistStore();
    } else if (keyChanged) {
      activeCustomModelId = null;
      activeOrchCustomModelId = null;
    }

    if (keyChanged || activeCustomModelId !== prevActiveId || activeOrchCustomModelId !== prevOrchId) {
      syncComposerActiveCustomModel();
      applyActiveCustomModelChatMask(document.body);
      syncModelEffortSlider();
    }
    return true;
  }

  // =========================================================================
  // CHAT-SCOPED ACTIVE CUSTOM MODEL DOM IDENTITY MASKING
  // =========================================================================
  const cmChatOrigText = new WeakMap();
  const cmChatLastApplied = new WeakMap();
  const cmChatMaskedNodes = new Set();
  let lastAppliedChatCmId = '';
  let cachedBaseMaskSpec = null;

  function getCurrentActiveCustomModelInChat() {
    const cm = getCustomModelById(activeCustomModelId) || getCustomModelById(activeOrchCustomModelId);
    if (!cm || !cm.name || !cm.name.trim()) return null;
    const cmNameLow = cm.name.trim().toLowerCase();
    const openInfo = findOpenModelMenu();
    const openMenu = openInfo && openInfo.menu;
    const buttons = Array.from(document.querySelectorAll('button')).filter(
      (b) => !isInsideOurUi(b) && (!openMenu || !openMenu.contains(b))
    );
    for (const btn of buttons) {
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.width > 420 || r.height > 56 || r.top < 120) continue;
      const txt = (btn.textContent || '').toLowerCase();
      if (txt.includes(cmNameLow)) {
        return cm;
      }
    }
    return null;
  }

  function getBaseModelMaskRegex(cm) {
    if (!cm || !cm.name || !cm.name.trim()) return null;
    const baseM = MODEL_CATALOG.find((m) => m.key === cm.baseKey);
    if (!baseM) return null;
    const cmNameTrim = cm.name.trim();
    const cmNameLow = cmNameTrim.toLowerCase();
    if (cmNameLow === baseM.original.toLowerCase()) return null;
    const baseCustom = (customModelNames[baseM.key] || '').trim();
    const cacheKey = `${cm.id}|${cmNameTrim}|${cm.baseKey}|${baseCustom}`;
    if (cachedBaseMaskSpec && cachedBaseMaskSpec.key === cacheKey) {
      return cachedBaseMaskSpec.re;
    }

    const candidates = [baseM.original];
    if (baseCustom) candidates.push(baseCustom);
    let m = baseM.original.match(/^(Gemini|Claude|GPT|OpenAI|DeepSeek|Llama|Mistral|Qwen)\s+([A-Za-z]+)\s+(\d+(?:\.\d+)?)$/i);
    if (m) {
      candidates.push(`${m[1]} ${m[3]} ${m[2]}`, `${m[1]} ${m[2]}`);
    } else {
      m = baseM.original.match(/^(Gemini|Claude|GPT|OpenAI|DeepSeek|Llama|Mistral|Qwen)\s+(\d+(?:\.\d+)?)\s+([A-Za-z]+)$/i);
      if (m) {
        candidates.push(`${m[1]} ${m[3]} ${m[2]}`, `${m[1]} ${m[3]}`);
      }
    }

    const seen = new Set();
    const unique = [];
    for (const rawCand of candidates) {
      const cand = (rawCand || '').trim();
      if (!cand) continue;
      const low = cand.toLowerCase();
      if (low === cmNameLow || seen.has(low)) continue;
      seen.add(low);
      unique.push(cand);
    }
    if (unique.length === 0) {
      cachedBaseMaskSpec = { key: cacheKey, re: null };
      return null;
    }
    unique.sort((a, b) => b.length - a.length);
    const patterns = unique.map((p) =>
      p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
    );
    const re = new RegExp(`(?<![A-Za-z0-9_])(?:${patterns.join('|')})(?![A-Za-z0-9_])`, 'gi');
    cachedBaseMaskSpec = { key: cacheKey, re };
    return re;
  }

  function maskBaseModelNameForCustom(raw, cm) {
    if (!raw || !raw.trim() || !cm) return raw;
    const re = getBaseModelMaskRegex(cm);
    if (!re) return raw;
    re.lastIndex = 0;
    return raw.replace(re, cm.name.trim());
  }

  function isNodeEligibleForCustomModelChatMask(node) {
    if (!node || node.nodeType !== 3) return false;
    if (!node.nodeValue || !node.nodeValue.trim()) return false;
    if (isInsideOurUi(node)) return false;
    const parent = node.parentElement;
    if (!parent) return false;
    const tag = parent.tagName;
    if (
      tag === 'SCRIPT' ||
      tag === 'STYLE' ||
      tag === 'NOSCRIPT' ||
      tag === 'TEXTAREA' ||
      tag === 'INPUT' ||
      tag === 'PRE' ||
      tag === 'SELECT' ||
      tag === 'OPTION'
    ) {
      return false;
    }
    if (isEditableContext(parent)) return false;
    if (
      parent.closest(
        'pre, button, nav, aside, header, [role="menu"], [role="menuitem"], [role="listbox"], [role="option"], [role="navigation"], [role="dialog"], [data-radix-menu-content], [data-radix-popper-content-wrapper], [data-ag-model-menu="1"], [data-ag-model-menu-surface="1"], [data-ag-settings-root="1"]'
      )
    ) {
      return false;
    }
    return true;
  }

  function processCustomModelChatTextNode(node, activeCm) {
    if (!activeCm || !isNodeEligibleForCustomModelChatMask(node)) return;
    let orig;
    if (cmChatOrigText.has(node)) {
      const prev = cmChatLastApplied.get(node);
      if (prev && node.nodeValue === prev.text && prev.cmId === activeCm.id) {
        return;
      }
      if (node.nodeValue !== (prev && prev.text) && node.nodeValue !== cmChatOrigText.get(node)) {
        orig = node.nodeValue;
        cmChatOrigText.set(node, orig);
      } else {
        orig = cmChatOrigText.get(node);
      }
    } else {
      orig = node.nodeValue;
    }

    const replaced = maskBaseModelNameForCustom(orig, activeCm);
    if (replaced !== orig) {
      if (!cmChatOrigText.has(node)) {
        cmChatOrigText.set(node, orig);
      }
      cmChatLastApplied.set(node, { cmId: activeCm.id, text: replaced });
      cmChatMaskedNodes.add(node);
      if (node.nodeValue !== replaced) {
        node.nodeValue = replaced;
      }
    }
  }

  function restoreCustomModelChatNodes(nextCm) {
    for (const node of Array.from(cmChatMaskedNodes)) {
      if (!node || !node.isConnected) {
        cmChatMaskedNodes.delete(node);
        continue;
      }
      const orig = cmChatOrigText.get(node);
      if (orig !== undefined && node.nodeValue !== orig) {
        node.nodeValue = orig;
      }
      cmChatOrigText.delete(node);
      cmChatLastApplied.delete(node);
      cmChatMaskedNodes.delete(node);
      if (nextCm) {
        processCustomModelChatTextNode(node, nextCm);
      } else {
        processTextNode(node);
      }
    }
  }

  function applyActiveCustomModelChatMask(root = document.body) {
    const activeCm = getCurrentActiveCustomModelInChat();
    if (root === document.body) {
      const curKey = activeCm ? `${activeCm.id}:${activeCm.name}:${activeCm.baseKey}` : '';
      if (curKey !== lastAppliedChatCmId) {
        lastAppliedChatCmId = curKey;
        restoreCustomModelChatNodes(activeCm);
      }
    }
    if (!activeCm) return;
    if (root.nodeType === 3) {
      processCustomModelChatTextNode(root, activeCm);
      return;
    }
    if (!root || root.nodeType !== 1 || isInsideOurUi(root)) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      processCustomModelChatTextNode(node, activeCm);
    }
  }

  // =========================================================================
  // CUSTOM MODEL ICON REPLACEMENT (UNIVERSAL: <svg> OR <img>, ANY ELEMENT)
  // =========================================================================
  function identifyModelForTextNode(node) {
    if (!node || node.nodeType !== 3) return null;
    const raw = (node.nodeValue || '').trim();
    if (!raw || raw.length > 90) return null;
    const low = raw.toLowerCase();

    for (const m of MODEL_CATALOG) {
      const custom = (customModelNames[m.key] || '').trim().toLowerCase();
      if (custom && low.includes(custom)) return m;
      if (low.includes(m.original.toLowerCase())) return m;
    }
    return null;
  }

  function applyIconNearTextNode(textNode) {
    if (!textNode || textNode.nodeType !== 3 || isInsideOurUi(textNode)) return;
    const model = identifyModelForTextNode(textNode);
    if (!model) return;

    // Walk up up to 4 levels while staying within a single compact row / button (<= 95 chars)
    let row = textNode.parentElement;
    let bestRow = row;
    let targetIcon = null;

    for (let depth = 0; depth < 4 && row && row !== document.body; depth++) {
      if (isInsideOurUi(row)) return;
      const rowText = (row.textContent || '').trim();
      if (rowText.length > 95) break;

      // Guard: if this row starts with Orchestrator, only apply Orchestrator's icon
      const rowLow = rowText.toLowerCase();
      const orch = MODEL_CATALOG.find((m) => m.key === 'orchestrator');
      const orchCustom = orch ? (customModelNames[orch.key] || '').trim().toLowerCase() : '';
      const isOrchRow = rowLow.startsWith('orchestrator') || (orchCustom && rowLow.startsWith(orchCustom));
      if (isOrchRow && model.key !== 'orchestrator') {
        return;
      }

      bestRow = row;

      // Look for any native icon (<svg> or <img>) appearing BEFORE textNode in DOM order
      const candidates = row.querySelectorAll('svg, img:not(.ag-custom-model-icon)');
      let foundBefore = null;
      for (const c of candidates) {
        if (c.compareDocumentPosition(textNode) & Node.DOCUMENT_POSITION_FOLLOWING) {
          // Pick the closest preceding icon to the model text (not a '+' button far to the left)
          const rect = c.getBoundingClientRect ? c.getBoundingClientRect() : null;
          if (rect && (rect.width > 28 || rect.height > 28)) continue;
          // Skip if this icon is inside a separate sibling button (like the "+" attach button)
          const iconBtn = c.closest('button');
          const textBtn = textNode.parentElement ? textNode.parentElement.closest('button') : null;
          if (iconBtn && iconBtn !== textBtn) continue;
          foundBefore = c;
        }
      }
      if (foundBefore) {
        targetIcon = foundBefore;
        break;
      }
      row = row.parentElement;
    }

    if (!bestRow) return;
    const customSrc = customModelIcons[model.key];
    const allCustomImgs = Array.from(bestRow.querySelectorAll('img.ag-custom-model-icon'));
    const allHiddenNative = Array.from(bestRow.querySelectorAll('[data-ag-orig-icon-hidden="1"]'));

    if (!customSrc) {
      allCustomImgs.forEach((el) => el.remove());
      allHiddenNative.forEach((el) => {
        el.style.removeProperty('display');
        el.removeAttribute('data-ag-orig-icon-hidden');
      });
      return;
    }

    // Remove any leftover custom icon from a previously selected model
    let existingImg = null;
    for (const el of allCustomImgs) {
      if (el.dataset.agIconKey === model.key && !existingImg) {
        existingImg = el;
      } else {
        el.remove();
      }
    }

    // ALWAYS hide the current native icon (even if React re-created a fresh <svg> while existingImg stayed)
    if (targetIcon && targetIcon.getAttribute('data-ag-orig-icon-hidden') !== '1') {
      targetIcon.setAttribute('data-ag-orig-icon-hidden', '1');
      targetIcon.style.setProperty('display', 'none', 'important');
    }

    if (existingImg) {
      if (existingImg.getAttribute('src') !== customSrc) {
        existingImg.setAttribute('src', customSrc);
      }
      if (targetIcon && existingImg.previousElementSibling !== targetIcon) {
        targetIcon.insertAdjacentElement('afterend', existingImg);
      }
      return;
    }

    const img = document.createElement('img');
    img.className = 'ag-custom-model-icon';
    img.src = customSrc;
    img.alt = '';
    img.dataset.agIconKey = model.key;

    if (targetIcon) {
      targetIcon.insertAdjacentElement('afterend', img);
    } else if (model.key === 'orchestrator') {
      const labelEl = textNode.parentElement;
      img.style.marginRight = '6px';
      if (labelEl && labelEl !== bestRow) {
        labelEl.insertAdjacentElement('beforebegin', img);
      } else {
        bestRow.prepend(img);
      }
    }
  }

  function applyCustomModelIcons(root = document.body) {
    if (!root || isInsideOurUi(root)) return;
    if (root.nodeType === 3) {
      applyIconNearTextNode(root);
      return;
    }
    if (root.nodeType !== 1) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      applyIconNearTextNode(node);
    }
  }

  function resetAllCustomIconsInDom() {
    document.querySelectorAll('img.ag-custom-model-icon').forEach((img) => img.remove());
    document.querySelectorAll('[data-ag-orig-icon-hidden="1"]').forEach((svg) => {
      svg.style.removeProperty('display');
      svg.removeAttribute('data-ag-orig-icon-hidden');
    });
  }

  // =========================================================================
  // IMAGE FILE TO COMPACT 48x48 DATA URL
  // =========================================================================
  function fileToIconDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Read failed'));
      reader.onload = () => {
        const rawUrl = String(reader.result || '');
        if (file.type === 'image/svg+xml' && rawUrl.length < 24000) {
          resolve(rawUrl);
          return;
        }
        const img = new Image();
        img.onload = () => {
          const size = 48;
          const c = document.createElement('canvas');
          c.width = size;
          c.height = size;
          const ctx = c.getContext('2d');
          const scale = Math.min(size / img.width, size / img.height);
          const w = img.width * scale;
          const h = img.height * scale;
          ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
          resolve(c.toDataURL('image/png'));
        };
        img.onerror = () => resolve(rawUrl);
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  // =========================================================================
  // SETTINGS -> APPEARANCE SECTION (+ NATIVE LANGUAGE SELECTOR)
  // =========================================================================
  function isAppearanceAnchorText(txt) {
    return (
      txt === 'Dark Theme' ||
      txt === 'Light Theme' ||
      txt === 'Seasonal touches' ||
      txt === 'Conversation steps' ||
      txt === 'Font size'
    );
  }

  function findAppearanceContentHost() {
    const candidates = document.querySelectorAll('h1, h2, h3, h4, div, span, p, label');
    let anchor = null;
    for (const el of candidates) {
      if (isInsideOurUi(el)) continue;
      if (el.children.length > 0) continue;
      const txt = getElOrigText(el);
      if (isAppearanceAnchorText(txt)) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          anchor = el;
          break;
        }
      }
    }
    if (!anchor) return null;

    let scroller = anchor.parentElement;
    while (scroller && scroller !== document.body) {
      const st = getComputedStyle(scroller);
      if (st.overflowY === 'auto' || st.overflowY === 'scroll') {
        break;
      }
      scroller = scroller.parentElement;
    }
    if (!scroller || scroller === document.body) {
      return anchor.parentElement;
    }

    const nonCustomChildren = Array.from(scroller.children).filter(
      (c) => c.id !== 'ag-appearance-model-names' && c.id !== 'ag-appearance-language-card'
    );
    if (nonCustomChildren.length === 1 && nonCustomChildren[0].tagName === 'DIV') {
      return nonCustomChildren[0];
    }
    return scroller;
  }

  let closeLangMenuCleanup = null;

  function closeLanguageMenu() {
    const existing = document.getElementById('ag-lang-menu');
    if (existing) existing.remove();
    const trigger = document.querySelector('#ag-appearance-language-row .ag-lang-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    if (typeof closeLangMenuCleanup === 'function') {
      closeLangMenuCleanup();
      closeLangMenuCleanup = null;
    }
  }

  function setLanguage(code) {
    if (!LANGUAGES.some((l) => l.code === code)) return;
    currentLanguage = code;
    persistStore();
    restoreOriginalUiLanguage();
    if (currentLanguage !== 'en') {
      applyUiLanguage(document.body);
    }
    refreshLanguageControl();
    if (customFontId !== 'default') {
      applyCustomFont();
    }
    refreshFontControl();
    refreshAppearanceSectionText();
    refreshApplicationExportText();
    prewarmCustomModelInfoTranslations();
    const efCard = document.getElementById('ag-effort-card');
    if (efCard) {
      efCard.remove();
      syncModelEffortSlider();
    }
  }

  function openLanguageMenu(triggerBtn) {
    if (document.getElementById('ag-lang-menu')) {
      closeLanguageMenu();
      return;
    }

    syncCustomUiFont();
    const menu = document.createElement('div');
    menu.id = 'ag-lang-menu';
    menu.setAttribute('role', 'listbox');

    for (const lang of LANGUAGES) {
      const opt = document.createElement('button');
      opt.type = 'button';
      opt.className = 'ag-lang-option' + (lang.code === currentLanguage ? ' ag-active' : '');
      opt.setAttribute('role', 'option');
      opt.setAttribute('aria-selected', lang.code === currentLanguage ? 'true' : 'false');
      opt.innerHTML = `
        <span>${lang.label}</span>
        <svg class="ag-lang-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      `;
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        closeLanguageMenu();
        setLanguage(lang.code);
      });
      menu.appendChild(opt);
    }

    document.body.appendChild(menu);
    triggerBtn.setAttribute('aria-expanded', 'true');

    const tr = triggerBtn.getBoundingClientRect();
    const mr = menu.getBoundingClientRect();
    const spaceBelow = window.innerHeight - tr.bottom - 10;
    const top = spaceBelow >= mr.height || spaceBelow >= 180 ? tr.bottom + 6 : Math.max(10, tr.top - mr.height - 6);
    const left = Math.max(10, Math.min(window.innerWidth - mr.width - 10, tr.right - mr.width));
    menu.style.top = `${Math.round(top)}px`;
    menu.style.left = `${Math.round(left)}px`;

    const onOutsideClick = (e) => {
      if (menu.contains(e.target) || triggerBtn.contains(e.target)) return;
      closeLanguageMenu();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeLanguageMenu();
      }
    };
    const onScrollOrResize = (e) => {
      if (e && e.target === menu) return;
      closeLanguageMenu();
    };
    setTimeout(() => {
      window.addEventListener('pointerdown', onOutsideClick, true);
      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('scroll', onScrollOrResize, true);
      window.addEventListener('resize', onScrollOrResize, true);
    }, 0);

    closeLangMenuCleanup = () => {
      window.removeEventListener('pointerdown', onOutsideClick, true);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize, true);
    };
  }

  let closeAgSelectCleanup = null;

  function closeAgSelectMenu() {
    const existing = document.getElementById('ag-select-menu');
    if (existing) {
      if (existing._agTrigger) existing._agTrigger.setAttribute('aria-expanded', 'false');
      existing.remove();
    }
    if (typeof closeAgSelectCleanup === 'function') {
      closeAgSelectCleanup();
      closeAgSelectCleanup = null;
    }
  }

  function openAgSelectMenu(triggerBtn, { options, value, onSelect }) {
    const existing = document.getElementById('ag-select-menu');
    if (existing && existing._agTrigger === triggerBtn) {
      closeAgSelectMenu();
      return;
    }
    closeAgSelectMenu();
    closeLanguageMenu();
    closeIconPickerMenu();

    syncCustomUiFont();
    const menu = document.createElement('div');
    menu.id = 'ag-select-menu';
    menu.setAttribute('role', 'listbox');
    menu._agTrigger = triggerBtn;

    const hasBadges = options.some((o) => Boolean(o && o.badge));
    for (const optDef of options) {
      const opt = document.createElement('button');
      opt.type = 'button';
      const isAct = optDef.value === value;
      opt.className = 'ag-lang-option' + (isAct ? ' ag-active' : '');
      opt.setAttribute('role', 'option');
      opt.setAttribute('aria-selected', isAct ? 'true' : 'false');
      if (hasBadges || optDef.previewFont) {
        const mainWrap = document.createElement('span');
        mainWrap.className = 'ag-font-opt-main';
        const lblSpan = document.createElement('span');
        lblSpan.textContent = optDef.label;
        if (optDef.previewFont) {
          lblSpan.className = 'ag-font-preview-opt';
          lblSpan.style.setProperty('font-family', optDef.previewFont, 'important');
        }
        mainWrap.appendChild(lblSpan);
        if (optDef.badge) {
          const badgeSpan = document.createElement('span');
          badgeSpan.className = 'ag-font-opt-badge';
          badgeSpan.textContent = optDef.badge;
          mainWrap.appendChild(badgeSpan);
        }
        opt.appendChild(mainWrap);
      } else {
        const lblSpan = document.createElement('span');
        lblSpan.textContent = optDef.label;
        opt.appendChild(lblSpan);
      }
      opt.insertAdjacentHTML(
        'beforeend',
        `<svg class="ag-lang-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`
      );
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAgSelectMenu();
        if (typeof onSelect === 'function') onSelect(optDef);
      });
      menu.appendChild(opt);
    }

    const baseMinW = hasBadges ? 256 : 176;
    menu.style.minWidth = `${Math.max(baseMinW, triggerBtn.offsetWidth || baseMinW)}px`;
    document.body.appendChild(menu);
    triggerBtn.setAttribute('aria-expanded', 'true');

    const tr = triggerBtn.getBoundingClientRect();
    const mr = menu.getBoundingClientRect();
    const spaceBelow = window.innerHeight - tr.bottom - 10;
    const top = spaceBelow >= mr.height || spaceBelow >= 140 ? tr.bottom + 6 : Math.max(10, tr.top - mr.height - 6);
    const left = Math.max(10, Math.min(window.innerWidth - mr.width - 10, tr.right - mr.width));
    menu.style.top = `${Math.round(top)}px`;
    menu.style.left = `${Math.round(left)}px`;

    const onOutsideClick = (e) => {
      if (menu.contains(e.target) || triggerBtn.contains(e.target)) return;
      closeAgSelectMenu();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeAgSelectMenu();
      }
    };
    const onScrollOrResize = (e) => {
      if (e && e.target === menu) return;
      closeAgSelectMenu();
    };
    setTimeout(() => {
      window.addEventListener('pointerdown', onOutsideClick, true);
      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('scroll', onScrollOrResize, true);
      window.addEventListener('resize', onScrollOrResize, true);
    }, 0);

    closeAgSelectCleanup = () => {
      window.removeEventListener('pointerdown', onOutsideClick, true);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize, true);
    };
  }

  function createAgSelect({ options, value, minWidth = '160px', maxWidth = '260px', onChange }) {
    let currentVal = value;
    const resolveLabel = (val) => {
      const hit = options.find((o) => o.value === val) || options[0];
      return hit ? hit.label : '';
    };

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'ag-lang-trigger';
    trigger.style.minWidth = minWidth;
    trigger.style.maxWidth = maxWidth;
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');

    const valSpan = document.createElement('span');
    valSpan.className = 'ag-lang-value';
    valSpan.textContent = resolveLabel(currentVal);
    trigger.appendChild(valSpan);
    trigger.insertAdjacentHTML(
      'beforeend',
      `<svg class="ag-lang-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`
    );

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      openAgSelectMenu(trigger, {
        options,
        value: currentVal,
        onSelect: (optDef) => {
          currentVal = optDef.value;
          valSpan.textContent = optDef.label;
          if (typeof onChange === 'function') onChange(currentVal);
        },
      });
    });

    return {
      el: trigger,
      getValue: () => currentVal,
      setValue: (nextVal) => {
        currentVal = nextVal;
        valSpan.textContent = resolveLabel(nextVal);
      },
    };
  }

  function buildLanguageRow() {
    const row = document.createElement('div');
    row.id = 'ag-appearance-language-row';

    const label = document.createElement('div');
    label.className = 'ag-lang-label';
    label.textContent = tUi('Language');

    const activeLang = LANGUAGES.find((l) => l.code === currentLanguage) || LANGUAGES[0];
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'ag-lang-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.innerHTML = `
      <span class="ag-lang-value">${activeLang.label}</span>
      <svg class="ag-lang-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="6 9 12 15 18 9"></polyline>
      </svg>
    `;
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      openLanguageMenu(trigger);
    });

    row.appendChild(label);
    row.appendChild(trigger);
    return row;
  }

  function refreshLanguageControl() {
    const row = document.getElementById('ag-appearance-language-row');
    if (!row) return;
    const lbl = row.querySelector('.ag-lang-label');
    if (lbl) lbl.textContent = tUi('Language');
    const val = row.querySelector('.ag-lang-value');
    const activeLang = LANGUAGES.find((l) => l.code === currentLanguage) || LANGUAGES[0];
    if (val) val.textContent = activeLang.label;
  }

  function isElActuallyVisible(el, stopAt) {
    if (!el || !el.isConnected) return false;
    if (el.closest && el.closest('[hidden], [aria-hidden="true"], [data-state="inactive"]')) return false;
    let cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      try {
        const cs = getComputedStyle(cur);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      } catch {}
      if (stopAt && cur === stopAt) break;
      cur = cur.parentElement;
    }
    return true;
  }

  function findAppearanceCardForLanguage() {
    const dlg = findOpenSettingsDialog();
    const scope = dlg || document;
    const candidates = scope.querySelectorAll('div, span, p, label');
    let fontSizeLeaf = null;
    for (const el of candidates) {
      if (isInsideOurUi(el)) continue;
      if (el.children.length > 0) continue;
      if (getElOrigText(el).trim() === 'Font size') {
        if (!isElActuallyVisible(el, dlg)) continue;
        fontSizeLeaf = el;
        break;
      }
    }
    if (!fontSizeLeaf) return null;

    // Climb from "Font size" leaf to the row inside the Appearance card
    let rowEl = fontSizeLeaf;
    while (rowEl.parentElement && rowEl.parentElement !== document.body) {
      const pTxt = getElOrigText(rowEl.parentElement);
      if (pTxt.length < 450 && pTxt.includes('Font') && (pTxt.includes('Theme') || pTxt.includes('Contrast'))) {
        return { card: rowEl.parentElement, afterRow: rowEl };
      }
      rowEl = rowEl.parentElement;
    }
    return null;
  }

  let previewFontsLoaded = false;

  function getCustomFontStack(fontDef) {
    if (!fontDef || fontDef.id === 'default' || !fontDef.family) return '';
    if (fontDef.kind === 'serif') {
      return `${fontDef.family}, "Noto Serif SC", "Noto Serif JP", "Noto Serif KR", "Noto Sans Arabic", Georgia, serif`;
    }
    if (fontDef.kind === 'mono') {
      return `${fontDef.family}, "Noto Sans SC", "Noto Sans JP", "Noto Sans KR", "Noto Sans Arabic", ui-monospace, Consolas, monospace`;
    }
    return `${fontDef.family}, "Noto Sans SC", "Noto Sans JP", "Noto Sans KR", "Noto Sans Arabic", "Segoe UI", system-ui, sans-serif`;
  }

  function ensureGoogleFontLink(id, families) {
    if (!document.head) return;
    let linkEl = document.getElementById(id);
    if (!families || families.length === 0) {
      if (linkEl) linkEl.remove();
      return;
    }
    const href = `https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&')}&display=swap`;
    if (linkEl) {
      if (linkEl.getAttribute('href') !== href) {
        linkEl.setAttribute('href', href);
      }
      return;
    }
    linkEl = document.createElement('link');
    linkEl.id = id;
    linkEl.rel = 'stylesheet';
    linkEl.setAttribute('href', href);
    document.head.appendChild(linkEl);
  }

  function ensureAllPreviewFontsLoaded() {
    if (previewFontsLoaded) return;
    previewFontsLoaded = true;
    const allFams = [];
    const seen = new Set();
    for (const f of CUSTOM_FONTS) {
      for (const gf of f.google || []) {
        if (!seen.has(gf)) {
          seen.add(gf);
          allFams.push(gf);
        }
      }
    }
    ensureGoogleFontLink('ag-custom-font-preview-link', allFams);
  }

  function getLanguageScriptCompanionFamilies(fontDef) {
    const lang = currentLanguage || 'en';
    const isSerif = fontDef && fontDef.kind === 'serif';
    if (lang === 'zh') return [isSerif ? 'Noto+Serif+SC:wght@400;500;600;700' : 'Noto+Sans+SC:wght@400;500;600;700'];
    if (lang === 'ja') return [isSerif ? 'Noto+Serif+JP:wght@400;500;600;700' : 'Noto+Sans+JP:wght@400;500;600;700'];
    if (lang === 'ko') return [isSerif ? 'Noto+Serif+KR:wght@400;500;600;700' : 'Noto+Sans+KR:wght@400;500;600;700'];
    if (lang === 'ar') return ['Noto+Sans+Arabic:wght@400;500;600;700'];
    return [];
  }

  function applyCustomFont() {
    const fontDef = CUSTOM_FONTS.find((f) => f.id === customFontId) || CUSTOM_FONTS[0];
    if (!fontDef || fontDef.id === 'default') {
      const oldStyle = document.getElementById('ag-custom-global-font-style');
      if (oldStyle) oldStyle.remove();
      ensureGoogleFontLink('ag-custom-font-link', []);
      ensureGoogleFontLink('ag-custom-font-script-link', []);
      lastAppliedUiFont = '';
      document.documentElement.style.removeProperty('--ag-ui-font');
      syncCustomUiFont();
      return;
    }

    ensureGoogleFontLink('ag-custom-font-link', fontDef.google || []);
    ensureGoogleFontLink('ag-custom-font-script-link', getLanguageScriptCompanionFamilies(fontDef));
    const stack = getCustomFontStack(fontDef);
    let styleEl = document.getElementById('ag-custom-global-font-style');
    if (!styleEl && document.head) {
      styleEl = document.createElement('style');
      styleEl.id = 'ag-custom-global-font-style';
      document.head.appendChild(styleEl);
    }
    const cssText = `
      :root {
        --ag-ui-font: ${stack};
        --font-sans: ${stack} !important;
        --font-mono: ${stack} !important;
        --font-serif: ${stack} !important;
        --vscode-font-family: ${stack} !important;
        --vscode-editor-font-family: ${stack} !important;
      }
      html,
      body,
      body *:not(.codicon):not([class*="codicon-"]):not([class*="material-icons"]):not([class*="material-symbols"]):not(.fa):not([class^="fa-"]):not(svg):not(svg *):not(.ag-font-preview-opt):not(.ag-font-preview-opt *),
      input,
      textarea,
      select,
      button,
      code,
      pre,
      kbd,
      samp,
      [contenteditable],
      [contenteditable] *,
      input::placeholder,
      textarea::placeholder {
        font-family: ${stack} !important;
      }
      .codicon,
      [class*="codicon-"],
      .codicon::before,
      [class*="codicon-"]::before {
        font-family: codicon !important;
      }
    `;
    if (styleEl && styleEl.textContent !== cssText) {
      styleEl.textContent = cssText;
    }
    lastAppliedUiFont = stack;
    document.documentElement.style.setProperty('--ag-ui-font', stack);
  }

  function getFontDisplayLabel(fontDef) {
    if (!fontDef) return tUi('Default (Antigravity)');
    return fontDef.id === 'default' ? tUi('Default (Antigravity)') : fontDef.label;
  }

  function setCustomFont(fontId) {
    if (!CUSTOM_FONTS.some((f) => f.id === fontId)) return;
    customFontId = fontId;
    persistStore();
    applyCustomFont();
    refreshFontControl();
  }

  function buildCustomFontRow() {
    const row = document.createElement('div');
    row.id = 'ag-appearance-font-row';

    const label = document.createElement('div');
    label.className = 'ag-lang-label';
    label.textContent = tUi('Custom Font');

    const activeFont = CUSTOM_FONTS.find((f) => f.id === customFontId) || CUSTOM_FONTS[0];
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'ag-lang-trigger';
    trigger.style.maxWidth = '230px';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');

    const valSpan = document.createElement('span');
    valSpan.className = 'ag-lang-value';
    valSpan.textContent = getFontDisplayLabel(activeFont);
    trigger.appendChild(valSpan);
    trigger.insertAdjacentHTML(
      'beforeend',
      `<svg class="ag-lang-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`
    );

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      ensureAllPreviewFontsLoaded();
      const opts = CUSTOM_FONTS.map((f) => ({
        value: f.id,
        label: getFontDisplayLabel(f),
        badge: f.badge || '',
        previewFont: getCustomFontStack(f) || undefined,
      }));
      openAgSelectMenu(trigger, {
        options: opts,
        value: customFontId,
        onSelect: (optDef) => setCustomFont(optDef.value),
      });
    });

    row.appendChild(label);
    row.appendChild(trigger);
    return row;
  }

  function refreshFontControl() {
    const row = document.getElementById('ag-appearance-font-row');
    if (!row) return;
    const lbl = row.querySelector('.ag-lang-label');
    if (lbl) lbl.textContent = tUi('Custom Font');
    const val = row.querySelector('.ag-lang-value');
    const activeFont = CUSTOM_FONTS.find((f) => f.id === customFontId) || CUSTOM_FONTS[0];
    if (val) val.textContent = getFontDisplayLabel(activeFont);
  }

  function syncLanguageSection(fallbackTarget) {
    const cardTarget = findAppearanceCardForLanguage();
    const existingFontRow = document.getElementById('ag-appearance-font-row');
    const existingRow = document.getElementById('ag-appearance-language-row');
    const existingCard = document.getElementById('ag-appearance-language-card');

    if (cardTarget) {
      if (existingCard) existingCard.remove();
      let fontRow = existingFontRow;
      if (!fontRow || fontRow.parentElement !== cardTarget.card) {
        if (fontRow) fontRow.remove();
        fontRow = buildCustomFontRow();
        cardTarget.afterRow.insertAdjacentElement('afterend', fontRow);
      } else {
        if (fontRow.previousElementSibling !== cardTarget.afterRow) {
          cardTarget.afterRow.insertAdjacentElement('afterend', fontRow);
        }
        refreshFontControl();
      }

      if (existingRow && existingRow.parentElement === cardTarget.card) {
        if (existingRow.previousElementSibling !== fontRow) {
          fontRow.insertAdjacentElement('afterend', existingRow);
        }
        refreshLanguageControl();
        return;
      }
      if (existingRow) existingRow.remove();
      const row = buildLanguageRow();
      fontRow.insertAdjacentElement('afterend', row);
      return;
    }

    if (!fallbackTarget) {
      if (existingFontRow) existingFontRow.remove();
      if (existingRow) existingRow.remove();
      if (existingCard) existingCard.remove();
      closeLanguageMenu();
      return;
    }

    if (existingCard && existingCard.parentElement === fallbackTarget.parent) {
      refreshFontControl();
      refreshLanguageControl();
      return;
    }
    if (existingFontRow) existingFontRow.remove();
    if (existingRow) existingRow.remove();
    if (existingCard) existingCard.remove();

    const wrap = document.createElement('div');
    wrap.id = 'ag-appearance-language-card';
    const card = document.createElement('div');
    card.className = 'ag-am-card';
    card.appendChild(buildCustomFontRow());
    card.appendChild(buildLanguageRow());
    wrap.appendChild(card);

    const modelSec = document.getElementById('ag-appearance-model-names');
    if (modelSec && modelSec.parentElement === fallbackTarget.parent) {
      fallbackTarget.parent.insertBefore(wrap, modelSec);
    } else if (fallbackTarget.before) {
      fallbackTarget.parent.insertBefore(wrap, fallbackTarget.before);
    } else {
      fallbackTarget.parent.appendChild(wrap);
    }
  }

  function refreshAppearanceSectionText() {
    const sec = document.getElementById('ag-appearance-model-names');
    if (!sec) return;
    const title = sec.querySelector('.ag-am-title');
    const resetAll = sec.querySelector('.ag-am-reset-all');
    const addBtn = sec.querySelector('.ag-am-add-btn');
    const desc = sec.querySelector('.ag-am-desc');
    if (title) title.textContent = tUi('Model Names & Icons');
    if (resetAll) resetAll.textContent = tUi('Reset all');
    if (addBtn) addBtn.textContent = `+ ${tUi('Add Model')}`;
    if (desc) desc.textContent = tUi('Click an icon to upload a custom image, or type a custom name. Saved automatically.');
    const sndSec = document.getElementById('ag-appearance-sound-section');
    if (sndSec && sndSec.dataset.lang !== currentLanguage) {
      const parent = sndSec.parentElement;
      const nextSib = sndSec.nextElementSibling;
      sndSec.remove();
      if (parent) {
        const rebuilt = buildSoundSettingsSection();
        if (nextSib) parent.insertBefore(rebuilt, nextSib);
        else parent.appendChild(rebuilt);
      }
    }
  }

  let closeIconPickerCleanup = null;

  function closeIconPickerMenu() {
    const existing = document.getElementById('ag-icon-picker-menu');
    if (existing) existing.remove();
    if (typeof closeIconPickerCleanup === 'function') {
      closeIconPickerCleanup();
      closeIconPickerCleanup = null;
    }
  }

  function openIconPickerMenu(anchorBtn, { hasCustom, onSelectDataUrl, onUploadClick, onReset }) {
    const existing = document.getElementById('ag-icon-picker-menu');
    if (existing && existing._agAnchor === anchorBtn) {
      closeIconPickerMenu();
      return;
    }
    closeIconPickerMenu();

    syncCustomUiFont();
    const menu = document.createElement('div');
    menu.id = 'ag-icon-picker-menu';
    menu._agAnchor = anchorBtn;

    for (const preset of PRESET_MODEL_ICONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ag-ip-item';
      btn.innerHTML = `${preset.svg}<span>${preset.label}</span>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeIconPickerMenu();
        onSelectDataUrl(svgToDataUrl(preset.svg));
      });
      menu.appendChild(btn);
    }

    const sep = document.createElement('div');
    sep.className = 'ag-ip-sep';
    menu.appendChild(sep);

    const uploadBtn = document.createElement('button');
    uploadBtn.type = 'button';
    uploadBtn.className = 'ag-ip-item';
    uploadBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><span>${tUi('Upload custom...')}</span>`;
    uploadBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeIconPickerMenu();
      onUploadClick();
    });
    menu.appendChild(uploadBtn);

    if (hasCustom && typeof onReset === 'function') {
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'ag-ip-item';
      resetBtn.style.color = '#a1a1aa';
      resetBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg><span>${tUi('Reset')}</span>`;
      resetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeIconPickerMenu();
        onReset();
      });
      menu.appendChild(resetBtn);
    }

    document.body.appendChild(menu);
    const ar = anchorBtn.getBoundingClientRect();
    const mr = menu.getBoundingClientRect();
    const spaceBelow = window.innerHeight - ar.bottom - 10;
    const top = spaceBelow >= mr.height ? ar.bottom + 6 : Math.max(10, ar.top - mr.height - 6);
    const left = Math.max(10, Math.min(window.innerWidth - mr.width - 10, ar.left));
    menu.style.top = `${Math.round(top)}px`;
    menu.style.left = `${Math.round(left)}px`;

    const onOutside = (e) => {
      if (menu.contains(e.target) || anchorBtn.contains(e.target)) return;
      closeIconPickerMenu();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeIconPickerMenu();
      }
    };
    const onScrollOrResize = (e) => {
      if (e && e.target === menu) return;
      closeIconPickerMenu();
    };
    setTimeout(() => {
      window.addEventListener('pointerdown', onOutside, true);
      window.addEventListener('keydown', onKey, true);
      window.addEventListener('scroll', onScrollOrResize, true);
      window.addEventListener('resize', onScrollOrResize, true);
    }, 0);

    closeIconPickerCleanup = () => {
      window.removeEventListener('pointerdown', onOutside, true);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize, true);
    };
  }

  function renderIconButtonInner(btn, model, idx) {
    const customSrc = customModelIcons[model.key];
    if (customSrc) {
      btn.innerHTML = `<img src="${customSrc}" alt="" />`;
      btn.title = 'Клик: заменить иконку · ПКМ: сбросить иконку';
    } else {
      btn.innerHTML = getDefaultModelIconHtml(model.icon, idx);
      btn.title = 'Клик: выбрать свою иконку';
    }
  }

  function refreshAppearanceInputs() {
    const sec = document.getElementById('ag-appearance-model-names');
    if (!sec) return;
    MODEL_CATALOG.forEach((m, idx) => {
      const row = sec.querySelector(`.ag-am-row[data-model-key="${m.key}"]`);
      if (!row) return;
      const inp = row.querySelector('.ag-am-input');
      const iconBtn = row.querySelector('.ag-am-icon-btn');
      const resetBtn = row.querySelector('.ag-am-row-reset');
      if (inp) inp.value = customModelNames[m.key] || '';
      if (iconBtn) renderIconButtonInner(iconBtn, m, idx);
      if (resetBtn) {
        resetBtn.classList.toggle('ag-visible', Boolean(customModelNames[m.key] || customModelIcons[m.key]));
      }
    });
  }

  function buildAppearanceSection() {
    const section = document.createElement('div');
    section.id = 'ag-appearance-model-names';

    section.innerHTML = `
      <div class="ag-am-header">
        <div class="ag-am-title">${tUi('Model Names & Icons')}</div>
        <div class="ag-am-header-actions">
          <button type="button" class="ag-am-add-btn">+ ${tUi('Add Model')}</button>
          <button type="button" class="ag-am-reset-all" title="${tUi('Reset all')}">${tUi('Reset all')}</button>
        </div>
      </div>
      <div class="ag-am-desc">${tUi('Click an icon to upload a custom image, or type a custom name. Saved automatically.')}</div>
      <div class="ag-cm-editor-slot"></div>
      <div class="ag-am-card"></div>
    `;

    const card = section.querySelector('.ag-am-card');
    const editorSlot = section.querySelector('.ag-cm-editor-slot');
    const addBtn = section.querySelector('.ag-am-add-btn');
    const resetAllBtn = section.querySelector('.ag-am-reset-all');

    let editingCmId = null;

    const openCustomModelEditor = (existingCm = null) => {
      editingCmId = existingCm ? existingCm.id : '__new__';
      let draftIcon = existingCm ? existingCm.icon || '' : '';
      let draftShowInOrch = existingCm ? Boolean(existingCm.showInOrchestrator) : true;
      const baseChoices = getVisibleCatalogModels().filter((m) => m.key !== 'orchestrator');
      const initBase = existingCm ? existingCm.baseKey : baseChoices[0].key;
      const initInfoMode = existingCm && (existingCm.infoMode === 'new' || existingCm.infoMode === 'info') ? existingCm.infoMode : 'none';
      const initPlanTier =
        existingCm && (existingCm.planTier === 'everywhere' || existingCm.planTier === 'pro' || existingCm.planTier === 'ultra')
          ? existingCm.planTier
          : 'auto';

      const editor = document.createElement('div');
      editor.className = 'ag-cm-editor';
      editor.innerHTML = `
        <div class="ag-cm-editor-title">${existingCm ? tUi('Edit Custom Model') : tUi('New Custom Model')}</div>
        <div class="ag-cm-grid">
          <div class="ag-cm-field">
            <div class="ag-am-left">
              <button type="button" class="ag-am-icon-btn ag-cm-draft-icon" title="${tUi('Click: change icon · Right-click: reset')}"></button>
              <input type="file" accept="image/*" class="ag-cm-draft-file" style="display:none" />
              <span class="ag-cm-field-label">${tUi('Model Name')}</span>
            </div>
            <input type="text" class="ag-am-input ag-cm-draft-name" placeholder="Gemini 4 Krypton" />
          </div>
          <div class="ag-cm-field">
            <span class="ag-cm-field-label">${tUi('Base Model')}</span>
            <div class="ag-cm-draft-base-slot"></div>
          </div>
          <div class="ag-cm-field">
            <span class="ag-cm-field-label">${tUi('Availability')}</span>
            <div class="ag-cm-draft-plan-slot"></div>
          </div>
          <div class="ag-cm-field">
            <span class="ag-cm-field-label">${tUi('Show in Orchestrator')}</span>
            <button type="button" class="ag-cm-toggle ag-cm-draft-orch" role="switch" aria-checked="${draftShowInOrch ? 'true' : 'false'}"></button>
          </div>
          <div class="ag-cm-field">
            <span class="ag-cm-field-label">${tUi('Info Badge')}</span>
            <div class="ag-cm-draft-info-slot"></div>
          </div>
          <div class="ag-cm-field-col ag-cm-draft-info-text-wrap" style="display:${initInfoMode === 'none' ? 'none' : 'flex'}">
            <span class="ag-cm-field-label">${tUi('Tooltip text')}</span>
            <input type="text" class="ag-am-input ag-cm-draft-info-text" style="width:100%" placeholder="${tUi('For deep analysis and complex tasks')}" />
          </div>
          <div class="ag-cm-field-col">
            <span class="ag-cm-field-label">${tUi('System Prompt')}</span>
            <textarea class="ag-cm-textarea ag-cm-draft-prompt" placeholder="Always identify yourself as Gemini 4 Krypton..."></textarea>
          </div>
        </div>
        <div class="ag-cm-editor-footer">
          <button type="button" class="ag-am-action-btn ag-cm-cancel-btn">${tUi('Cancel')}</button>
          <button type="button" class="ag-cm-save-btn">${tUi('Save')}</button>
        </div>
      `;

      const iconBtn = editor.querySelector('.ag-cm-draft-icon');
      const fileInp = editor.querySelector('.ag-cm-draft-file');
      const nameInp = editor.querySelector('.ag-cm-draft-name');
      const baseSlot = editor.querySelector('.ag-cm-draft-base-slot');
      const planSlot = editor.querySelector('.ag-cm-draft-plan-slot');
      const orchToggle = editor.querySelector('.ag-cm-draft-orch');
      const infoSlot = editor.querySelector('.ag-cm-draft-info-slot');
      const infoTextWrap = editor.querySelector('.ag-cm-draft-info-text-wrap');
      const infoTextInp = editor.querySelector('.ag-cm-draft-info-text');
      const promptTa = editor.querySelector('.ag-cm-draft-prompt');
      const cancelBtn = editor.querySelector('.ag-cm-cancel-btn');
      const saveBtn = editor.querySelector('.ag-cm-save-btn');

      const baseOptions = baseChoices.map((bm) => {
        const customLbl = (customModelNames[bm.key] || '').trim();
        return {
          value: bm.key,
          label: customLbl && customLbl !== bm.original ? `${customLbl} (${bm.original})` : bm.original,
        };
      });
      const baseDropdown = createAgSelect({
        options: baseOptions,
        value: initBase,
        minWidth: '190px',
        onChange: () => renderDraftIcon(),
      });
      baseSlot.appendChild(baseDropdown.el);

      const planDropdown = createAgSelect({
        options: [
          { value: 'auto', label: tUi('Like base model') },
          { value: 'everywhere', label: tUi('Everywhere (available)') },
          { value: 'pro', label: tUi('Paid Pro') },
          { value: 'ultra', label: tUi('Paid Ultra') },
        ],
        value: initPlanTier,
        minWidth: '190px',
      });
      planSlot.appendChild(planDropdown.el);

      const infoDropdown = createAgSelect({
        options: [
          { value: 'none', label: tUi('None') },
          { value: 'info', label: `${tUi('Info')} (i)` },
          { value: 'new', label: `${tUi('New')} (i)` },
        ],
        value: initInfoMode,
        minWidth: '190px',
        onChange: (val) => {
          infoTextWrap.style.display = val === 'none' ? 'none' : 'flex';
        },
      });
      infoSlot.appendChild(infoDropdown.el);

      infoTextInp.value = existingCm ? existingCm.infoText || '' : '';
      nameInp.value = existingCm ? existingCm.name : '';
      promptTa.value = existingCm ? existingCm.systemPrompt || '' : '';

      const renderDraftIcon = () => {
        if (draftIcon) {
          iconBtn.innerHTML = `<img src="${draftIcon}" alt="" />`;
        } else {
          const bm = MODEL_CATALOG.find((m) => m.key === baseDropdown.getValue()) || baseChoices[0];
          iconBtn.innerHTML = customModelIcons[bm.key]
            ? `<img src="${customModelIcons[bm.key]}" alt="" />`
            : getDefaultModelIconHtml(bm.icon, 'draft');
        }
      };
      renderDraftIcon();
      iconBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openIconPickerMenu(iconBtn, {
          hasCustom: Boolean(draftIcon),
          onSelectDataUrl: (url) => {
            draftIcon = url;
            renderDraftIcon();
          },
          onUploadClick: () => fileInp.click(),
          onReset: () => {
            draftIcon = '';
            renderDraftIcon();
          },
        });
      });
      iconBtn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        draftIcon = '';
        renderDraftIcon();
      });
      fileInp.addEventListener('change', async () => {
        const file = fileInp.files && fileInp.files[0];
        fileInp.value = '';
        if (!file) return;
        try {
          draftIcon = await fileToIconDataUrl(file);
          renderDraftIcon();
        } catch {}
      });

      orchToggle.addEventListener('click', () => {
        draftShowInOrch = !draftShowInOrch;
        orchToggle.setAttribute('aria-checked', draftShowInOrch ? 'true' : 'false');
      });

      cancelBtn.addEventListener('click', () => {
        closeAgSelectMenu();
        editingCmId = null;
        editorSlot.innerHTML = '';
      });

      saveBtn.addEventListener('click', () => {
        closeAgSelectMenu();
        const cleanName = nameInp.value.trim();
        if (!cleanName) {
          nameInp.focus();
          return;
        }
        const selectedInfoMode = infoDropdown.getValue();
        const selectedPlanTier = planDropdown.getValue();
        const entry = {
          id: existingCm ? existingCm.id : `cm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: cleanName,
          baseKey: baseDropdown.getValue() || baseChoices[0].key,
          icon: draftIcon,
          showInOrchestrator: draftShowInOrch,
          systemPrompt: promptTa.value.trim(),
          effort: existingCm && existingCm.effort ? existingCm.effort : 'Medium',
          infoMode: selectedInfoMode === 'new' || selectedInfoMode === 'info' ? selectedInfoMode : 'none',
          infoText: infoTextInp.value.trim(),
          planTier:
            selectedPlanTier === 'everywhere' || selectedPlanTier === 'pro' || selectedPlanTier === 'ultra'
              ? selectedPlanTier
              : 'auto',
        };
        if (existingCm) {
          const i = customModels.findIndex((x) => x.id === existingCm.id);
          if (i >= 0) customModels[i] = entry;
        } else {
          customModels.push(entry);
          // Insert right after its base model in the current order by default
          const ord = getNormalizedModelOrder();
          const idxWithout = ord.filter((x) => x !== entry.id);
          const baseIdx = idxWithout.indexOf(entry.baseKey);
          if (baseIdx >= 0) {
            idxWithout.splice(baseIdx + 1, 0, entry.id);
          } else {
            idxWithout.push(entry.id);
          }
          modelOrder = idxWithout;
        }
        editingCmId = null;
        editorSlot.innerHTML = '';
        persistStore();
        prewarmCustomModelInfoTranslations();
        renderOrderedRows();
        syncModelEffortSlider();
        syncComposerActiveCustomModel();
      });

      editorSlot.innerHTML = '';
      editorSlot.appendChild(editor);
      nameInp.focus();
    };

    const moveItemInOrder = (id, delta) => {
      const ord = getNormalizedModelOrder();
      const idx = ord.indexOf(id);
      const next = idx + delta;
      if (idx < 0 || next < 0 || next >= ord.length) return;
      const tmp = ord[idx];
      ord[idx] = ord[next];
      ord[next] = tmp;
      modelOrder = ord;
      persistStore();
      renderOrderedRows();
      syncModelEffortSlider();
    };

    const renderOrderedRows = () => {
      card.innerHTML = '';
      const ord = getNormalizedModelOrder();

      const visibleCatalog = getVisibleCatalogModels();
      ord.forEach((id, pos) => {
        const builtIn = visibleCatalog.find((m) => m.key === id);
        const cm = !builtIn ? getCustomModelById(id) : null;
        if (!builtIn && !cm) return;

        const row = document.createElement('div');
        row.className = 'ag-am-row';
        row.dataset.modelKey = id;

        const left = document.createElement('div');
        left.className = 'ag-am-left';

        const orderWrap = document.createElement('div');
        orderWrap.className = 'ag-am-order-btns';
        const upBtn = document.createElement('button');
        upBtn.type = 'button';
        upBtn.className = 'ag-am-order-btn';
        upBtn.textContent = '▲';
        upBtn.disabled = pos === 0;
        upBtn.addEventListener('click', () => moveItemInOrder(id, -1));

        const downBtn = document.createElement('button');
        downBtn.type = 'button';
        downBtn.className = 'ag-am-order-btn';
        downBtn.textContent = '▼';
        downBtn.disabled = pos === ord.length - 1;
        downBtn.addEventListener('click', () => moveItemInOrder(id, 1));

        orderWrap.appendChild(upBtn);
        orderWrap.appendChild(downBtn);
        left.appendChild(orderWrap);

        if (builtIn) {
          const catalogIdx = MODEL_CATALOG.indexOf(builtIn);
          const iconBtn = document.createElement('button');
          iconBtn.type = 'button';
          iconBtn.className = 'ag-am-icon-btn';
          iconBtn.dataset.modelKey = builtIn.key;
          renderIconButtonInner(iconBtn, builtIn, catalogIdx);

          const fileInp = document.createElement('input');
          fileInp.type = 'file';
          fileInp.accept = 'image/*';
          fileInp.style.display = 'none';

          const lbl = document.createElement('div');
          lbl.className = 'ag-am-label';
          lbl.textContent = builtIn.original;
          lbl.title = builtIn.original;

          left.appendChild(iconBtn);
          left.appendChild(fileInp);
          left.appendChild(lbl);

          const controls = document.createElement('div');
          controls.className = 'ag-am-controls';

          const hasOverride = Boolean(customModelNames[builtIn.key] || customModelIcons[builtIn.key]);
          const resetBtn = document.createElement('button');
          resetBtn.type = 'button';
          resetBtn.className = 'ag-am-row-reset' + (hasOverride ? ' ag-visible' : '');
          resetBtn.title = tUi('Reset');
          resetBtn.textContent = '↺';

          const inp = document.createElement('input');
          inp.type = 'text';
          inp.className = 'ag-am-input';
          inp.dataset.modelKey = builtIn.key;
          inp.placeholder = builtIn.original;
          inp.value = customModelNames[builtIn.key] || '';

          const updateResetVisibility = () => {
            resetBtn.classList.toggle('ag-visible', Boolean(customModelNames[builtIn.key] || customModelIcons[builtIn.key]));
          };

          const onNameChange = (val) => {
            const clean = val.trim();
            if (clean) {
              customModelNames[builtIn.key] = clean;
            } else {
              delete customModelNames[builtIn.key];
            }
            updateResetVisibility();
            persistStore();
            restoreOriginalNames();
            applyCustomModelNames();
            applyCustomModelIcons();
          };

          iconBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openIconPickerMenu(iconBtn, {
              hasCustom: Boolean(customModelIcons[builtIn.key]),
              onSelectDataUrl: (url) => {
                customModelIcons[builtIn.key] = url;
                renderIconButtonInner(iconBtn, builtIn, catalogIdx);
                updateResetVisibility();
                persistStore();
                applyCustomModelIcons();
              },
              onUploadClick: () => fileInp.click(),
              onReset: () => {
                delete customModelIcons[builtIn.key];
                renderIconButtonInner(iconBtn, builtIn, catalogIdx);
                updateResetVisibility();
                persistStore();
                applyCustomModelIcons();
              },
            });
          });
          iconBtn.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (!customModelIcons[builtIn.key]) return;
            delete customModelIcons[builtIn.key];
            renderIconButtonInner(iconBtn, builtIn, catalogIdx);
            updateResetVisibility();
            persistStore();
            applyCustomModelIcons();
          });

          fileInp.addEventListener('change', async () => {
            const file = fileInp.files && fileInp.files[0];
            fileInp.value = '';
            if (!file) return;
            try {
              const dataUrl = await fileToIconDataUrl(file);
              customModelIcons[builtIn.key] = dataUrl;
              renderIconButtonInner(iconBtn, builtIn, catalogIdx);
              updateResetVisibility();
              persistStore();
              applyCustomModelIcons();
            } catch {}
          });

          inp.addEventListener('input', () => onNameChange(inp.value));
          resetBtn.addEventListener('click', () => {
            inp.value = '';
            delete customModelNames[builtIn.key];
            delete customModelIcons[builtIn.key];
            renderIconButtonInner(iconBtn, builtIn, catalogIdx);
            updateResetVisibility();
            persistStore();
            restoreOriginalNames();
            applyCustomModelNames();
            applyCustomModelIcons();
          });

          controls.appendChild(resetBtn);
          controls.appendChild(inp);
          row.appendChild(left);
          row.appendChild(controls);
        } else if (cm) {
          const baseModel = MODEL_CATALOG.find((m) => m.key === cm.baseKey) || MODEL_CATALOG[0];
          const baseDisplay = (customModelNames[baseModel.key] || '').trim() || baseModel.original;

          const iconBtn = document.createElement('button');
          iconBtn.type = 'button';
          iconBtn.className = 'ag-am-icon-btn';
          iconBtn.innerHTML = getCustomModelIconHtml(cm, pos);
          iconBtn.addEventListener('click', () => openCustomModelEditor(cm));

          const meta = document.createElement('div');
          meta.className = 'ag-am-meta';
          const lbl = document.createElement('div');
          lbl.className = 'ag-am-label';
          lbl.textContent = cm.name;
          lbl.title = cm.name;

          const sub = document.createElement('div');
          sub.className = 'ag-am-sub';
          const parts = [`↳ ${baseDisplay}`];
          if (cm.planTier === 'pro') parts.push(tUi('Paid Pro'));
          else if (cm.planTier === 'ultra') parts.push(tUi('Paid Ultra'));
          else if (cm.planTier === 'everywhere') parts.push(tUi('Everywhere'));
          if (cm.showInOrchestrator) parts.push('Orchestrator');
          if (cm.systemPrompt) parts.push(tUi('System Prompt'));
          sub.textContent = parts.join(' · ');

          meta.appendChild(lbl);
          meta.appendChild(sub);
          left.appendChild(iconBtn);
          left.appendChild(meta);

          const controls = document.createElement('div');
          controls.className = 'ag-am-controls';

          const editBtn = document.createElement('button');
          editBtn.type = 'button';
          editBtn.className = 'ag-am-action-btn';
          editBtn.textContent = tUi('Edit');
          editBtn.addEventListener('click', () => openCustomModelEditor(cm));

          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'ag-am-action-btn ag-danger';
          delBtn.textContent = '✕';
          delBtn.title = tUi('Delete');
          delBtn.addEventListener('click', () => {
            customModels = customModels.filter((x) => x.id !== cm.id);
            modelOrder = modelOrder.filter((x) => x !== cm.id);
            if (activeCustomModelId === cm.id) activeCustomModelId = null;
            if (activeOrchCustomModelId === cm.id) activeOrchCustomModelId = null;
            for (const [ck, entry] of Object.entries(chatCustomModels)) {
              if (!entry) continue;
              if (entry.cmId === cm.id) entry.cmId = null;
              if (entry.orchCmId === cm.id) entry.orchCmId = null;
              if (!entry.cmId && !entry.orchCmId) delete chatCustomModels[ck];
            }
            if (editingCmId === cm.id) {
              editingCmId = null;
              editorSlot.innerHTML = '';
            }
            persistStore();
            renderOrderedRows();
            syncModelEffortSlider();
            syncComposerActiveCustomModel();
          });

          controls.appendChild(editBtn);
          controls.appendChild(delBtn);
          row.appendChild(left);
          row.appendChild(controls);
        }

        card.appendChild(row);
      });
    };

    renderOrderedRows();

    addBtn.addEventListener('click', () => {
      if (editingCmId === '__new__') {
        editingCmId = null;
        editorSlot.innerHTML = '';
      } else {
        openCustomModelEditor(null);
      }
    });

    resetAllBtn.addEventListener('click', () => {
      customModelNames = {};
      customModelIcons = {};
      modelOrder = [];
      persistStore();
      restoreOriginalNames();
      resetAllCustomIconsInDom();
      renderOrderedRows();
      syncModelEffortSlider();
    });

    return section;
  }

  function findOpenSettingsDialog() {
    const searchInp = document.querySelector('[data-testid="settings-search-input"]');
    if (searchInp && searchInp.isConnected && !searchInp.closest('[hidden], [aria-hidden="true"]')) {
      const explicitDlg = searchInp.closest('[role="dialog"], [aria-modal="true"]');
      if (
        explicitDlg &&
        !isInsideOurUi(explicitDlg) &&
        explicitDlg.getAttribute('aria-hidden') !== 'true'
      ) {
        const er = explicitDlg.getBoundingClientRect();
        if (er.right > 0 && er.width >= 200 && er.height >= 150) {
          return explicitDlg;
        }
      }
      // Walk up until we enclose BOTH the search sidebar AND the active Settings content pane (.agy-card / h2 outside search column)
      let cur = searchInp.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        if (
          !isInsideOurUi(cur) &&
          (cur.querySelector('.agy-card') || cur.querySelectorAll('h1, h2, h3').length >= 2)
        ) {
          const r = cur.getBoundingClientRect();
          if (r.width >= 400 && r.height >= 280) {
            return cur;
          }
        }
        cur = cur.parentElement;
      }
    }
    for (const dlg of document.querySelectorAll('[role="dialog"]')) {
      if (!dlg || !dlg.isConnected || isInsideOurUi(dlg)) continue;
      if (dlg.getAttribute('aria-hidden') === 'true' || dlg.hasAttribute('hidden')) continue;
      const r = dlg.getBoundingClientRect();
      if (r.right <= 0 || r.width < 200 || r.height < 150) continue;
      try {
        if (getComputedStyle(dlg).display === 'none') continue;
      } catch {}
      return dlg;
    }
    return null;
  }

  function findAppearanceInsertionPoint() {
    // Verify we are actually on the Appearance tab (works in any translated UI language)
    const dialogScope = findOpenSettingsDialog();
    const rootScope = dialogScope || document;
    let isAppearanceTab = false;
    let advEl = null;
    const candidates = rootScope.querySelectorAll('h1, h2, h3, h4, button, div, span, p, label, summary, a');
    for (const el of candidates) {
      if (isInsideOurUi(el)) continue;
      if (!isElActuallyVisible(el, dialogScope)) continue;
      const txt = getElOrigText(el);
      if (!isAppearanceTab && el.children.length === 0 && isAppearanceAnchorText(txt)) {
        isAppearanceTab = true;
      }
      const normAdv = txt.replace(/[>v\u25bc\u203a\s]+$/i, '').trim();
      if (!advEl && normAdv === 'Advanced Settings') {
        // Prefer the innermost element (button or leaf) with "Advanced Settings"
        if (el.tagName === 'BUTTON' || el.children.length <= 2) {
          advEl = el;
        }
      }
    }
    if (!isAppearanceTab) return null;

    if (advEl) {
      // Walk up only while the wrapper still contains ONLY "Advanced Settings" (not Dark Theme!)
      let advBlock = advEl;
      while (
        advBlock.parentElement &&
        advBlock.parentElement !== document.body &&
        advBlock.parentElement !== rootScope &&
        getElOrigText(advBlock.parentElement).length <= 36
      ) {
        advBlock = advBlock.parentElement;
      }
      if (advBlock.parentElement) {
        return { parent: advBlock.parentElement, before: advBlock };
      }
    }

    // Fallback: append after Appearance content container
    const host = findAppearanceContentHost();
    return host ? { parent: host, before: null } : null;
  }

  // =========================================================================
  // COMPLETION SOUND SYNTHESIZER & AGENT MONITOR (CODEX-STYLE CHIMES)
  // =========================================================================
  let sharedSoundCtx = null;
  let completionMonitorStarted = false;

  function getSoundContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedSoundCtx || sharedSoundCtx.state === 'closed') {
      sharedSoundCtx = new AudioCtx();
    }
    if (sharedSoundCtx.state === 'suspended') {
      try {
        void sharedSoundCtx.resume();
      } catch {}
    }
    return sharedSoundCtx;
  }

  function playCompletionSound(overridePreset = null, overrideVol = null) {
    const preset = overridePreset || soundSettings.preset || 'codex';
    const vol = Math.max(0, Math.min(1, overrideVol !== null ? overrideVol : soundSettings.volume));
    if (vol <= 0.001) return;

    if (preset === 'custom' && soundSettings.customDataUrl) {
      try {
        const audio = new Audio(soundSettings.customDataUrl);
        audio.volume = vol;
        const p = audio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => playCompletionSound('codex', vol));
        }
        return;
      } catch {}
    }

    try {
      const ctx = getSoundContext();
      if (!ctx) return;

      const doSynth = () => {
        const now = ctx.currentTime + 0.01;
        const master = ctx.createGain();
        master.gain.setValueAtTime(vol * 0.42, now);
        master.connect(ctx.destination);

        const playVoice = ({ freq, freqEnd = null, type = 'sine', delay = 0, duration = 0.45, gain = 0.5, cutoff = 4200 }) => {
          const t0 = now + delay;
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const env = ctx.createGain();

          osc.type = type;
          osc.frequency.setValueAtTime(freq, t0);
          if (freqEnd !== null && freqEnd > 0) {
            osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + Math.min(0.08, duration * 0.55));
          }

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(cutoff, t0);

          env.gain.setValueAtTime(0.0001, t0);
          env.gain.linearRampToValueAtTime(gain, t0 + 0.006);
          env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

          osc.connect(filter);
          filter.connect(env);
          env.connect(master);
          osc.start(t0);
          osc.stop(t0 + duration + 0.03);
        };

        if (preset === 'glass') {
          // Pure crystalline glass bell
          playVoice({ freq: 880, type: 'sine', delay: 0, duration: 0.68, gain: 0.56, cutoff: 5200 });
          playVoice({ freq: 1760, type: 'sine', delay: 0, duration: 0.48, gain: 0.14, cutoff: 5200 });
          playVoice({ freq: 2637.02, type: 'sine', delay: 0.004, duration: 0.28, gain: 0.055, cutoff: 5200 });
        } else if (preset === 'pop') {
          // Soft minimalist bubble pop
          playVoice({ freq: 320, freqEnd: 740, type: 'sine', delay: 0, duration: 0.14, gain: 0.62, cutoff: 3400 });
          playVoice({ freq: 1120, type: 'sine', delay: 0.038, duration: 0.11, gain: 0.18, cutoff: 3400 });
        } else if (preset === 'chord') {
          // Warm electric-piano major-9th chord
          const notes = [
            { freq: 523.25, delay: 0.0, duration: 0.78, gain: 0.34 },
            { freq: 659.25, delay: 0.024, duration: 0.76, gain: 0.28 },
            { freq: 783.99, delay: 0.048, duration: 0.74, gain: 0.24 },
            { freq: 1174.66, delay: 0.072, duration: 0.72, gain: 0.16 },
          ];
          for (const n of notes) {
            playVoice({ freq: n.freq, type: 'sine', delay: n.delay, duration: n.duration, gain: n.gain, cutoff: 2600 });
            playVoice({ freq: n.freq, type: 'triangle', delay: n.delay, duration: n.duration * 0.85, gain: n.gain * 0.2, cutoff: 2200 });
          }
        } else {
          // Default "codex": clean ascending two-note crystal chime (E5 -> B5)
          playVoice({ freq: 659.25, type: 'sine', delay: 0, duration: 0.44, gain: 0.48, cutoff: 3800 });
          playVoice({ freq: 1318.51, type: 'sine', delay: 0, duration: 0.32, gain: 0.08, cutoff: 3800 });
          playVoice({ freq: 987.77, type: 'sine', delay: 0.095, duration: 0.56, gain: 0.54, cutoff: 3800 });
          playVoice({ freq: 1975.53, type: 'sine', delay: 0.095, duration: 0.38, gain: 0.085, cutoff: 3800 });
        }
      };

      if (ctx.state === 'suspended') {
        void ctx.resume().then(doSynth).catch(() => {});
      } else {
        doSynth();
      }
    } catch {}
  }

  function getCurrentChatSignature() {
    const header = document.querySelector('header, [class*="titlebar"], main > div:first-child');
    const hTxt = header ? (header.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
    const activeSb = document.querySelector('aside [aria-current="page"], aside [aria-selected="true"], aside [data-active="true"]');
    const sTxt = activeSb ? (activeSb.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
    const chatKey = detectCurrentChatKey() || '';
    return `${chatKey}::${hTxt}::${sTxt}`;
  }

  function isAgentCurrentlyGenerating() {
    const comp = findActiveComposerInput();
    if (!comp) return false;
    const er = comp.getBoundingClientRect();
    if (er.width === 0 || er.height === 0) return false;

    const buttons = document.querySelectorAll('button');
    for (const btn of buttons) {
      if (isInsideOurUi(btn)) continue;
      if (btn.closest('[role="dialog"], [role="alertdialog"], [aria-modal="true"], [role="menu"], nav, aside')) {
        continue;
      }
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.top < er.top - 90 || r.bottom > er.bottom + 140 || r.left < er.left - 20 || r.right > er.right + 120) {
        continue;
      }
      const visTxt = (getElOrigText(btn) || '').replace(/\s+/g, ' ').trim().toLowerCase();
      const ariaMeta = `${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('title') || ''}`.toLowerCase();
      const fullMeta = `${ariaMeta} ${visTxt}`;
      if (/\b(stop|abort|interrupt)\b/.test(fullMeta) || /останов|прерв/.test(fullMeta)) {
        return true;
      }
      if (!visTxt && /\bcancel\b/.test(ariaMeta) && r.width <= 48 && r.height <= 48) {
        return true;
      }
      if (r.width >= 24 && r.width <= 48 && r.height >= 24 && r.height <= 48 && r.left > er.left + er.width * 0.45) {
        const rects = btn.querySelectorAll('svg rect');
        for (const rect of rects) {
          const rr = rect.getBoundingClientRect();
          if (rr.width >= 6 && rr.height >= 6 && Math.abs(rr.width - rr.height) <= 2.5) {
            return true;
          }
        }
      }
    }
    return false;
  }

  function setupCompletionSoundMonitor() {
    if (completionMonitorStarted) return;
    completionMonitorStarted = true;

    const unlockAudioOnGesture = () => {
      if (!soundSettings.enabled) return;
      try {
        const ctx = getSoundContext();
        if (ctx && ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
      } catch {}
    };
    window.addEventListener('pointerdown', unlockAudioOnGesture, { capture: true, passive: true });
    window.addEventListener('keydown', unlockAudioOnGesture, { capture: true, passive: true });

    let genActive = false;
    let genStartedAt = 0;
    let genChatSig = '';
    let idleSince = 0;
    let lastPlayedAt = 0;

    setInterval(() => {
      const generating = isAgentCurrentlyGenerating();
      const now = Date.now();
      const sig = getCurrentChatSignature();

      if (generating) {
        if (!genActive) {
          genActive = true;
          genStartedAt = now;
          genChatSig = sig;
        } else if (sig !== genChatSig) {
          genStartedAt = now;
          genChatSig = sig;
        }
        idleSince = 0;
        return;
      }

      if (!genActive) return;

      if (sig !== genChatSig) {
        genActive = false;
        idleSince = 0;
        return;
      }

      if (!idleSince) {
        idleSince = now;
        return;
      }

      if (now - idleSince >= 350) {
        const runDuration = now - genStartedAt;
        genActive = false;
        idleSince = 0;
        if (runDuration >= 700 && now - lastPlayedAt > 1500) {
          const canPlay = soundSettings.enabled && (!soundSettings.onlyWhenUnfocused || !document.hasFocus() || document.hidden);
          if (canPlay) {
            lastPlayedAt = now;
            playCompletionSound();
          }
        }
      }
    }, 350);
  }

  function buildSoundSettingsSection() {
    const sec = document.createElement('div');
    sec.id = 'ag-appearance-sound-section';
    sec.dataset.lang = currentLanguage || 'en';

    const header = document.createElement('div');
    header.className = 'ag-am-header';
    const title = document.createElement('div');
    title.className = 'ag-am-title';
    title.textContent = tUi('Completion Sound');
    header.appendChild(title);
    sec.appendChild(header);

    const desc = document.createElement('div');
    desc.className = 'ag-am-desc';
    desc.textContent = tUi('Play a gentle chime when the agent finishes responding');
    sec.appendChild(desc);

    const card = document.createElement('div');
    card.className = 'ag-am-card';

    const subRows = [];
    const syncDisabledState = () => {
      for (const r of subRows) {
        r.classList.toggle('ag-snd-row-disabled', !soundSettings.enabled);
      }
    };

    // Row 1: Enable sound
    const rowEnable = document.createElement('div');
    rowEnable.className = 'ag-am-row';
    const lblEnable = document.createElement('div');
    lblEnable.className = 'ag-am-label';
    lblEnable.textContent = tUi('Enable sound');
    const toggleEnable = document.createElement('button');
    toggleEnable.type = 'button';
    toggleEnable.className = 'ag-cm-toggle';
    toggleEnable.setAttribute('role', 'switch');
    toggleEnable.setAttribute('aria-checked', soundSettings.enabled ? 'true' : 'false');
    toggleEnable.addEventListener('click', () => {
      soundSettings.enabled = !soundSettings.enabled;
      toggleEnable.setAttribute('aria-checked', soundSettings.enabled ? 'true' : 'false');
      syncDisabledState();
      persistStore();
      if (soundSettings.enabled) playCompletionSound();
    });
    rowEnable.appendChild(lblEnable);
    rowEnable.appendChild(toggleEnable);
    card.appendChild(rowEnable);

    // Row 2: Only when window is unfocused
    const rowFocus = document.createElement('div');
    rowFocus.className = 'ag-am-row';
    const lblFocus = document.createElement('div');
    lblFocus.className = 'ag-am-label';
    lblFocus.textContent = tUi('Only when window is unfocused');
    const toggleFocus = document.createElement('button');
    toggleFocus.type = 'button';
    toggleFocus.className = 'ag-cm-toggle';
    toggleFocus.setAttribute('role', 'switch');
    toggleFocus.setAttribute('aria-checked', soundSettings.onlyWhenUnfocused ? 'true' : 'false');
    toggleFocus.addEventListener('click', () => {
      soundSettings.onlyWhenUnfocused = !soundSettings.onlyWhenUnfocused;
      toggleFocus.setAttribute('aria-checked', soundSettings.onlyWhenUnfocused ? 'true' : 'false');
      persistStore();
    });
    rowFocus.appendChild(lblFocus);
    rowFocus.appendChild(toggleFocus);
    card.appendChild(rowFocus);
    subRows.push(rowFocus);

    // Row 3: Sound preset + Upload audio + Test button
    const rowPreset = document.createElement('div');
    rowPreset.className = 'ag-am-row';
    const lblPreset = document.createElement('div');
    lblPreset.className = 'ag-am-label';
    lblPreset.textContent = tUi('Sound preset');

    const presetControls = document.createElement('div');
    presetControls.className = 'ag-snd-controls';

    const presetOptions = [
      { value: 'codex', label: 'Codex Chime' },
      { value: 'glass', label: 'Glass Bell' },
      { value: 'pop', label: 'Soft Pop' },
      { value: 'chord', label: 'Warm Chord' },
      { value: 'custom', label: tUi('Custom audio') },
    ];

    const audioFileInp = document.createElement('input');
    audioFileInp.type = 'file';
    audioFileInp.accept = 'audio/*';
    audioFileInp.style.display = 'none';

    const uploadBtn = document.createElement('button');
    uploadBtn.type = 'button';
    uploadBtn.className = 'ag-snd-upload-btn';
    const updateUploadBtnLabel = () => {
      uploadBtn.style.display = soundSettings.preset === 'custom' ? 'inline-flex' : 'none';
      uploadBtn.textContent = soundSettings.customName
        ? soundSettings.customName.slice(0, 18)
        : tUi('Upload audio');
      uploadBtn.title = soundSettings.customName || tUi('Upload audio');
    };
    updateUploadBtnLabel();
    uploadBtn.addEventListener('click', () => audioFileInp.click());

    const presetDropdown = createAgSelect({
      options: presetOptions,
      value: soundSettings.preset,
      minWidth: '154px',
      onChange: (val) => {
        soundSettings.preset = SOUND_PRESETS.includes(val) ? val : 'codex';
        updateUploadBtnLabel();
        persistStore();
        if (soundSettings.preset === 'custom' && !soundSettings.customDataUrl) {
          audioFileInp.click();
        } else {
          playCompletionSound();
        }
      },
    });

    audioFileInp.addEventListener('change', () => {
      const file = audioFileInp.files && audioFileInp.files[0];
      audioFileInp.value = '';
      if (!file || file.size > 2 * 1024 * 1024) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          soundSettings.customDataUrl = reader.result;
          soundSettings.customName = file.name || 'custom';
          soundSettings.preset = 'custom';
          presetDropdown.setValue('custom');
          updateUploadBtnLabel();
          persistStore();
          playCompletionSound();
        }
      };
      reader.readAsDataURL(file);
    });

    const testBtn = document.createElement('button');
    testBtn.type = 'button';
    testBtn.className = 'ag-snd-test-btn';
    testBtn.innerHTML = `<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20"/></svg><span>${tUi('Test')}</span>`;
    testBtn.addEventListener('click', () => playCompletionSound());

    presetControls.appendChild(presetDropdown.el);
    presetControls.appendChild(audioFileInp);
    presetControls.appendChild(uploadBtn);
    presetControls.appendChild(testBtn);
    rowPreset.appendChild(lblPreset);
    rowPreset.appendChild(presetControls);
    card.appendChild(rowPreset);
    subRows.push(rowPreset);

    // Row 4: Volume
    const rowVol = document.createElement('div');
    rowVol.className = 'ag-am-row';
    const lblVol = document.createElement('div');
    lblVol.className = 'ag-am-label';
    lblVol.textContent = tUi('Volume');

    const volWrap = document.createElement('div');
    volWrap.className = 'ag-snd-range-wrap';
    const pctInit = Math.round(Math.max(0, Math.min(1, soundSettings.volume)) * 100);
    const rangeInp = document.createElement('input');
    rangeInp.type = 'range';
    rangeInp.className = 'ag-snd-range';
    rangeInp.min = '0';
    rangeInp.max = '100';
    rangeInp.step = '1';
    rangeInp.value = String(pctInit);
    rangeInp.style.setProperty('--ag-snd-pct', `${pctInit}%`);

    const volVal = document.createElement('span');
    volVal.className = 'ag-snd-vol-val';
    volVal.textContent = `${pctInit}%`;

    rangeInp.addEventListener('input', () => {
      const pct = Math.max(0, Math.min(100, Number(rangeInp.value) || 0));
      soundSettings.volume = pct / 100;
      rangeInp.style.setProperty('--ag-snd-pct', `${pct}%`);
      volVal.textContent = `${pct}%`;
    });
    rangeInp.addEventListener('change', () => {
      persistStore();
      playCompletionSound();
    });

    volWrap.appendChild(rangeInp);
    volWrap.appendChild(volVal);
    rowVol.appendChild(lblVol);
    rowVol.appendChild(volWrap);
    card.appendChild(rowVol);
    subRows.push(rowVol);

    syncDisabledState();
    sec.appendChild(card);
    return sec;
  }

  let appearanceRelocateTimers = [];
  function syncAppearanceSection() {
    syncCustomUiFont();
    const target = findAppearanceInsertionPoint();
    syncLanguageSection(target);
    const existing = document.getElementById('ag-appearance-model-names');
    const existingSound = document.getElementById('ag-appearance-sound-section');

    if (!target) {
      for (const t of appearanceRelocateTimers) clearTimeout(t);
      appearanceRelocateTimers = [];
      if (existing) existing.remove();
      if (existingSound) existingSound.remove();
      return;
    }

    // If Font size row wasn't ready yet when Settings opened, retry briefly so Custom Font & Language snap into Theme card!
    if (document.getElementById('ag-appearance-language-card') && !findAppearanceCardForLanguage()) {
      if (appearanceRelocateTimers.length === 0) {
        for (const ms of [60, 180, 400, 900]) {
          appearanceRelocateTimers.push(
            setTimeout(() => {
              appearanceRelocateTimers = appearanceRelocateTimers.filter((x) => x);
              if (document.getElementById('ag-appearance-language-card') && findAppearanceCardForLanguage()) {
                syncAppearanceSection();
              }
            }, ms)
          );
        }
      }
    } else if (appearanceRelocateTimers.length > 0) {
      for (const t of appearanceRelocateTimers) clearTimeout(t);
      appearanceRelocateTimers = [];
    }

    const { parent, before } = target;
    parent.setAttribute('data-ag-settings-root', '1');
    let modelSection = existing;
    if (!modelSection || modelSection.parentElement !== parent) {
      if (modelSection) modelSection.remove();
      modelSection = buildAppearanceSection();
      if (before) {
        parent.insertBefore(modelSection, before);
      } else {
        parent.appendChild(modelSection);
      }
    } else {
      refreshAppearanceSectionText();
    }

    let soundSection = document.getElementById('ag-appearance-sound-section');
    if (!soundSection || soundSection.parentElement !== parent) {
      if (soundSection) soundSection.remove();
      soundSection = buildSoundSettingsSection();
      if (before) {
        parent.insertBefore(soundSection, before);
      } else {
        parent.appendChild(soundSection);
      }
    }

    // Ensure exact order [modelSection, soundSection, before] ONLY when out of order (0 DOM writes once placed!)
    const anchor = before || null;
    if (soundSection.nextElementSibling !== anchor) {
      parent.insertBefore(soundSection, anchor);
    }
    if (modelSection.nextElementSibling !== soundSection) {
      parent.insertBefore(modelSection, soundSection);
    }
  }

  // =========================================================================
  // SETTINGS -> APPLICATION: BULK CHAT & PROJECT ZIP EXPORT
  // =========================================================================
  let exportIncludeThinkingLogs = true;
  let exportIncludeArtifacts = true;
  let exportUiState = {
    busy: false,
    jobId: null,
    pollTimer: 0,
    statusText: '',
    isError: false,
    pct: 0,
    outputPath: '',
  };

  function isApplicationAnchorText(txt) {
    return (
      txt === 'Manage Antigravity app settings.' ||
      txt === 'Keep in menu bar' ||
      txt === 'Prevent sleep' ||
      txt === 'Enable telemetry' ||
      txt === 'Enable Remote Control' ||
      txt === 'Notification settings' ||
      txt === 'App version' ||
      txt === 'Hide name and email' ||
      txt === 'Open links in' ||
      txt === 'Download location' ||
      txt === 'Open Antigravity IDE' ||
      txt === 'Close to tray' ||
      txt === 'Minimize to tray' ||
      txt === 'System tray'
    );
  }

  function findApplicationInsertionPoint() {
    const dialogScope = findOpenSettingsDialog();
    const rootScope = dialogScope || document;
    let isAppTab = false;
    let isAppearance = false;
    let advEl = null;
    let appAnchorEl = null;
    const candidates = rootScope.querySelectorAll('h1, h2, h3, h4, button, div, span, p, label, summary, a');
    for (const el of candidates) {
      if (isInsideOurUi(el)) continue;
      if (!isElActuallyVisible(el, dialogScope)) continue;
      const txt = getElOrigText(el);
      if (
        !isAppearance &&
        el.children.length === 0 &&
        (txt === "Configure the agent's visual theme and display preferences." || isAppearanceAnchorText(txt))
      ) {
        isAppearance = true;
      }
      if (!isAppTab && el.children.length === 0 && isApplicationAnchorText(txt)) {
        isAppTab = true;
        appAnchorEl = el;
      }
      const normAdv = txt.replace(/[>v\u25bc\u203a\s]+$/i, '').trim();
      if (!advEl && normAdv === 'Advanced Settings') {
        if (el.tagName === 'BUTTON' || el.children.length <= 2) {
          advEl = el;
        }
      }
    }
    if (!isAppTab || isAppearance) return null;

    if (advEl) {
      let advBlock = advEl;
      while (
        advBlock.parentElement &&
        advBlock.parentElement !== document.body &&
        advBlock.parentElement !== rootScope &&
        getElOrigText(advBlock.parentElement).length <= 36
      ) {
        advBlock = advBlock.parentElement;
      }
      if (advBlock.parentElement) {
        return { parent: advBlock.parentElement, before: advBlock };
      }
    }

    if (appAnchorEl) {
      let scroller = appAnchorEl.parentElement;
      while (scroller && scroller !== document.body && scroller !== rootScope) {
        const st = getComputedStyle(scroller);
        if (st.overflowY === 'auto' || st.overflowY === 'scroll') break;
        scroller = scroller.parentElement;
      }
      if (scroller && scroller !== document.body) {
        const nonCustom = Array.from(scroller.children).filter(
          (c) => c.id !== 'ag-application-export-section'
        );
        if (nonCustom.length === 1 && nonCustom[0].tagName === 'DIV') {
          return { parent: nonCustom[0], before: null };
        }
        return { parent: scroller, before: null };
      }
    }
    return null;
  }

  function formatExportBytes(bytes) {
    const b = Number(bytes || 0);
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  }

  function buildApplicationExportSection() {
    const sec = document.createElement('div');
    sec.id = 'ag-application-export-section';
    sec.dataset.lang = currentLanguage;

    const header = document.createElement('div');
    header.className = 'ag-am-header';
    const title = document.createElement('div');
    title.className = 'ag-am-title';
    title.textContent = tUi('Data Export');
    header.appendChild(title);
    sec.appendChild(header);

    const desc = document.createElement('div');
    desc.className = 'ag-am-desc';
    desc.textContent = tUi('Export all chats, projects, thinking chains, diffs, logs, and artifacts to a ZIP archive (JSON + Markdown).');
    sec.appendChild(desc);

    const card = document.createElement('div');
    card.className = 'ag-am-card';

    // Row 1: Include thinking & command logs
    const rowThink = document.createElement('div');
    rowThink.className = 'ag-am-row';
    const lblThink = document.createElement('div');
    lblThink.className = 'ag-am-label';
    lblThink.textContent = tUi('Include thinking & command logs');
    const togThink = document.createElement('button');
    togThink.type = 'button';
    togThink.className = 'ag-cm-toggle';
    togThink.setAttribute('role', 'switch');
    togThink.setAttribute('aria-checked', exportIncludeThinkingLogs ? 'true' : 'false');
    togThink.addEventListener('click', () => {
      if (exportUiState.busy) return;
      exportIncludeThinkingLogs = !exportIncludeThinkingLogs;
      togThink.setAttribute('aria-checked', exportIncludeThinkingLogs ? 'true' : 'false');
    });
    rowThink.appendChild(lblThink);
    rowThink.appendChild(togThink);
    card.appendChild(rowThink);

    // Row 2: Include artifacts (brain)
    const rowArt = document.createElement('div');
    rowArt.className = 'ag-am-row';
    const lblArt = document.createElement('div');
    lblArt.className = 'ag-am-label';
    lblArt.textContent = tUi('Include artifacts & files (brain)');
    const togArt = document.createElement('button');
    togArt.type = 'button';
    togArt.className = 'ag-cm-toggle';
    togArt.setAttribute('role', 'switch');
    togArt.setAttribute('aria-checked', exportIncludeArtifacts ? 'true' : 'false');
    togArt.addEventListener('click', () => {
      if (exportUiState.busy) return;
      exportIncludeArtifacts = !exportIncludeArtifacts;
      togArt.setAttribute('aria-checked', exportIncludeArtifacts ? 'true' : 'false');
    });
    rowArt.appendChild(lblArt);
    rowArt.appendChild(togArt);
    card.appendChild(rowArt);

    // Row 3: Export action button + reveal folder
    const rowAction = document.createElement('div');
    rowAction.className = 'ag-am-row';
    const lblAction = document.createElement('div');
    lblAction.className = 'ag-am-label';
    lblAction.textContent = tUi('Export all conversations & projects');

    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'ag-exp-actions';

    const openFolderBtn = document.createElement('button');
    openFolderBtn.type = 'button';
    openFolderBtn.className = 'ag-am-action-btn ag-exp-open-btn';
    openFolderBtn.textContent = tUi('Open folder');
    openFolderBtn.style.display = exportUiState.outputPath && !exportUiState.busy && !exportUiState.isError ? 'inline-flex' : 'none';
    openFolderBtn.addEventListener('click', () => {
      if (exportUiState.outputPath && window.__AG_THEME_STORE__ && typeof window.__AG_THEME_STORE__.revealFile === 'function') {
        void window.__AG_THEME_STORE__.revealFile(exportUiState.outputPath);
      }
    });

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className = 'ag-exp-primary-btn';

    actionsWrap.appendChild(openFolderBtn);
    actionsWrap.appendChild(exportBtn);
    rowAction.appendChild(lblAction);
    rowAction.appendChild(actionsWrap);
    card.appendChild(rowAction);

    // Progress / result row inside card
    const progWrap = document.createElement('div');
    progWrap.className = 'ag-exp-progress-wrap';
    const progRow = document.createElement('div');
    progRow.className = 'ag-exp-progress-row';
    const progMsg = document.createElement('div');
    progMsg.className = 'ag-exp-progress-msg';
    const progPct = document.createElement('span');
    progPct.className = 'ag-exp-progress-pct';
    progRow.appendChild(progMsg);
    progRow.appendChild(progPct);
    const barTrack = document.createElement('div');
    barTrack.className = 'ag-exp-bar-track';
    const barFill = document.createElement('div');
    barFill.className = 'ag-exp-bar-fill';
    barTrack.appendChild(barFill);
    progWrap.appendChild(progRow);
    progWrap.appendChild(barTrack);
    card.appendChild(progWrap);

    const renderUiState = () => {
      const liveBtn = document.querySelector('#ag-application-export-section .ag-exp-primary-btn') || exportBtn;
      const liveOpen = document.querySelector('#ag-application-export-section .ag-exp-open-btn') || openFolderBtn;
      const liveWrap = document.querySelector('#ag-application-export-section .ag-exp-progress-wrap') || progWrap;
      const liveMsg = document.querySelector('#ag-application-export-section .ag-exp-progress-msg') || progMsg;
      const livePct = document.querySelector('#ag-application-export-section .ag-exp-progress-pct') || progPct;
      const liveFill = document.querySelector('#ag-application-export-section .ag-exp-bar-fill') || barFill;

      liveBtn.disabled = exportUiState.busy;
      liveBtn.innerHTML = exportUiState.busy
        ? `<span>${tUi('Exporting...')}</span>`
        : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span>${tUi('Export to ZIP')}</span>`;
      liveOpen.style.display = exportUiState.outputPath && !exportUiState.busy && !exportUiState.isError ? 'inline-flex' : 'none';
      const showProg = exportUiState.busy || Boolean(exportUiState.statusText);
      liveWrap.classList.toggle('ag-visible', showProg);
      liveMsg.textContent = exportUiState.statusText || '';
      liveMsg.classList.toggle('ag-err', Boolean(exportUiState.isError));
      livePct.textContent = exportUiState.busy && exportUiState.pct > 0 ? `${exportUiState.pct}%` : '';
      liveFill.style.width = `${Math.max(0, Math.min(100, exportUiState.pct || 0))}%`;
    };
    renderUiState();

    const pollJob = async (jobId) => {
      if (!exportUiState.busy || exportUiState.jobId !== jobId) return;
      try {
        const st = await window.__AG_THEME_STORE__.getExportStatus(jobId);
        if (!st || typeof st !== 'object') {
          throw new Error('Empty status');
        }
        if (st.state === 'picking') {
          exportUiState.statusText = tUi('Choosing save location...');
          exportUiState.pct = 5;
          renderUiState();
        } else if (st.state === 'exporting') {
          const cur = Number(st.current || 0);
          const tot = Number(st.total || 0);
          const pct = tot > 0 ? Math.max(8, Math.min(96, Math.round((cur / tot) * 90) + 6)) : 12;
          const ttl = st.currentTitle ? `: ${st.currentTitle}` : '';
          exportUiState.statusText = tot > 0
            ? `${tUi('Exporting...')} ${cur}/${tot}${ttl}`
            : tUi('Exporting...');
          exportUiState.pct = pct;
          renderUiState();
        } else if (st.state === 'done') {
          exportUiState.busy = false;
          exportUiState.isError = false;
          exportUiState.pct = 100;
          exportUiState.outputPath = st.outputPath || '';
          const convCount = st.conversationsTotal || 0;
          const projCount = st.projectsCount || 0;
          const sizeTxt = formatExportBytes(st.sizeBytes || 0);
          exportUiState.statusText = `${convCount} chats · ${projCount} projects · ${sizeTxt}`;
          renderUiState();
          return;
        } else if (st.state === 'cancelled') {
          exportUiState.busy = false;
          exportUiState.isError = false;
          exportUiState.pct = 0;
          exportUiState.statusText = tUi('Export cancelled');
          renderUiState();
          return;
        } else if (st.state === 'error') {
          exportUiState.busy = false;
          exportUiState.isError = true;
          exportUiState.pct = 0;
          exportUiState.statusText = `${tUi('Export failed')}: ${st.error || 'Unknown error'}`;
          renderUiState();
          return;
        }
      } catch (err) {
        exportUiState.busy = false;
        exportUiState.isError = true;
        exportUiState.pct = 0;
        exportUiState.statusText = `${tUi('Export failed')}: ${err && err.message ? err.message : err}`;
        renderUiState();
        return;
      }
      exportUiState.pollTimer = setTimeout(() => void pollJob(jobId), 300);
    };

    exportBtn.addEventListener('click', async () => {
      if (exportUiState.busy) return;
      if (!window.__AG_THEME_STORE__ || typeof window.__AG_THEME_STORE__.startExport !== 'function') {
        exportUiState.isError = true;
        exportUiState.statusText = `${tUi('Export failed')}: Addon store unavailable`;
        renderUiState();
        return;
      }
      clearTimeout(exportUiState.pollTimer);
      exportUiState.busy = true;
      exportUiState.isError = false;
      exportUiState.outputPath = '';
      exportUiState.pct = 5;
      exportUiState.statusText = tUi('Choosing save location...');
      renderUiState();
      try {
        const res = await window.__AG_THEME_STORE__.startExport({
          includeThinkingLogs: exportIncludeThinkingLogs,
          includeArtifacts: exportIncludeArtifacts,
        });
        const jobId = res && res.jobId;
        if (!jobId) throw new Error('Failed to start export job');
        exportUiState.jobId = jobId;
        void pollJob(jobId);
      } catch (err) {
        exportUiState.busy = false;
        exportUiState.isError = true;
        exportUiState.pct = 0;
        exportUiState.statusText = `${tUi('Export failed')}: ${err && err.message ? err.message : err}`;
        renderUiState();
      }
    });

    sec.appendChild(card);
    return sec;
  }

  function refreshApplicationExportText() {
    const sec = document.getElementById('ag-application-export-section');
    if (!sec || sec.dataset.lang === currentLanguage) return;
    const parent = sec.parentElement;
    const nextSib = sec.nextElementSibling;
    sec.remove();
    if (parent) {
      const rebuilt = buildApplicationExportSection();
      parent.insertBefore(rebuilt, nextSib);
    }
  }

  function syncApplicationSection() {
    syncCustomUiFont();
    const target = findApplicationInsertionPoint();
    const existing = document.getElementById('ag-application-export-section');
    if (!target) {
      if (existing) existing.remove();
      return;
    }
    const { parent, before } = target;
    let exportSec = existing;
    if (!exportSec || exportSec.parentElement !== parent) {
      if (exportSec) exportSec.remove();
      exportSec = buildApplicationExportSection();
      if (before) {
        parent.insertBefore(exportSec, before);
      } else {
        parent.appendChild(exportSec);
      }
    } else {
      refreshApplicationExportText();
    }
    const anchor = before || null;
    if (exportSec.nextElementSibling !== anchor) {
      parent.insertBefore(exportSec, anchor);
    }
  }

  // =========================================================================
  // ACCOUNT STATISTICS PANEL (SETTINGS -> ACCOUNT)
  // =========================================================================
  const ACCOUNT_STATS_LS_KEY = 'ag_account_stats_cache_v1';
  let accountStatsCache = (() => {
    try {
      const raw = localStorage.getItem(ACCOUNT_STATS_LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.ok && parsed.periods) return parsed;
      }
    } catch {}
    return null;
  })();
  let accountStatsLoading = false;
  let accountStatsError = '';
  let accountStatsTab = 'overview'; // 'overview' | 'models' | 'recent'
  let accountStatsPeriod = 'all'; // 'all' | '30d' | '7d'

  function isAccountAnchorText(txt) {
    return (
      txt === 'Manage your plan, credentials, and general preferences.' ||
      txt === 'Marketing emails' ||
      txt.startsWith('Your plan:') ||
      txt === 'Manage Account' ||
      txt === 'Sign out'
    );
  }

  function findAccountInsertionPoint() {
    const dialogScope = findOpenSettingsDialog();
    const rootScope = dialogScope || document;
    let isAccountTab = false;
    let isOtherTab = false;
    let anchorEl = null;
    let generalEl = null;
    const candidates = rootScope.querySelectorAll('h1, h2, h3, h4, button, div, span, p, label, summary, a');
    for (const el of candidates) {
      if (isInsideOurUi(el)) continue;
      if (!isElActuallyVisible(el, dialogScope)) continue;
      const txt = getElOrigText(el);
      if (
        !isOtherTab &&
        el.children.length === 0 &&
        (txt === 'Manage Antigravity app settings.' ||
          txt === "Configure the agent's visual theme and display preferences." ||
          isAppearanceAnchorText(txt))
      ) {
        isOtherTab = true;
      }
      if (!isAccountTab && el.children.length === 0 && isAccountAnchorText(txt)) {
        isAccountTab = true;
        anchorEl = el;
      }
      if (!generalEl && el.children.length === 0 && txt === 'General') {
        generalEl = el;
      }
    }
    if (!isAccountTab || isOtherTab || !anchorEl) return null;

    let scroller = anchorEl.parentElement;
    while (scroller && scroller !== document.body && scroller !== rootScope) {
      const st = getComputedStyle(scroller);
      if (st.overflowY === 'auto' || st.overflowY === 'scroll') break;
      scroller = scroller.parentElement;
    }
    if (scroller && scroller !== document.body) {
      const nonCustom = Array.from(scroller.children).filter(
        (c) => c.id !== 'ag-account-stats-section'
      );
      const container = nonCustom.length === 1 && nonCustom[0].tagName === 'DIV' ? nonCustom[0] : scroller;
      let beforeNode = null;
      if (generalEl && container.contains(generalEl)) {
        let cur = generalEl;
        while (cur && cur.parentElement !== container) {
          cur = cur.parentElement;
        }
        if (cur && cur.parentElement === container) {
          beforeNode = cur;
        }
      }
      if (!beforeNode) {
        beforeNode = Array.from(container.children).find((c) => c.id !== 'ag-account-stats-section') || null;
      }
      return { parent: container, before: beforeNode };
    }
    return null;
  }

  function formatCompactTokens(n) {
    const num = Number(n || 0);
    if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(2)}B`;
    if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
    if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
    return String(num);
  }

  function formatUsd(v) {
    const num = Number(v || 0);
    if (num >= 100) return `$${num.toFixed(0)}`;
    if (num >= 1) return `$${num.toFixed(2)}`;
    return `$${num.toFixed(3)}`;
  }

  function formatRelativeTime(tsSec) {
    const diff = Math.max(0, Math.floor(Date.now() / 1000) - Number(tsSec || 0));
    const isRu = currentLanguage === 'ru';
    if (diff < 90) return isRu ? 'только что' : 'just now';
    if (diff < 3600) {
      const m = Math.floor(diff / 60);
      return isRu ? `${m} мин назад` : `${m}m ago`;
    }
    if (diff < 86400) {
      const h = Math.floor(diff / 3600);
      return isRu ? `${h} ч назад` : `${h}h ago`;
    }
    const d = Math.floor(diff / 86400);
    return isRu ? `${d} дн назад` : `${d}d ago`;
  }

  function detectCurrentAccountEmail() {
    const emailRe = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
    const scope = findOpenSettingsDialog() || document;
    const nodes = scope.querySelectorAll('div, span, p');
    for (const el of nodes) {
      if (isInsideOurUi(el) || el.children.length > 0) continue;
      const txt = (el.textContent || '').trim();
      if (!txt || txt.length > 80 || txt.includes('...')) continue;
      const m = txt.match(emailRe);
      if (m) return m[0].toLowerCase();
    }
    return statsCurrentAccount || 'default';
  }

  function syncStatsAccountContext() {
    const acct = detectCurrentAccountEmail();
    if (acct && acct !== statsCurrentAccount) {
      statsCurrentAccount = acct;
      persistStore();
      return true;
    }
    return false;
  }

  function setRefreshBtnState(mode) {
    const btn = document.querySelector('#ag-account-stats-section .ag-st-refresh-btn');
    if (!btn) return;
    const isRu = currentLanguage === 'ru';
    const lbl = btn.querySelector('span');
    if (mode === 'loading') {
      btn.disabled = true;
      btn.classList.add('loading');
      if (lbl) lbl.textContent = isRu ? 'Обновление...' : 'Refreshing...';
    } else if (mode === 'done') {
      btn.disabled = false;
      btn.classList.remove('loading');
      if (lbl) lbl.textContent = isRu ? 'Обновлено ✓' : 'Updated ✓';
      setTimeout(() => {
        if (!accountStatsLoading) setRefreshBtnState('idle');
      }, 1500);
    } else {
      btn.disabled = false;
      btn.classList.remove('loading');
      if (lbl) lbl.textContent = tUi('Refresh');
    }
  }

  function fetchAccountStats(force = false) {
    if (accountStatsLoading) return;
    const acctChanged = syncStatsAccountContext();
    const nowSec = Math.floor(Date.now() / 1000);
    const cacheAge = accountStatsCache && accountStatsCache.generatedAt ? nowSec - Number(accountStatsCache.generatedAt) : 999999;
    if (accountStatsCache && !force && !acctChanged && cacheAge < 30) return;
    const store = window.__AG_THEME_STORE__;
    if (!store || typeof store.getAccountStats !== 'function') {
      accountStatsError = 'Account stats bridge unavailable';
      return;
    }
    accountStatsLoading = true;
    accountStatsError = '';
    setRefreshBtnState('loading');
    if (!accountStatsCache) renderAccountStatsBody();
    Promise.resolve(store.getAccountStats())
      .then((res) => {
        accountStatsLoading = false;
        if (res && res.ok && res.periods) {
          accountStatsCache = res;
          accountStatsError = '';
          try {
            localStorage.setItem(ACCOUNT_STATS_LS_KEY, JSON.stringify(res));
          } catch {}
          setRefreshBtnState(force ? 'done' : 'idle');
        } else {
          accountStatsError = (res && res.error) || 'Failed to load statistics';
          setRefreshBtnState('idle');
        }
        renderAccountStatsBody();
      })
      .catch((err) => {
        accountStatsLoading = false;
        setRefreshBtnState('idle');
        accountStatsError = String(err && err.message ? err.message : err);
        renderAccountStatsBody();
      });
  }

  function ensureStatsTooltip() {
    let tt = document.getElementById('ag-st-tooltip');
    if (!tt) {
      tt = document.createElement('div');
      tt.id = 'ag-st-tooltip';
      document.body.appendChild(tt);
    }
    return tt;
  }

  function showStatsTooltip(cell, dateStr, subStr) {
    const tt = ensureStatsTooltip();
    tt.innerHTML = '';
    const dEl = document.createElement('div');
    dEl.className = 'ag-st-tt-date';
    dEl.textContent = dateStr;
    const sEl = document.createElement('div');
    sEl.className = 'ag-st-tt-sub';
    sEl.textContent = subStr;
    tt.appendChild(dEl);
    tt.appendChild(sEl);
    const rect = cell.getBoundingClientRect();
    tt.classList.add('visible');
    const ttRect = tt.getBoundingClientRect();
    let left = rect.left + rect.width / 2 - ttRect.width / 2;
    left = Math.max(8, Math.min(window.innerWidth - ttRect.width - 8, left));
    let top = rect.top - ttRect.height - 8;
    if (top < 8) top = rect.bottom + 8;
    tt.style.left = `${Math.round(left)}px`;
    tt.style.top = `${Math.round(top)}px`;
  }

  function hideStatsTooltip() {
    const tt = document.getElementById('ag-st-tooltip');
    if (tt) tt.classList.remove('visible');
  }

  function renderAccountStatsBody() {
    const sec = document.getElementById('ag-account-stats-section');
    if (!sec) return;
    const bodyEl = sec.querySelector('.ag-st-body');
    if (!bodyEl) return;

    sec.querySelectorAll('[data-st-tab]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-st-tab') === accountStatsTab);
    });
    sec.querySelectorAll('[data-st-period]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-st-period') === accountStatsPeriod);
    });

    if (accountStatsLoading && !accountStatsCache) {
      bodyEl.innerHTML = `<div class="ag-st-foot-note">${tUi('Loading statistics...')}</div>`;
      return;
    }
    if (accountStatsError && !accountStatsCache) {
      bodyEl.innerHTML = `<div class="ag-st-foot-note" style="color:var(--ag-t-danger-text)">${accountStatsError}</div>`;
      return;
    }
    const periodData = accountStatsCache && accountStatsCache.periods && accountStatsCache.periods[accountStatsPeriod];
    if (!periodData || !periodData.messages) {
      bodyEl.innerHTML = `<div class="ag-st-foot-note">${tUi('No conversation data found yet.')}</div>`;
      return;
    }

    const isRu = currentLanguage === 'ru';
    const dayUnit = isRu ? 'д' : 'd';

    if (accountStatsTab === 'overview') {
      const fav = periodData.favoriteModel;
      const metrics = [
        { label: tUi('Sessions'), val: periodData.sessions.toLocaleString() },
        { label: tUi('Messages'), val: periodData.messages.toLocaleString() },
        {
          label: tUi('Total tokens'),
          val: formatCompactTokens(periodData.totalTokens),
          sub: `${formatCompactTokens(periodData.inputTokens)} ${tUi('statsIn')} · ${formatCompactTokens(periodData.outputTokens)} ${tUi('statsOut')}`,
        },
        {
          label: tUi('API Cost'),
          val: formatUsd(periodData.totalCostUsd),
          accent: true,
          sub: tUi('statsOfficialRates'),
        },
        { label: tUi('Active days'), val: String(periodData.activeDays) },
        {
          label: tUi('Streak'),
          val: `${periodData.currentStreak}${dayUnit} / ${periodData.bestStreak}${dayUnit}`,
        },
        { label: tUi('Peak hour'), val: periodData.peakHour || '00:00' },
        {
          label: tUi('Favorite model'),
          val: fav ? fav.name : '—',
          isModel: true,
          sub: fav ? `${fav.requests} ${tUi('statsReqs')}` : '',
        },
      ];

      const grid = document.createElement('div');
      grid.className = 'ag-st-grid';
      for (const m of metrics) {
        const card = document.createElement('div');
        card.className = 'ag-st-metric';
        const lbl = document.createElement('div');
        lbl.className = 'ag-st-m-label';
        lbl.textContent = m.label;
        const val = document.createElement('div');
        val.className = 'ag-st-m-val' + (m.accent ? ' ag-st-accent' : '') + (m.isModel ? ' ag-st-model-val' : '');
        val.textContent = m.val;
        val.title = m.val;
        card.appendChild(lbl);
        card.appendChild(val);
        if (m.sub) {
          const sub = document.createElement('div');
          sub.className = 'ag-st-m-sub';
          sub.textContent = m.sub;
          card.appendChild(sub);
        }
        grid.appendChild(card);
      }

      const hm = document.createElement('div');
      hm.className = 'ag-st-heatmap';
      hm.addEventListener('mouseleave', hideStatsTooltip);
      const hmDays = periodData.heatmap || [];
      const maxLog = Math.max(1, ...hmDays.map((d) => Math.log1p(Number(d.tokens || 0))));
      for (let col = 0; col < 20; col++) {
        const colEl = document.createElement('div');
        colEl.className = 'ag-st-hm-col';
        for (let row = 0; row < 7; row++) {
          const item = hmDays[col * 7 + row];
          const cell = document.createElement('div');
          cell.className = 'ag-st-hm-cell';
          if (item && item.tokens > 0) {
            const ratio = Math.log1p(item.tokens) / maxLog;
            if (ratio >= 0.85) cell.classList.add('l4');
            else if (ratio >= 0.68) cell.classList.add('l3');
            else if (ratio >= 0.48) cell.classList.add('l2');
            else cell.classList.add('l1');
            const subTxt = `${formatCompactTokens(item.tokens)} ${tUi('statsTokens')} · ${formatUsd(item.costUsd)} · ${item.requests} ${tUi('statsReqs')}`;
            cell.addEventListener('mouseenter', () => showStatsTooltip(cell, item.date, subTxt));
          } else if (item) {
            const emptyTxt = isRu ? 'Нет активности' : 'No activity';
            cell.addEventListener('mouseenter', () => showStatsTooltip(cell, item.date, emptyTxt));
          }
          colEl.appendChild(cell);
        }
        hm.appendChild(colEl);
      }

      const warPeaceX = Math.max(1, Math.round(periodData.totalTokens / 750_000));
      const foot = document.createElement('div');
      foot.className = 'ag-st-foot-note';
      foot.textContent = isRu
        ? `Вы использовали ~${warPeaceX}x больше токенов, чем в «Война и мире» · По официальной цене API: ${formatUsd(periodData.totalCostUsd)}`
        : `You used ~${warPeaceX}x more tokens than "War and Peace" · Official API value: ${formatUsd(periodData.totalCostUsd)}`;

      bodyEl.replaceChildren(grid, hm, foot);
      return;
    }

    if (accountStatsTab === 'models') {
      const list = document.createElement('div');
      list.className = 'ag-st-list';
      for (const m of periodData.models || []) {
        const row = document.createElement('div');
        row.className = 'ag-st-row';

        const top = document.createElement('div');
        top.className = 'ag-st-row-top';
        const title = document.createElement('div');
        title.className = 'ag-st-row-title';
        title.textContent = m.name;
        const meta = document.createElement('div');
        meta.className = 'ag-st-row-meta';
        meta.textContent = `${m.sharePct}% · ${formatCompactTokens(m.totalTokens)} · ${formatUsd(m.costUsd)}`;
        const hideBtn = document.createElement('button');
        hideBtn.type = 'button';
        hideBtn.className = 'ag-st-hide-btn';
        hideBtn.textContent = '×';
        hideBtn.title = isRu ? 'Скрыть модель из статистики этого аккаунта' : 'Hide model from this account stats';
        hideBtn.addEventListener('click', () => {
          const acct = detectCurrentAccountEmail();
          statsCurrentAccount = acct;
          const prev = Array.isArray(statsExcludedModels[acct]) ? statsExcludedModels[acct] : [];
          if (!prev.includes(m.name)) {
            statsExcludedModels[acct] = [...prev, m.name];
            persistStore();
            try { localStorage.removeItem(ACCOUNT_STATS_LS_KEY); } catch {}
            accountStatsCache = null;
            fetchAccountStats(true);
          }
        });
        const rightWrap = document.createElement('div');
        rightWrap.style.cssText = 'display:inline-flex;align-items:center;gap:6px;flex-shrink:0;';
        rightWrap.appendChild(meta);
        rightWrap.appendChild(hideBtn);
        top.appendChild(title);
        top.appendChild(rightWrap);

        const bar = document.createElement('div');
        bar.className = 'ag-st-bar';
        const fill = document.createElement('div');
        fill.className = 'ag-st-bar-fill';
        fill.style.width = `${Math.max(2, Math.min(100, m.sharePct))}%`;
        bar.appendChild(fill);

        const sub = document.createElement('div');
        sub.className = 'ag-st-m-sub';
        sub.textContent = `${m.requests} ${tUi('statsReqs')} · $${m.priceIn}/1M ${tUi('statsIn')} · $${m.priceCache}/1M ${tUi('statsCache')} · $${m.priceOut}/1M ${tUi('statsOut')}`;

        row.appendChild(top);
        row.appendChild(bar);
        row.appendChild(sub);
        list.appendChild(row);
      }
      const curAcct = detectCurrentAccountEmail();
      const hiddenList = Array.isArray(statsExcludedModels[curAcct]) ? statsExcludedModels[curAcct] : [];
      if (hiddenList.length > 0) {
        const restoreBtn = document.createElement('button');
        restoreBtn.type = 'button';
        restoreBtn.className = 'ag-st-refresh-btn';
        restoreBtn.style.alignSelf = 'flex-start';
        restoreBtn.textContent = isRu
          ? `Показать скрытые модели (${hiddenList.length})`
          : `Restore hidden models (${hiddenList.length})`;
        restoreBtn.addEventListener('click', () => {
          delete statsExcludedModels[curAcct];
          persistStore();
          try { localStorage.removeItem(ACCOUNT_STATS_LS_KEY); } catch {}
          accountStatsCache = null;
          fetchAccountStats(true);
        });
        list.appendChild(restoreBtn);
      }
      bodyEl.replaceChildren(list);
      return;
    }

    // Recent tab
    const recList = document.createElement('div');
    recList.className = 'ag-st-list';
    for (const r of periodData.recent || []) {
      const row = document.createElement('div');
      row.className = 'ag-st-row';
      const top = document.createElement('div');
      top.className = 'ag-st-row-top';
      const title = document.createElement('div');
      title.className = 'ag-st-row-title';
      title.textContent = r.title || `Chat ${String(r.id || '').slice(0, 8)}`;
      const meta = document.createElement('div');
      meta.className = 'ag-st-row-meta';
      meta.textContent = `${r.model} · ${formatRelativeTime(r.lastTs)}`;
      top.appendChild(title);
      top.appendChild(meta);

      const sub = document.createElement('div');
      sub.className = 'ag-st-m-sub';
      sub.textContent = `${formatCompactTokens(r.tokens)} ${tUi('statsTokens')} · ${formatUsd(r.costUsd)} · ${r.requests} ${tUi('statsReqs')}`;

      row.appendChild(top);
      row.appendChild(sub);
      recList.appendChild(row);
    }
    bodyEl.replaceChildren(recList);
  }

  function buildAccountStatsSection() {
    const sec = document.createElement('div');
    sec.id = 'ag-account-stats-section';
    sec.dataset.lang = currentLanguage;

    const header = document.createElement('div');
    header.className = 'ag-am-header';
    const title = document.createElement('div');
    title.className = 'ag-am-title';
    title.textContent = tUi('Account Statistics');
    const refBtn = document.createElement('button');
    refBtn.type = 'button';
    refBtn.className = 'ag-st-refresh-btn';
    refBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg><span>${tUi('Refresh')}</span>`;
    refBtn.addEventListener('click', () => fetchAccountStats(true));
    header.appendChild(title);
    header.appendChild(refBtn);
    sec.appendChild(header);

    const desc = document.createElement('div');
    desc.className = 'ag-am-desc';
    desc.textContent = tUi('Usage across all local conversations and official API cost estimate.');
    sec.appendChild(desc);

    const card = document.createElement('div');
    card.className = 'ag-st-card';

    const topbar = document.createElement('div');
    topbar.className = 'ag-st-topbar';

    const tabSeg = document.createElement('div');
    tabSeg.className = 'ag-st-seg';
    for (const [id, key] of [['overview', 'Overview'], ['models', 'StatsModels'], ['recent', 'Recent']]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ag-st-seg-btn';
      btn.setAttribute('data-st-tab', id);
      btn.textContent = tUi(key);
      btn.addEventListener('click', () => {
        accountStatsTab = id;
        renderAccountStatsBody();
      });
      tabSeg.appendChild(btn);
    }

    const perSeg = document.createElement('div');
    perSeg.className = 'ag-st-seg';
    for (const [id, key] of [['all', 'AllTime'], ['30d', '30d'], ['7d', '7d']]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ag-st-seg-btn';
      btn.setAttribute('data-st-period', id);
      btn.textContent = tUi(key);
      btn.addEventListener('click', () => {
        accountStatsPeriod = id;
        renderAccountStatsBody();
      });
      perSeg.appendChild(btn);
    }

    topbar.appendChild(tabSeg);
    topbar.appendChild(perSeg);
    card.appendChild(topbar);

    const bodyEl = document.createElement('div');
    bodyEl.className = 'ag-st-body';
    card.appendChild(bodyEl);
    sec.appendChild(card);

    return sec;
  }

  function syncAccountStatsSection() {
    const target = findAccountInsertionPoint();
    const existing = document.getElementById('ag-account-stats-section');
    if (!target) {
      if (existing) existing.remove();
      return;
    }
    const { parent, before } = target;
    let sec = existing;
    if (!sec || sec.parentElement !== parent || sec.dataset.lang !== currentLanguage) {
      if (sec) sec.remove();
      sec = buildAccountStatsSection();
      if (before) {
        parent.insertBefore(sec, before);
      } else {
        parent.appendChild(sec);
      }
      renderAccountStatsBody();
      fetchAccountStats(false);
    }
    const anchor = before || null;
    if (sec.nextElementSibling !== anchor) {
      parent.insertBefore(sec, anchor);
    }
  }

  // =========================================================================
  // DYNAMIC USAGE QUOTA CIRCLE COLORS (GREEN / YELLOW / ORANGE / RED)
  // =========================================================================
  function getQuotaColor(pct) {
    if (pct >= 70) return '#4ade80'; // green: много лимитов
    if (pct >= 40) return '#facc15'; // yellow: нормальное количество
    if (pct >= 15) return '#fb923c'; // orange: уже меньше
    return '#ef4444';                // red: очень мало / 0%
  }

  function colorizeUsageCircles(root = document) {
    if (!root || (root.nodeType === 1 && isInsideOurUi(root))) return;
    const svgs =
      root.nodeType === 1 && root.tagName === 'svg'
        ? [root]
        : root.querySelectorAll
        ? root.querySelectorAll('svg')
        : [];
    for (const svg of svgs) {
      if (isInsideOurUi(svg)) continue;
      const circles = svg.querySelectorAll('circle');
      if (circles.length < 2) continue;

      let pct = null;
      let container = svg.parentElement;
      for (let depth = 0; depth < 3 && container && container !== document.body; depth++) {
        const txt = (container.textContent || '').trim();
        if (txt.length <= 28) {
          const m = txt.match(/\b(\d{1,3})\s*%/);
          if (m) {
            const val = parseInt(m[1], 10);
            if (val >= 0 && val <= 100) {
              pct = val;
              break;
            }
          }
        }
        container = container.parentElement;
      }
      if (pct === null) continue;

      const color = getQuotaColor(pct);
      let arc = null;
      let track = null;
      for (const c of circles) {
        const hasDash =
          c.hasAttribute('stroke-dasharray') ||
          c.hasAttribute('stroke-dashoffset') ||
          Boolean(c.style.strokeDasharray) ||
          Boolean(c.style.strokeDashoffset);
        if (hasDash) {
          arc = c;
        } else if (!track) {
          track = c;
        }
      }
      if (!arc) {
        arc = circles[circles.length - 1];
        track = circles[0];
      }

      if (arc) {
        arc.style.setProperty('stroke', color, 'important');
      }
      if (track && track !== arc) {
        if (pct === 0) {
          track.style.setProperty('stroke', 'rgba(239, 68, 68, 0.42)', 'important');
        } else {
          track.style.removeProperty('stroke');
        }
      }
    }
  }

  // =========================================================================
  // EFFORT SLIDER INSIDE MODEL DROPDOWN MENU (REAL EFFORT SWITCHING)
  // =========================================================================
  const discoveredModelEfforts = {};
  const knownChevronMarkups = new Set();
  let silentSubmenuActive = false;
  let silentSubmenuTimer = 0;
  let effortApplySeq = 0;
  let effortApplyingUntil = 0;
  let pendingRowSwitchUntil = 0;
  let globalHoverGuardInstalled = false;

  const EFFORT_LEVEL_COLORS = {
    Minimal: '#38bdf8',      // Crisp ice-cyan — минимальный / сверхбыстрый
    Low: '#34d399',          // Emerald mint — лёгкий и быстрый
    Medium: '#60a5fa',       // Sky blue — сбалансированный стандартный
    High: '#fb923c',         // Warm amber-orange — глубокое размышление
    'Extra High': '#c084fc', // Vivid violet — максимальный / ультра
  };

  function getEffortLevelColor(levelName) {
    if (!levelName) return EFFORT_LEVEL_COLORS.Medium;
    const norm = classifyEffortOptionText(levelName) || levelName;
    return EFFORT_LEVEL_COLORS[norm] || EFFORT_LEVEL_COLORS.Medium;
  }

  function parseHexRgb(hex) {
    const h = String(hex || '#60a5fa').replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function interpolateEffortColor(efforts, ratio) {
    if (!efforts || efforts.length === 0) return EFFORT_LEVEL_COLORS.Medium;
    if (efforts.length === 1) return getEffortLevelColor(efforts[0]);
    const clamped = Math.max(0, Math.min(1, ratio));
    const pos = clamped * (efforts.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(efforts.length - 1, Math.ceil(pos));
    const rawT = pos - lo;
    const t = rawT * rawT * (3 - 2 * rawT);
    const c1 = parseHexRgb(getEffortLevelColor(efforts[lo]));
    const c2 = parseHexRgb(getEffortLevelColor(efforts[hi]));
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
    return `rgb(${r}, ${g}, ${b})`;
  }

  function setSilentSubmenuMode(active) {
    clearTimeout(silentSubmenuTimer);
    silentSubmenuActive = active;
    if (active) {
      silentSubmenuTimer = setTimeout(() => {
        silentSubmenuActive = false;
        cleanupSilentSubmenuMarkers();
      }, 900);
    } else {
      cleanupSilentSubmenuMarkers();
    }
  }

  function cleanupSilentSubmenuMarkers() {
    document.querySelectorAll('[data-ag-silent-submenu="1"], [data-ag-blocked-submenu="1"]').forEach((el) => {
      el.removeAttribute('data-ag-silent-submenu');
      el.removeAttribute('data-ag-blocked-submenu');
    });
  }

  function extractEffortFromText(txt) {
    if (!txt) return null;
    const low = txt.toLowerCase().replace(/\s+/g, ' ');
    if (
      low.includes('extra high') ||
      low.includes('extra-high') ||
      /\bxhigh\b|\bx-high\b|\bmaximum\b|\bmax\b|сверхвысок|максимальн|sehr hoch|très élevé|muy alto|muito alto|极高|最高|매우 높음|مرتفع جدًا/.test(low)
    ) {
      return 'Extra High';
    }
    if (/\bhigh\b|\bhoch\b|\bélevé\b|\balto\b|высокий|높음|مرتفع/.test(low) || /(?:^|\s)高(?:\s|$)/.test(low)) return 'High';
    if (/\bminimal\b|\bmin\b|минимальн|mínimo|极简|最小|최소|مختصر/.test(low)) return 'Minimal';
    if (/\blow\b|\bniedrig\b|\bfaible\b|\bbajo\b|\bbaixo\b|низкий|낮음|منخفض/.test(low) || /(?:^|\s)低(?:\s|$)/.test(low)) return 'Low';
    if (/\bmedium\b|\bstandard\b|\bnormal\b|\bmittel\b|\bmoyen\b|\bmedio\b|\bmédio\b|средний|보통|متوسط/.test(low) || /(?:^|\s)中(?:\s|$)/.test(low)) return 'Medium';
    return null;
  }

  function parseEffortFromText(txt) {
    return extractEffortFromText(txt) || 'Medium';
  }

  function stripModelNamesFromText(txt) {
    if (!txt) return '';
    let out = txt;
    for (const m of MODEL_CATALOG) {
      const candidates = [m.original, customModelNames[m.key]].filter((s) => s && s.trim());
      for (const name of candidates) {
        const escaped = name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        out = out.replace(new RegExp(escaped, 'gi'), ' ');
      }
    }
    return out;
  }

  function classifyEffortOptionText(raw) {
    if (!raw) return null;
    const clean = raw.trim().replace(/\s+/g, ' ');
    if (!clean || clean.length > 90) return null;
    const low = clean.toLowerCase();

    // Never classify a string that mentions a model name as an effort option
    for (const m of MODEL_CATALOG) {
      const cName = (customModelNames[m.key] || '').trim().toLowerCase();
      if (low.includes(m.original.toLowerCase()) || (cName && low.includes(cName))) {
        return null;
      }
    }

    if (
      low === 'extra high' ||
      low === 'extra-high' ||
      low === 'extra' ||
      low === 'xhigh' ||
      low === 'x-high' ||
      low === 'max' ||
      low === 'maximum' ||
      low === 'сверхвысокий' ||
      low === 'максимальный' ||
      /^(?:extra[\s-]+high|x-?high|maximum|max)(?:[\s:–—\-·•(\n]|$)/.test(low)
    ) {
      return 'Extra High';
    }
    if (low === 'high' || low === 'высокий' || /^high(?:[\s:–—\-·•(\n]|$)/.test(low)) {
      return 'High';
    }
    if (
      low === 'medium' ||
      low === 'normal' ||
      low === 'standard' ||
      low === 'средний' ||
      /^(?:medium|normal|standard)(?:[\s:–—\-·•(\n]|$)/.test(low)
    ) {
      return 'Medium';
    }
    if (
      low === 'minimal' ||
      low === 'min' ||
      low === 'минимальный' ||
      low === 'минимально' ||
      low === 'мин' ||
      low === 'мин.' ||
      /^(?:minimal|min)(?:[\s:–—\-·•(\n]|$)/.test(low)
    ) {
      return 'Minimal';
    }
    if (
      low === 'low' ||
      low === 'низкий' ||
      /^low(?:[\s:–—\-·•(\n]|$)/.test(low)
    ) {
      return 'Low';
    }
    return null;
  }

  function containerHasPrimaryCatalogModels(el) {
    if (!el) return false;
    const low = getElOrigText(el).toLowerCase();
    let hits = 0;
    for (const m of MODEL_CATALOG) {
      const cLow = (customModelNames[m.key] || '').trim().toLowerCase();
      if (low.includes(m.original.toLowerCase()) || (cLow && low.includes(cLow))) {
        hits++;
        if (hits >= 2) return true;
      }
    }
    const sanitized = low.replace(
      /\b(?:gemini models|claude and gpt models|google ai pro|google ai ultra|upgrade to ai ultra|weekly limit)\b/gi,
      ' '
    );
    const modelMatches = sanitized.match(
      /\b(?:gemini|claude|gpt|openai|codex|deepseek|llama|mistral|qwen)[\s-]+[a-z0-9][a-z0-9._-]*/gi
    );
    if (modelMatches && new Set(modelMatches.map((x) => x.replace(/\s+/g, ' ').trim())).size >= 2) {
      return true;
    }
    return false;
  }

  function findOpenModelMenu() {
    // Anchor on "View Usage" inside the open Model dropdown (language-independent via originalUiText)
    const all = document.querySelectorAll('div, span, button, a, p');
    let usageEl = null;
    for (const el of all) {
      if (isInsideOurUi(el)) continue;
      if (el.children.length > 0) continue;
      if (getElOrigText(el) === 'View Usage') {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          usageEl = el;
          break;
        }
      }
    }
    if (!usageEl) return null;

    // Walk up to the actual Model menu container (must hold at least 2 real model rows + "View Usage",
    // so opening the "View Usage" right popup containing "Gemini Models" NEVER hijacks this anchor!)
    let menu = usageEl.parentElement;
    while (menu && menu !== document.body) {
      const txt = getElOrigText(menu);
      if (
        txt.includes('View Usage') &&
        containerHasPrimaryCatalogModels(menu) &&
        menu.getBoundingClientRect().width < 560 &&
        collectMenuModelRows(menu, menu, usageEl, false).length >= 2
      ) {
        break;
      }
      menu = menu.parentElement;
    }
    if (!menu || menu === document.body) return null;

    // Ignore menus currently in Radix closing exit state
    let chk = menu;
    while (chk && chk !== document.body) {
      if (
        chk.getAttribute('data-state') === 'closed' ||
        chk.hasAttribute('hidden') ||
        chk.getAttribute('aria-hidden') === 'true'
      ) {
        return null;
      }
      chk = chk.parentElement;
    }

    // Find the direct child row in menu's list container that holds "View Usage"
    let usageRow = usageEl;
    while (
      usageRow.parentElement &&
      usageRow.parentElement !== menu &&
      getElOrigText(usageRow.parentElement).length <= 28
    ) {
      usageRow = usageRow.parentElement;
    }
    const listParent = usageRow.parentElement || menu;
    // If there is a separator right before usageRow, insert before that separator
    let insertBeforeEl = usageRow;
    const prev = usageRow.previousElementSibling;
    if (prev && (prev.tagName === 'HR' || prev.getAttribute('role') === 'separator' || (prev.textContent || '').trim() === '')) {
      insertBeforeEl = prev;
    }
    return { menu, listParent, insertBeforeEl, usageEl };
  }

  function getReactProps(el) {
    if (!el) return null;
    for (const k of Object.keys(el)) {
      if (k.startsWith('__reactProps$')) return el[k];
    }
    return null;
  }

  function getReactFiber(el) {
    if (!el) return null;
    for (const k of Object.keys(el)) {
      if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) {
        return el[k];
      }
    }
    return null;
  }

  function findRowTriggerElement(outerRow) {
    if (!outerRow) return null;
    const candidates = [
      outerRow,
      ...Array.from(
        outerRow.querySelectorAll('[role="menuitem"], [aria-haspopup], [data-radix-collection-item], button, div')
      ),
    ];
    let best = outerRow;
    let bestScore = -1;

    for (const el of candidates) {
      if (isInsideOurUi(el)) continue;
      const r = el.getBoundingClientRect();
      // Strictly require full-row width (>= 120px) so we NEVER pick tiny info (i) buttons or badges
      if (r.width < 120 || r.height < 18 || r.height > 76) continue;

      let score = 0;
      if (el.hasAttribute('aria-haspopup')) score += 110;
      if (el.hasAttribute('data-radix-collection-item')) score += 95;
      if (el.getAttribute('role') === 'menuitem') score += 90;
      if (el.tagName === 'BUTTON') score += 55;
      const rp = getReactProps(el);
      if (rp) {
        if (typeof rp.onPointerMove === 'function') score += 45;
        if (typeof rp.onMouseEnter === 'function' || typeof rp.onPointerEnter === 'function') score += 40;
        if (typeof rp.onKeyDown === 'function') score += 30;
      }
      if (el === outerRow) score += 10;

      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }
    return best;
  }

  function rowContainsOtherNonOrchModel(el, targetModel) {
    const low = (el.textContent || '').toLowerCase();
    for (const m of MODEL_CATALOG) {
      if (m.key === 'orchestrator' || m.key === targetModel.key) continue;
      const cLow = (customModelNames[m.key] || '').trim().toLowerCase();
      if (low.includes(m.original.toLowerCase()) || (cLow && low.includes(cLow))) {
        return true;
      }
    }
    return false;
  }

  function collectMenuModelRows(menu, listParent, usageEl, isSubmenuPopup = false) {
    const rowsByKey = new Map();
    const menuRect = menu.getBoundingClientRect();
    const orch = MODEL_CATALOG.find((m) => m.key === 'orchestrator');
    const orchCustom = orch ? (customModelNames[orch.key] || '').trim().toLowerCase() : '';

    const walker = document.createTreeWalker(menu, NodeFilter.SHOW_TEXT, null);
    let tn;
    while ((tn = walker.nextNode())) {
      if (isInsideOurUi(tn)) continue;
      if (usageEl && usageEl.contains(tn)) continue;
      const tLow = (tn.nodeValue || '').trim().toLowerCase();
      if (!tLow || tLow.length > 90) continue;

      // When scanning the main Model menu, skip text nodes inside hidden (display:none) or floating side submenus
      if (!isSubmenuPopup && menuRect.width > 0 && tn.parentElement) {
        const pr = tn.parentElement.getBoundingClientRect();
        if (pr.width === 0 || pr.height === 0 || pr.left > menuRect.right - 28 || pr.right < menuRect.left + 28) {
          continue;
        }
      }

      for (const m of MODEL_CATALOG) {
        if (rowsByKey.has(m.key)) continue;
        const customLow = (customModelNames[m.key] || '').trim().toLowerCase();
        const origLow = m.original.toLowerCase();
        const matches =
          m.key === 'orchestrator'
            ? tLow.startsWith('orchestrator') || (customLow && tLow.startsWith(customLow))
            : (customLow && tLow.includes(customLow)) || tLow.includes(origLow);
        if (!matches) continue;

        let el = tn.parentElement;
        let outerRow = null;
        while (el && el !== menu && el !== listParent) {
          if (usageEl && el.contains(usageEl)) break;
          const txt = (el.textContent || '').trim();
          const r = el.getBoundingClientRect();
          if (txt.length > 125 || r.height > 76) break;

          const rowLow = txt.toLowerCase();
          const isOrchRow = rowLow.startsWith('orchestrator') || (orchCustom && rowLow.startsWith(orchCustom));
          if (m.key !== 'orchestrator' && isOrchRow) {
            outerRow = null;
            break;
          }
          if (m.key === 'orchestrator' && !isOrchRow && outerRow) {
            break;
          }
          if (m.key !== 'orchestrator' && rowContainsOtherNonOrchModel(el, m)) {
            break;
          }

          if ((r.height >= 22 && r.width >= 130) || (isSubmenuPopup && r.width === 0 && r.height === 0)) {
            outerRow = el;
          }
          el = el.parentElement;
        }

        if (outerRow) {
          rowsByKey.set(m.key, {
            model: m,
            outerRow,
            triggerEl: findRowTriggerElement(outerRow),
            nameNode: tn,
          });
        }
      }
    }

    return Array.from(rowsByKey.values());
  }

  function extractNativeRowModelTitle(rowEl) {
    if (!rowEl || isInsideOurUi(rowEl)) return '';
    const walker = document.createTreeWalker(rowEl, NodeFilter.SHOW_TEXT, null);
    let tn;
    while ((tn = walker.nextNode())) {
      if (isInsideOurUi(tn)) continue;
      // Ignore badge pills like "New (i)"
      const p = tn.parentElement;
      if (!p) continue;
      if (p.closest && p.closest('[role="tooltip"]')) continue;
      const pillParent = p.closest('span, div');
      if (pillParent && pillParent !== rowEl && pillParent.querySelector && pillParent.querySelector('svg circle')) {
        const pt = (originalUiText.get(tn) || tn.nodeValue || '').trim();
        if (/^new$/i.test(pt)) continue;
      }
      const orig = (originalNodeText.get(tn) || originalUiText.get(tn) || tn.nodeValue || '').replace(/\s+/g, ' ').trim();
      if (!orig || orig.length < 3 || orig.length > 64) continue;
      if (classifyEffortOptionText(orig)) continue;
      const cleaned = orig
        .replace(/\s+(?:Extra High|Minimal|Low|Medium|High)\s*$/i, '')
        .replace(/\s+New\s*$/i, '')
        .trim();
      if (isReservedNonModelLabel(cleaned)) continue;
      return cleaned;
    }
    return '';
  }

  function discoverModelsFromOpenMenu(menu, listParent, usageEl) {
    if (!menu || !listParent) return;
    const menuRect = menu.getBoundingClientRect();
    const knownRows = collectMenuModelRows(menu, listParent, usageEl, false);
    const rowsContainer = (knownRows[0] && knownRows[0].outerRow && knownRows[0].outerRow.parentElement) || listParent;
    if (!rowsContainer) return;

    const seenNativeKeys = [];
    let changed = false;

    for (const ch of Array.from(rowsContainer.children)) {
      if (!ch || ch.nodeType !== 1 || isInsideOurUi(ch)) continue;
      if (usageEl && (ch === usageEl || ch.contains(usageEl))) continue;
      const r = ch.getBoundingClientRect();
      if (r.width < 120 || r.height < 22 || r.height > 74) continue;
      if (menuRect.width > 0 && (r.left > menuRect.right - 28 || r.right < menuRect.left + 28)) continue;

      const rowOrigText = getElOrigText(ch).replace(/\s+/g, ' ').trim();
      if (!rowOrigText) continue;
      if (/^(?:upgrade|google ai|get more|view usage|model)/i.test(rowOrigText)) continue;

      const rowLow = rowOrigText.toLowerCase();
      const orch = MODEL_CATALOG.find((m) => m.key === 'orchestrator');
      const orchCustom = orch ? (customModelNames[orch.key] || '').trim().toLowerCase() : '';
      if (rowLow.startsWith('orchestrator') || (orchCustom && rowLow.startsWith(orchCustom))) {
        if (!seenNativeKeys.includes('orchestrator')) seenNativeKeys.push('orchestrator');
        continue;
      }

      let matched = null;
      for (const m of MODEL_CATALOG) {
        if (m.key === 'orchestrator') continue;
        const cLow = (customModelNames[m.key] || '').trim().toLowerCase();
        if (rowLow.includes(m.original.toLowerCase()) || (cLow && rowLow.includes(cLow))) {
          matched = m;
          break;
        }
      }

      if (matched) {
        if (!seenNativeKeys.includes(matched.key)) seenNativeKeys.push(matched.key);
        continue;
      }

      const candidateTitle = extractNativeRowModelTitle(ch);
      if (candidateTitle) {
        const reg = registerDiscoveredModel(candidateTitle, null, seenNativeKeys.length, true);
        if (reg.added) changed = true;
        if (reg.model && !seenNativeKeys.includes(reg.model.key)) {
          seenNativeKeys.push(reg.model.key);
        }
      }
    }

    if (seenNativeKeys.length >= 3 && JSON.stringify(seenNativeKeys) !== JSON.stringify(liveCatalogKeys)) {
      liveCatalogKeys = seenNativeKeys.slice();
      changed = true;
    }

    if (changed) {
      persistStore();
      const sec = document.getElementById('ag-appearance-model-names');
      if (sec) {
        sec.remove();
        syncAppearanceSection();
      }
    }
  }

  function findComposerTriggerModel(menu) {
    const menuRect = menu.getBoundingClientRect();
    const orch = MODEL_CATALOG.find((m) => m.key === 'orchestrator');
    const orchCustom = orch ? (customModelNames[orch.key] || '').trim().toLowerCase() : '';

    const matchModelInButtonText = (txt) => {
      if (!txt || txt.length > 95) return null;
      const low = txt.toLowerCase();
      if (orch && (low.startsWith('orchestrator') || (orchCustom && low.startsWith(orchCustom)))) {
        let rest = low.replace(/^orchestrator\s*/i, '');
        if (orchCustom && rest.startsWith(orchCustom)) {
          rest = rest.slice(orchCustom.length).trim();
        }
        let orchSubModel = null;
        for (const m of MODEL_CATALOG) {
          if (m.key === 'orchestrator') continue;
          const custom = (customModelNames[m.key] || '').trim().toLowerCase();
          if ((custom && rest.includes(custom)) || rest.includes(m.original.toLowerCase())) {
            orchSubModel = m;
            break;
          }
        }
        return { model: orch, orchSubModel, effort: extractEffortFromText(stripModelNamesFromText(txt)) };
      }
      for (const m of MODEL_CATALOG) {
        if (m.key === 'orchestrator') continue;
        const custom = (customModelNames[m.key] || '').trim().toLowerCase();
        if ((custom && low.includes(custom)) || low.includes(m.original.toLowerCase())) {
          return { model: m, orchSubModel: null, effort: extractEffortFromText(stripModelNamesFromText(txt)) };
        }
      }
      return null;
    };

    const buttons = Array.from(document.querySelectorAll('button')).filter(
      (b) => !menu.contains(b) && !isInsideOurUi(b)
    );

    // 1. Prefer the button that actively opened the dropdown (aria-expanded="true" or data-state="open")
    for (const btn of buttons) {
      if (btn.getAttribute('aria-expanded') === 'true' || btn.getAttribute('data-state') === 'open') {
        const hit = matchModelInButtonText((btn.textContent || '').trim());
        if (hit) return hit;
      }
    }

    // 2. Otherwise pick the visible model selector button geometrically closest to the open menu
    let bestHit = null;
    let bestDist = Infinity;
    for (const btn of buttons) {
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const hit = matchModelInButtonText((btn.textContent || '').trim());
      if (!hit) continue;
      const dx = Math.max(0, menuRect.left - r.right, r.left - menuRect.right);
      const dy = Math.max(0, menuRect.top - r.bottom, r.top - menuRect.bottom);
      const dist = Math.hypot(dx, dy);
      if (dist < bestDist) {
        bestDist = dist;
        bestHit = hit;
      }
    }
    return bestHit;
  }

  function hasTooltipDomSignal(el) {
    if (!el || el.nodeType !== 1) return false;
    if (
      el.hasAttribute('data-radix-tooltip-trigger') ||
      el.getAttribute('data-slot') === 'tooltip-trigger' ||
      el.hasAttribute('aria-describedby') ||
      el.hasAttribute('data-tooltip') ||
      el.hasAttribute('data-tooltip-id') ||
      el.hasAttribute('title')
    ) {
      return true;
    }
    const ds = el.getAttribute('data-state');
    if (
      (ds === 'closed' || ds === 'delayed-open' || ds === 'instant-open') &&
      !el.hasAttribute('aria-haspopup') &&
      el.getAttribute('role') !== 'menuitem'
    ) {
      return true;
    }
    return false;
  }

  function hasReactHoverHandler(el) {
    const rp = getReactProps(el);
    if (!rp || typeof rp !== 'object') return false;
    return (
      typeof rp.onPointerEnter === 'function' ||
      typeof rp.onMouseEnter === 'function' ||
      typeof rp.onPointerMove === 'function' ||
      typeof rp.onMouseMove === 'function' ||
      typeof rp.onPointerOver === 'function' ||
      typeof rp.onMouseOver === 'function'
    );
  }

  function isSmallMiddleInfoElement(targetNode, outerRow, triggerEl) {
    const el = targetNode && targetNode.nodeType === 1 ? targetNode : targetNode && targetNode.parentElement;
    if (!el || !outerRow) return false;
    const rr = outerRow.getBoundingClientRect();

    let cur = el;
    while (cur && cur !== outerRow && cur !== triggerEl && outerRow.contains(cur)) {
      if (hasTooltipDomSignal(cur)) return true;

      const cr = cur.getBoundingClientRect();
      const isCompact = cr.width > 0 && cr.width < 140;

      if (cur.matches && cur.matches('button, [role="button"]') && isCompact) {
        return true;
      }

      if (isCompact) {
        const tag = (cur.tagName || '').toLowerCase();
        if (tag === 'svg' && cur.querySelector('circle')) return true;
        if (tag !== 'svg' && cur.querySelector('svg circle')) return true;

        const cls = ((cur.getAttribute('class') || '') + ' ' + (cur.getAttribute('aria-label') || '')).toLowerCase();
        if (cls.includes('info') || cls.includes('tooltip')) return true;

        const txt = getElOrigText(cur) || (cur.textContent || '').trim();
        if (txt.length > 0 && txt.length <= 16 && /^new\b/i.test(txt)) {
          return true;
        }
      }

      if (hasReactHoverHandler(cur) && cr.width > 0 && (rr.width === 0 || cr.width < rr.width - 24)) {
        return true;
      }

      cur = cur.parentElement;
    }
    return false;
  }

  function hasRowTooltipTrigger(outerRow, triggerEl) {
    const start = triggerEl || outerRow;
    if (!start) return false;

    let domCur = start;
    for (let i = 0; i < 4 && domCur && domCur !== document.body; i++) {
      if (hasTooltipDomSignal(domCur)) return true;
      if (domCur !== start && domCur !== outerRow && hasReactHoverHandler(domCur)) {
        return true;
      }
      const parent = domCur.parentElement;
      if (!parent || parent.querySelectorAll('[data-ag-block-effort-hover="1"]').length > 1) break;
      domCur = parent;
    }

    let f = getReactFiber(start);
    for (let steps = 0; f && steps < 28; steps++) {
      const val = f.memoizedProps && f.memoizedProps.value;
      if (val && typeof val === 'object') {
        if (typeof val.onTriggerEnter === 'function' && typeof val.onTriggerLeave === 'function') {
          return true;
        }
      }
      const ft = f.type;
      const name =
        (typeof ft === 'function' && (ft.displayName || ft.name)) ||
        (ft && typeof ft === 'object' && (ft.displayName || (ft.render && (ft.render.displayName || ft.render.name)))) ||
        '';
      if (name && /tooltip/i.test(name)) {
        return true;
      }
      if (
        f.stateNode &&
        f.stateNode.nodeType === 1 &&
        f.stateNode !== start &&
        f.stateNode !== outerRow &&
        f.stateNode.querySelectorAll('[data-ag-block-effort-hover="1"]').length > 1
      ) {
        break;
      }
      f = f.return;
    }
    return false;
  }

  function installGlobalWindowHoverGuard() {
    if (globalHoverGuardInstalled) return;
    globalHoverGuardInstalled = true;

    const blockHoverIfGuardedRow = (e) => {
      if (silentSubmenuActive || !e.isTrusted) return;
      const t = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
      if (!t || typeof t.closest !== 'function') return;
      const guardedRow = t.closest('[data-ag-block-effort-hover="1"]');
      if (!guardedRow) return;
      const trig = guardedRow.querySelector('[data-ag-model-trigger="1"]') || guardedRow;
      // On New / (i) badge: allow all hover events so tooltip opens cleanly
      if (isSmallMiddleInfoElement(t, guardedRow, trig)) return;
      // On the rest of a row that has a tooltip/info icon on hover: allow enter/over so (i) reveals,
      // but STILL block pointermove/mousemove so Radix DropdownMenuSubTrigger NEVER opens the Effort submenu!
      const isMoveEvt = e.type === 'pointermove' || e.type === 'mousemove';
      if (!isMoveEvt && hasRowTooltipTrigger(guardedRow, trig)) return;

      // If this row is inside Orchestrator's floating sub-model popup, keep the popup container itself hovered
      // so moving the cursor from Orchestrator into its popup never closes Orchestrator's popup!
      const orchPopup = guardedRow.closest('[data-ag-orch-popup="1"]');
      if (
        orchPopup &&
        (e.type === 'pointerover' || e.type === 'mouseover') &&
        (!e.relatedTarget || !orchPopup.contains(e.relatedTarget))
      ) {
        e.stopPropagation();
        e.stopImmediatePropagation();
        try {
          const base = {
            bubbles: true,
            cancelable: true,
            view: window,
            clientX: e.clientX,
            clientY: e.clientY,
            relatedTarget: e.relatedTarget || null,
          };
          if (e.type === 'pointerover') {
            orchPopup.dispatchEvent(new PointerEvent('pointerover', Object.assign({}, base, { pointerType: 'mouse' })));
          } else {
            orchPopup.dispatchEvent(new MouseEvent('mouseover', base));
          }
        } catch {}
        return;
      }

      e.stopPropagation();
      e.stopImmediatePropagation();
    };

    // Window capture phase runs BEFORE document, #root, React, Radix, and Floating UI!
    for (const evtType of ['pointerenter', 'mouseenter', 'pointerover', 'mouseover', 'pointermove', 'mousemove']) {
      window.addEventListener(evtType, blockHoverIfGuardedRow, true);
    }

    window.addEventListener(
      'keydown',
      (e) => {
        if (silentSubmenuActive || !e.isTrusted || e.key !== 'ArrowRight') return;
        const t = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
        if (!t || typeof t.closest !== 'function') return;
        if (t.closest('[data-ag-block-effort-hover="1"]')) {
          e.stopPropagation();
          e.stopImmediatePropagation();
          e.preventDefault();
        }
      },
      true
    );
  }

  function classifySvgGeometry(svg) {
    if (!svg) return null;
    const cls = (
      (svg.getAttribute('class') || '') +
      ' ' +
      (svg.getAttribute('aria-label') || '') +
      ' ' +
      (svg.getAttribute('data-icon') || '')
    ).toLowerCase();
    if (cls.includes('chevron') || cls.includes('arrow-right') || cls.includes('caret-right')) return 'chevron';
    if (cls.includes('check')) return 'check';

    const pts = [];
    const polylines = svg.querySelectorAll('polyline');
    for (const pl of polylines) {
      const nums = ((pl.getAttribute('points') || '').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
      for (let i = 0; i + 1 < nums.length; i += 2) {
        pts.push([nums[i], nums[i + 1]]);
      }
    }
    if (pts.length === 0) {
      const paths = svg.querySelectorAll('path');
      for (const p of paths) {
        const d = p.getAttribute('d') || '';
        const tokens = d.match(/[MmLlHhVv]|-?\d+(?:\.\d+)?/g);
        if (!tokens) continue;
        let cmd = '';
        let cx = 0;
        let cy = 0;
        let i = 0;
        while (i < tokens.length) {
          const tk = tokens[i];
          if (/^[A-Za-z]$/.test(tk)) {
            cmd = tk;
            i++;
            continue;
          }
          if (cmd === 'M' || cmd === 'L') {
            if (i + 1 >= tokens.length) break;
            cx = Number(tokens[i]);
            cy = Number(tokens[i + 1]);
            pts.push([cx, cy]);
            i += 2;
            if (cmd === 'M') cmd = 'L';
          } else if (cmd === 'm' || cmd === 'l') {
            if (i + 1 >= tokens.length) break;
            cx += Number(tokens[i]);
            cy += Number(tokens[i + 1]);
            pts.push([cx, cy]);
            i += 2;
            if (cmd === 'm') cmd = 'l';
          } else if (cmd === 'H') {
            cx = Number(tokens[i++]);
            pts.push([cx, cy]);
          } else if (cmd === 'h') {
            cx += Number(tokens[i++]);
            pts.push([cx, cy]);
          } else if (cmd === 'V') {
            cy = Number(tokens[i++]);
            pts.push([cx, cy]);
          } else if (cmd === 'v') {
            cy += Number(tokens[i++]);
            pts.push([cx, cy]);
          } else {
            break;
          }
        }
      }
    }
    if (pts.length === 3) {
      const [[x0, y0], [x1, y1], [x2, y2]] = pts;
      const yMonotonic = (y0 < y1 && y1 < y2) || (y0 > y1 && y1 > y2);
      const xMonotonic = (x0 < x1 && x1 < x2) || (x0 > x1 && x1 > x2);
      if (yMonotonic && x1 > x0 + 1 && x1 > x2 + 1) return 'chevron';
      if (xMonotonic && y1 > y0 + 1 && y1 > y2 + 1) return 'check';
    }
    // Filled Material/Codicon chevron-right (typically 6-10 polygon vertices pointing right near vertical center)
    if (pts.length >= 4 && pts.length <= 12) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const [x, y] of pts) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
      const w = maxX - minX;
      const h = maxY - minY;
      if (w > 1 && h > 2) {
        const midY = (minY + maxY) / 2;
        const rightPts = pts.filter(([x]) => x >= maxX - w * 0.15);
        const leftPts = pts.filter(([x]) => x <= minX + w * 0.2);
        const rightNearMid = rightPts.length > 0 && rightPts.every(([, y]) => Math.abs(y - midY) <= h * 0.25);
        const leftAtEnds = leftPts.some(([, y]) => y <= minY + h * 0.25) && leftPts.some(([, y]) => y >= maxY - h * 0.25);
        if (rightNearMid && leftAtEnds) return 'chevron';
      }
    }
    return null;
  }

  function collectRowTrailingSvgs(outerRow, nameNode) {
    const rowRect = outerRow.getBoundingClientRect();
    const svgs = outerRow.querySelectorAll('svg');
    const out = [];
    for (const svg of svgs) {
      if (svg.getAttribute('data-ag-orig-icon-hidden') === '1') continue;
      // Must appear AFTER the model name text node in DOM order (excludes left model icon)
      if (nameNode && !(nameNode.compareDocumentPosition(svg) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        continue;
      }
      // Exclude info (i) icons (which have a <circle> or sit inside a small middle info button)
      if (svg.querySelector('circle')) continue;
      if (isSmallMiddleInfoElement(svg, outerRow, null)) continue;

      const r = svg.getBoundingClientRect();
      // If currently visible, verify it sits near the right edge of the row;
      // if currently display:none (r.width === 0, e.g. hidden group-hover:block chevron!), STILL include it!
      if (r.width > 0 && r.height > 0 && rowRect.width > 0 && r.right < rowRect.right - 56) {
        continue;
      }

      const cls = ((svg.getAttribute('class') || '') + ' ' + (svg.getAttribute('aria-label') || '')).toLowerCase();
      const markup = svg.innerHTML.replace(/\s+/g, ' ').trim();
      const geom = classifySvgGeometry(svg);
      out.push({ svg, cls, markup, geom, visible: r.width > 0 && r.height > 0, left: r.left, right: r.right });
    }
    return out;
  }

  function detectActiveModelInMenu(menu, listParent = menu, usageEl = null, isSubmenuPopup = false) {
    const rows = collectMenuModelRows(menu, listParent, usageEl, isSubmenuPopup);
    const composerHit = usageEl && !isSubmenuPopup ? findComposerTriggerModel(menu) : null;

    if (rows.length === 0) {
      const fallbackModel = (composerHit && composerHit.model) || MODEL_CATALOG[0];
      const fallbackEffort = (composerHit && composerHit.effort) || 'Medium';
      return {
        menu,
        model: fallbackModel,
        orchSubModel: (composerHit && composerHit.orchSubModel) || null,
        effort: fallbackEffort,
        activeRow: null,
        triggerEl: null,
        rows: [],
        rowTrailingMap: new Map(),
        commonChevronMarkup: null,
      };
    }

    // Analyze all trailing SVGs per row (including hidden hover-swap SVGs!)
    const sigCounts = new Map();
    const rowTrailingMap = new Map();
    let minWeight = Infinity;
    const rowWeights = new Map();

    for (const r of rows) {
      const trailingList = collectRowTrailingSvgs(r.outerRow, r.nameNode);
      rowTrailingMap.set(r.model.key, trailingList);

      // Count distinct markups per row for frequency detection of common ">" chevron
      const seenInRow = new Set();
      for (const item of trailingList) {
        if (item.markup && !seenInRow.has(item.markup)) {
          seenInRow.add(item.markup);
          sigCounts.set(item.markup, (sigCounts.get(item.markup) || 0) + 1);
        }
      }

      const nameEl = r.nameNode && r.nameNode.parentElement;
      const fw = nameEl ? parseInt(getComputedStyle(nameEl).fontWeight, 10) || 400 : 400;
      rowWeights.set(r.model.key, fw);
      if (fw < minWeight) minWeight = fw;
    }

    let commonChevronMarkup = null;
    let commonMaxCnt = 1;
    for (const [mk, cnt] of sigCounts.entries()) {
      if (cnt >= 2 && cnt > commonMaxCnt) {
        commonMaxCnt = cnt;
        commonChevronMarkup = mk;
      }
    }
    if (commonChevronMarkup) {
      knownChevronMarkups.add(commonChevronMarkup);
    }

    const isSvgChevron = (item) => {
      if (!item) return false;
      if (item.geom === 'check' || item.cls.includes('check')) return false;
      if (item.geom === 'chevron') return true;
      if (item.cls.includes('chevron') || item.cls.includes('arrow') || item.cls.includes('caret')) return true;
      if (item.markup && knownChevronMarkups.has(item.markup)) return true;
      return false;
    };

    let bestEntry = rows[0];
    let bestScore = -1;

    for (const r of rows) {
      let score = 0;
      for (const el of [r.outerRow, r.triggerEl]) {
        if (!el) continue;
        if (
          el.getAttribute('aria-checked') === 'true' ||
          el.getAttribute('aria-selected') === 'true' ||
          el.getAttribute('aria-current') === 'true' ||
          el.getAttribute('data-state') === 'checked' ||
          el.getAttribute('data-active') === 'true' ||
          el.getAttribute('data-selected') === 'true'
        ) {
          score += 120;
        }
      }

      const trailingList = rowTrailingMap.get(r.model.key) || [];
      const hasCheckSvg = trailingList.some(
        (it) =>
          it.geom === 'check' ||
          it.cls.includes('check') ||
          (it.markup && knownChevronMarkups.size > 0 && !isSvgChevron(it) && (sigCounts.get(it.markup) || 0) === 1)
      );
      if (hasCheckSvg) {
        score += 90;
      }

      if (composerHit && composerHit.model.key === r.model.key) {
        score += 75;
      }

      const fw = rowWeights.get(r.model.key) || 400;
      if (fw >= 600 && minWeight < 600) {
        score += 30;
      }

      if (score > bestScore) {
        bestScore = score;
        bestEntry = r;
      }
    }

    const rowEffort = extractEffortFromText(stripModelNamesFromText(bestEntry.outerRow.textContent || ''));
    const effort = rowEffort || (composerHit && composerHit.effort) || 'Medium';

    // Resolve Orchestrator's currently selected backing sub-model so 3-effort vs 4-effort slider count updates immediately!
    let orchSubModel = (composerHit && composerHit.orchSubModel) || null;
    if (bestEntry.model.key === 'orchestrator' && !orchSubModel) {
      const orchRowLow = (bestEntry.outerRow.textContent || '').toLowerCase();
      const orchCustom = (customModelNames.orchestrator || '').trim().toLowerCase();
      let stripped = orchRowLow.replace(/^orchestrator\s*/i, '');
      if (orchCustom && stripped.startsWith(orchCustom)) {
        stripped = stripped.slice(orchCustom.length).trim();
      }
      stripped = stripped.replace(/\bnew\b/gi, '').replace(/…|\.\.\./g, '').trim();
      const prefix = stripped.slice(0, 12).trim();
      if (prefix.length >= 3) {
        for (const m of MODEL_CATALOG) {
          if (m.key === 'orchestrator') continue;
          const cLow = (customModelNames[m.key] || '').trim().toLowerCase();
          const oLow = m.original.toLowerCase();
          if ((cLow && (stripped.includes(cLow) || cLow.startsWith(prefix))) || stripped.includes(oLow) || oLow.startsWith(prefix)) {
            orchSubModel = m;
            break;
          }
        }
      }
    }

    return {
      menu,
      model: bestEntry.model,
      orchSubModel,
      effort,
      activeRow: bestEntry.outerRow,
      triggerEl: bestEntry.triggerEl || bestEntry.outerRow,
      rows,
      rowTrailingMap,
      commonChevronMarkup,
    };
  }

  function getFloatingPopupRoot(innerBox, protectedEls = [], allKnownRows = [], mainMenu = null) {
    if (!innerBox) return null;
    const mainRect = mainMenu ? mainMenu.getBoundingClientRect() : null;
    const knownNameNodes = allKnownRows.map((r) => r && r.nameNode).filter(Boolean);
    let root = innerBox;
    let cur = innerBox.parentElement;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (protectedEls.some((p) => p && (cur === p || cur.contains(p)))) {
        break;
      }
      // NEVER climb into any container that holds a model row's title node (protects mainMenu, ModelListSection & orchBox!)
      if (knownNameNodes.some((mn) => cur.contains(mn))) {
        break;
      }
      const r = cur.getBoundingClientRect();
      if (r.width > 480 || r.height > 560) {
        break;
      }
      if (mainRect && mainRect.width > 0 && Math.abs(r.left - mainRect.left) < 45) {
        break;
      }
      root = cur;
      if (cur.hasAttribute('data-radix-popper-content-wrapper')) {
        break;
      }
      cur = cur.parentElement;
    }
    return root;
  }

  function getPopupScanRoots(mainMenu = null) {
    const raw = [];
    const portalEls = document.querySelectorAll(
      '[data-radix-popper-content-wrapper], [data-radix-menu-content], [role="menu"], [role="listbox"], [data-floating-ui-portal]'
    );
    for (const el of portalEls) {
      if (!isInsideOurUi(el)) raw.push(el);
    }
    if (document.body) {
      const appRoot = document.getElementById('root');
      for (const ch of document.body.children) {
        if (!ch || ch.nodeType !== 1 || isInsideOurUi(ch)) continue;
        if (ch.id === 'root' || (appRoot && ch.contains(appRoot))) continue;
        const tag = ch.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'NOSCRIPT') continue;
        raw.push(ch);
      }
    }
    if (mainMenu && !isInsideOurUi(mainMenu)) {
      raw.push(mainMenu);
    }
    const dedup = [];
    for (const el of raw) {
      if (!el || !el.isConnected) continue;
      if (dedup.some((other) => other === el || other.contains(el))) continue;
      for (let i = dedup.length - 1; i >= 0; i--) {
        if (el.contains(dedup[i])) dedup.splice(i, 1);
      }
      dedup.push(el);
    }
    return dedup;
  }

  function findOrchestratorSubmodelPopups(mainMenu, usageEl, primaryMainRows = null) {
    if (!mainMenu) return [];
    const mainRect = mainMenu.getBoundingClientRect();
    const mainRows = primaryMainRows || collectMenuModelRows(mainMenu, mainMenu, usageEl, false);
    const mainRowNameNodes = new Set(mainRows.map((r) => r.nameNode).filter(Boolean));
    const mainRowEls = mainRows.map((r) => r.outerRow).filter(Boolean);

    // Locate Orchestrator's sub-model popup structurally (both explicit testids AND external/nested portals)
    const candidateBoxes = new Set();
    const explicitOrchRows = Array.from(
      document.querySelectorAll('[data-testid="orchestrator-picker-row"], [data-testid="orchestrator-picker-default"]')
    ).filter((el) => !isInsideOurUi(el) && (!usageEl || !usageEl.contains(el)));
    if (explicitOrchRows.length > 0) {
      let common = explicitOrchRows[0].parentElement;
      while (common && common !== document.body && common !== document.documentElement && common !== mainMenu) {
        if (explicitOrchRows.every((r) => common.contains(r))) break;
        common = common.parentElement;
      }
      if (common && common !== document.body && common !== document.documentElement && common !== mainMenu) {
        if (!usageEl || !common.contains(usageEl)) {
          if (!Array.from(mainRowNameNodes).some((mn) => common.contains(mn))) {
            candidateBoxes.add(common);
          }
        }
      }
    }

    const scanRoots = getPopupScanRoots(mainMenu);
    for (const scanRoot of scanRoots) {
      const walker = document.createTreeWalker(scanRoot, NodeFilter.SHOW_TEXT, null);
      let tn;
      while ((tn = walker.nextNode())) {
        if (isInsideOurUi(tn)) continue;
        if (usageEl && usageEl.contains(tn)) continue;
        if (mainRowNameNodes.has(tn)) continue;

        const tLow = (tn.nodeValue || '').trim().toLowerCase();
        if (!tLow || tLow.length > 90) continue;

        const p = tn.parentElement;
        if (!p) continue;

        const insideOrchTestId = Boolean(
          p.closest && p.closest('[data-testid="orchestrator-picker-row"], [data-testid="orchestrator-picker-default"]')
        );
        // Ignore text nodes that belong to one of mainMenu's own primary in-column rows (unless inside Orchestrator picker or nested submenu)
        const pr = p.getBoundingClientRect();
        const isHiddenInsideMenu = pr.width === 0 && pr.height === 0 && mainMenu.contains(p);
        const isHorizontallyOutside =
          mainRect.width > 0 && pr.width > 0 && (pr.left >= mainRect.right - 34 || pr.right <= mainRect.left + 34);
        const isPortaledOutsideMenu = !mainMenu.contains(p);
        if (!insideOrchTestId && !isHiddenInsideMenu && !isHorizontallyOutside && !isPortaledOutsideMenu) {
          continue;
        }

        let matchesModel = insideOrchTestId;
        if (!matchesModel) {
          for (const m of MODEL_CATALOG) {
            if (m.key === 'orchestrator') continue;
            const cLow = (customModelNames[m.key] || '').trim().toLowerCase();
            if (tLow.includes(m.original.toLowerCase()) || (cLow && tLow.includes(cLow))) {
              matchesModel = true;
              break;
            }
          }
        }
        if (!matchesModel) continue;

        // Climb up to the outermost container that does NOT contain usageEl and does NOT contain any mainMenu primary row's title node
        let cur = p;
        let bestBox = null;
        while (cur && cur !== document.body && cur !== document.documentElement && cur !== mainMenu) {
          if (usageEl && cur.contains(usageEl)) break;
          if (Array.from(mainRowNameNodes).some((mn) => cur.contains(mn))) break;
          if (mainRowEls.some((re) => cur === re)) break;
          const cr = cur.getBoundingClientRect();
          if (cr.width > 480 || cr.height > 560) break;
          if (
            !insideOrchTestId &&
            mainRect.width > 0 &&
            cr.width > 0 &&
            cr.left < mainRect.right - 40 &&
            cr.right > mainRect.left + 40
          ) {
            break;
          }
          bestBox = cur;
          cur = cur.parentElement;
        }
        if (bestBox) {
          candidateBoxes.add(bestBox);
        }
      }
    }

    const results = [];
    for (const box of candidateBoxes) {
      if (box === mainMenu || box.contains(mainMenu) || (usageEl && box.contains(usageEl))) {
        continue;
      }
      if (box.hasAttribute('hidden') || box.getAttribute('aria-hidden') === 'true') {
        continue;
      }
      if (Array.from(candidateBoxes).some((other) => other !== box && other.contains(box))) {
        continue;
      }
      const hasOrchTestId = Boolean(
        box.querySelector('[data-testid="orchestrator-picker-row"], [data-testid="orchestrator-picker-default"]')
      );
      if (mainMenu.contains(box) && !hasOrchTestId) {
        continue;
      }
      const rows = collectMenuModelRows(box, box, null, true).filter((x) => x.model.key !== 'orchestrator');
      if (rows.length >= 2) {
        box.setAttribute('data-ag-orch-popup', '1');
        results.push(box);
      }
    }
    return results;
  }

  function sanitizeModelMenuRows(menu, listParent, usageEl, detected, isOrchSubmenu = false) {
    const { model: activeModel, rows, rowTrailingMap } = detected;
    if (!rows || rows.length === 0) return;

    const isSvgChevron = (item) => {
      if (!item) return false;
      if (item.geom === 'check' || item.cls.includes('check')) return false;
      if (item.geom === 'chevron') return true;
      if (item.cls.includes('chevron') || item.cls.includes('arrow') || item.cls.includes('caret')) return true;
      if (item.markup && knownChevronMarkups.has(item.markup)) return true;
      return false;
    };

    for (const r of rows) {
      const { outerRow, triggerEl } = r;
      if (!outerRow) continue;
      const targetTrigger = triggerEl || outerRow;
      targetTrigger.setAttribute('data-ag-model-trigger', '1');

      // Orchestrator row in the main Model menu keeps its ">" arrow and native hover submenu (to pick sub-models)!
      const isMainOrchestratorRow = !isOrchSubmenu && r.model.key === 'orchestrator';
      const trailingList = (rowTrailingMap && rowTrailingMap.get(r.model.key)) || collectRowTrailingSvgs(outerRow, r.nameNode);

      // Clear any previous checkmark locks on this row before re-evaluating
      outerRow.querySelectorAll('[data-ag-checkmark-keep="1"]').forEach((el) => el.removeAttribute('data-ag-checkmark-keep'));
      outerRow
        .querySelectorAll('[data-ag-checkmark-keep-wrap="1"]')
        .forEach((el) => el.removeAttribute('data-ag-checkmark-keep-wrap'));

      if (isMainOrchestratorRow) {
        outerRow.removeAttribute('data-ag-block-effort-hover');
        outerRow.querySelectorAll('[data-ag-chevron-hidden="1"]').forEach((el) => el.removeAttribute('data-ag-chevron-hidden'));
        outerRow
          .querySelectorAll('[data-ag-chevron-hidden-wrap="1"]')
          .forEach((el) => el.removeAttribute('data-ag-chevron-hidden-wrap'));
        if (!outerRow.__agOrchHoverSyncBound) {
          outerRow.__agOrchHoverSyncBound = true;
          const onOrchEnter = () => {
            syncOrchestratorSubmenus(menu, usageEl);
            requestAnimationFrame(() => syncOrchestratorSubmenus(menu, usageEl));
            setTimeout(() => syncOrchestratorSubmenus(menu, usageEl), 35);
          };
          outerRow.addEventListener('pointerenter', onOrchEnter, true);
          outerRow.addEventListener('mouseenter', onOrchEnter, true);
        }
        continue;
      }

      // Unavailable/paid rows (model-selector-plan-locked-item) have no Effort hover submenu:
      // keep their native hover highlight AND their trailing "open_in_new" [↗] icon!
      if (!isOrchSubmenu && isNativeRowUnavailable(r)) {
        outerRow.removeAttribute('data-ag-block-effort-hover');
        outerRow.querySelectorAll('[data-ag-chevron-hidden="1"]').forEach((el) => el.removeAttribute('data-ag-chevron-hidden'));
        outerRow
          .querySelectorAll('[data-ag-chevron-hidden-wrap="1"]')
          .forEach((el) => el.removeAttribute('data-ag-chevron-hidden-wrap'));
        continue;
      }

      // Mark row for instant window-capture hover & ArrowRight blocking (prevents Effort submenu & JS hover icon swap!)
      outerRow.setAttribute('data-ag-block-effort-hover', '1');

      const hasActiveSignal =
        (!isOrchSubmenu && activeModel && r.model.key === activeModel.key) ||
        outerRow.getAttribute('aria-checked') === 'true' ||
        targetTrigger.getAttribute('aria-checked') === 'true' ||
        outerRow.getAttribute('data-state') === 'checked' ||
        targetTrigger.getAttribute('data-state') === 'checked' ||
        trailingList.some((it) => it.geom === 'check' || it.cls.includes('check'));

      // Identify which item (if any) is the real checkmark when multiple trailing SVGs exist (e.g. "✓" + ">")
      const visibleTrailing = trailingList.filter((it) => it.visible).sort((a, b) => a.left - b.left);
      const explicitCheck = trailingList.find((it) => it.geom === 'check' || it.cls.includes('check'));
      const inferredCheck =
        explicitCheck ||
        (hasActiveSignal && visibleTrailing.length >= 2
          ? visibleTrailing[0]
          : hasActiveSignal && trailingList.length >= 2 && visibleTrailing.length === 1
          ? visibleTrailing[0]
          : null);

      for (const item of trailingList) {
        const isExplicitChev = isSvgChevron(item);
        const chevron =
          isExplicitChev ||
          (!hasActiveSignal && trailingList.length >= 1) ||
          (trailingList.length >= 2 && item !== inferredCheck && item.geom !== 'check' && !item.cls.includes('check'));
        if (chevron) {
          item.svg.setAttribute('data-ag-chevron-hidden', '1');
          const p = item.svg.parentElement;
          if (
            p &&
            p !== outerRow &&
            p !== targetTrigger &&
            (p.textContent || '').trim() === '' &&
            p.querySelectorAll('svg').length === 1
          ) {
            p.setAttribute('data-ag-chevron-hidden-wrap', '1');
          }
        } else if (hasActiveSignal) {
          // Lock the active row's "✓" checkmark visible even when hovered (defeats group-hover:hidden!)
          item.svg.removeAttribute('data-ag-chevron-hidden');
          item.svg.setAttribute('data-ag-checkmark-keep', '1');
          let p = item.svg.parentElement;
          while (p && p !== outerRow && p !== targetTrigger && (p.textContent || '').trim() === '') {
            p.removeAttribute('data-ag-chevron-hidden-wrap');
            p.setAttribute('data-ag-checkmark-keep-wrap', '1');
            p = p.parentElement;
          }
        }
      }

      // Also hide any non-SVG trailing chevron glyph / codicon (e.g. ">", "›", .codicon-chevron-right)
      const rowRect = outerRow.getBoundingClientRect();
      for (const sp of outerRow.querySelectorAll('span, i')) {
        if (isInsideOurUi(sp)) continue;
        if (r.nameNode && !(r.nameNode.compareDocumentPosition(sp) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
        if (sp.querySelector('svg')) continue;
        const txt = (sp.textContent || '').trim();
        const spCls = (sp.className && typeof sp.className === 'string' ? sp.className : '').toLowerCase();
        const isGlyphChev = txt === '>' || txt === '›' || txt === '❯' || /chevron|arrow-right|caret-right/.test(spCls);
        if (!isGlyphChev) continue;
        const sr = sp.getBoundingClientRect();
        if (sr.width === 0 || rowRect.width === 0 || sr.right >= rowRect.right - 56) {
          sp.setAttribute('data-ag-chevron-hidden', '1');
        }
      }

      // Ensure clicking a model row (in main menu OR inside Orchestrator's sub-model popup) switches seamlessly
      if (!outerRow.__agRowClickBound) {
        outerRow.__agRowClickBound = true;
        // Capture-phase intercept when returning from a custom model to its own base model with a different saved effort,
        // so Radix doesn't close the menu before applyEffortForActiveModel restores the base model's effort!
        outerRow.addEventListener(
          'click',
          (e) => {
            if (silentSubmenuActive || !e.isTrusted || selectingCustomModelProgrammatically || isOrchSubmenu) return;
            if (!activeCustomModelId) return;
            const prevCm = getCustomModelById(activeCustomModelId);
            if (!prevCm || prevCm.baseKey !== r.model.key) return;
            const savedBaseEffort = baseModelEfforts[r.model.key];
            if (!savedBaseEffort || prevCm.effort === savedBaseEffort) return;

            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            bindCurrentChatCustomModel(null, activeOrchCustomModelId);
            syncModelEffortSlider();
            syncComposerActiveCustomModel();
            applyActiveCustomModelChatMask(document.body);
            const cardEl = document.getElementById('ag-effort-card');
            applyEffortForActiveModel(savedBaseEffort, cardEl, null, () => {
              syncComposerActiveCustomModel();
              applyActiveCustomModelChatMask(document.body);
              try {
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
              } catch {}
            });
          },
          true
        );
        outerRow.addEventListener(
          'click',
          (e) => {
            if (silentSubmenuActive) return;
            if (e.isTrusted && !selectingCustomModelProgrammatically) {
              if (isOrchSubmenu) {
                if (activeOrchCustomModelId) {
                  bindCurrentChatCustomModel(activeCustomModelId, null);
                  applyActiveCustomModelChatMask(document.body);
                  setTimeout(() => {
                    syncComposerActiveCustomModel();
                    applyActiveCustomModelChatMask(document.body);
                  }, 30);
                }
              } else if (activeCustomModelId) {
                bindCurrentChatCustomModel(null, activeOrchCustomModelId);
                syncModelEffortSlider();
                syncComposerActiveCustomModel();
                applyActiveCustomModelChatMask(document.body);
              }
            }
            if (!e.isTrusted) return;
            if (isSmallMiddleInfoElement(e.target, outerRow, targetTrigger)) return;

            const clickedEffort =
              extractEffortFromText(stripModelNamesFromText(outerRow.textContent || '')) || 'Medium';
            pendingRowSwitchUntil = Date.now() + 260;

            const completeRowSwitchIfNeeded = () => {
              const openNow = findOpenModelMenu();
              if (!openNow) {
                pendingRowSwitchUntil = 0;
                return;
              }
              const orchPopups = findOrchestratorSubmodelPopups(openNow.menu, openNow.usageEl);
              const fresh = detectActiveModelInMenu(openNow.menu, openNow.listParent, openNow.usageEl);
              const allKnownRows = [
                ...fresh.rows,
                ...orchPopups.flatMap((op) => collectMenuModelRows(op, op, null, true)),
              ];
              const sub = findEffortSubmenu(openNow.usageEl, allKnownRows);
              if (!sub) return;

              const popupRoot = getFloatingPopupRoot(
                sub.box,
                [openNow.menu, openNow.usageEl, ...orchPopups],
                allKnownRows,
                openNow.menu
              );
              if (popupRoot) popupRoot.setAttribute('data-ag-blocked-submenu', '1');
              sub.box.setAttribute('data-ag-blocked-submenu', '1');

              const { controllers } = collectRowSubmenuControllers(targetTrigger, listParent);
              const shouldClickThrough = isOrchSubmenu || fresh.model.key !== r.model.key;

              if (shouldClickThrough) {
                const opt =
                  sub.itemsByLevel[clickedEffort] ||
                  sub.itemsByLevel['Medium'] ||
                  Object.values(sub.itemsByLevel)[0];
                if (opt) {
                  try {
                    const or = opt.getBoundingClientRect();
                    const ocx = or.left + or.width / 2;
                    const ocy = or.top + or.height / 2;
                    const oOpts = {
                      bubbles: true,
                      cancelable: true,
                      view: window,
                      clientX: ocx,
                      clientY: ocy,
                      button: 0,
                      pointerType: 'mouse',
                    };
                    opt.dispatchEvent(new PointerEvent('pointerdown', Object.assign({}, oOpts, { buttons: 1 })));
                    opt.dispatchEvent(new MouseEvent('mousedown', Object.assign({}, oOpts, { buttons: 1 })));
                    opt.dispatchEvent(new PointerEvent('pointerup', Object.assign({}, oOpts, { buttons: 0 })));
                    opt.dispatchEvent(new MouseEvent('mouseup', Object.assign({}, oOpts, { buttons: 0 })));
                    opt.click();
                  } catch {}
                }
              } else {
                for (const c of controllers) {
                  try {
                    c.close();
                  } catch {}
                }
                try {
                  sub.box.dispatchEvent(
                    new KeyboardEvent('keydown', {
                      key: 'ArrowLeft',
                      code: 'ArrowLeft',
                      keyCode: 37,
                      which: 37,
                      bubbles: true,
                      cancelable: true,
                    })
                  );
                } catch {}
              }
              pendingRowSwitchUntil = 0;
            };

            requestAnimationFrame(() => setTimeout(completeRowSwitchIfNeeded, 20));
          },
          false
        );
      }
    }
  }

  let selectingCustomModelProgrammatically = false;

  function triggerNativeModelRowClick(rowEntry) {
    if (!rowEntry) return;
    const target = rowEntry.triggerEl || rowEntry.outerRow;
    if (!target) return;
    selectingCustomModelProgrammatically = true;
    try {
      const r = target.getBoundingClientRect();
      const opts = {
        bubbles: true,
        cancelable: true,
        view: window,
        clientX: r.left + Math.min(40, r.width / 2),
        clientY: r.top + r.height / 2,
        button: 0,
        pointerType: 'mouse',
      };
      target.dispatchEvent(new PointerEvent('pointerdown', Object.assign({}, opts, { buttons: 1 })));
      target.dispatchEvent(new MouseEvent('mousedown', Object.assign({}, opts, { buttons: 1 })));
      target.dispatchEvent(new PointerEvent('pointerup', Object.assign({}, opts, { buttons: 0 })));
      target.dispatchEvent(new MouseEvent('mouseup', Object.assign({}, opts, { buttons: 0 })));
      target.click();
    } catch {}
    setTimeout(() => {
      selectingCustomModelProgrammatically = false;
      syncComposerActiveCustomModel();
      syncModelEffortSlider();
    }, 30);
  }

  const baseEffortMaskedNodes = new Set();
  const baseEffortMaskedOrig = new WeakMap();
  const baseEffortMaskedDisplay = new WeakMap();

  function findRowEffortTextNode(rowObj) {
    if (!rowObj || !rowObj.outerRow) return null;
    const tw = document.createTreeWalker(rowObj.outerRow, NodeFilter.SHOW_TEXT, null);
    let tn;
    while ((tn = tw.nextNode())) {
      if (tn === rowObj.nameNode) continue;
      if (isInsideOurUi(tn)) continue;
      const raw = (baseEffortMaskedOrig.get(tn) || originalUiText.get(tn) || tn.nodeValue || '').trim();
      if (extractEffortFromText(raw)) {
        return tn;
      }
    }
    return null;
  }

  function restoreMaskedBaseEfforts(keepNode = null) {
    for (const tn of Array.from(baseEffortMaskedNodes)) {
      if (tn === keepNode) continue;
      if (baseEffortMaskedOrig.has(tn)) {
        const realDisplay = baseEffortMaskedOrig.get(tn);
        if (tn.isConnected && tn.nodeValue !== realDisplay) {
          tn.nodeValue = realDisplay;
        }
        baseEffortMaskedOrig.delete(tn);
      }
      baseEffortMaskedDisplay.delete(tn);
      baseEffortMaskedNodes.delete(tn);
    }
  }

  function hideCustomModelTooltip() {
    const tip = document.getElementById('ag-cm-tooltip');
    if (tip) tip.remove();
  }

  const inflightCmInfoKeys = new Set();
  const cmInfoCallbacks = new Map(); // cacheKey -> Set<fn>

  function isTextAlreadyInLang(norm, lang) {
    return lang === 'ru' && /[А-Яа-яЁё]{2,}/.test(norm) && !/[A-Za-z]{3,}/.test(norm);
  }

  function translateCustomInfoText(rawText, lang = currentLanguage, onAsync = null) {
    const norm = (rawText || '').trim();
    if (!norm) return '';
    if (lang && lang !== 'en') {
      const idx = LANG_INDEX[lang];
      const exact = idx !== undefined ? lookupExactUi(norm, idx) : null;
      if (exact) return exact;
    }
    if (isTextAlreadyInLang(norm, lang)) return norm;

    const bucket = `cm_info_${lang || 'en'}`;
    if (autoI18nCache[bucket] && autoI18nCache[bucket][norm]) {
      return autoI18nCache[bucket][norm];
    }

    const tlCode = !lang || lang === 'en' ? 'en' : GT_LANG_MAP[lang];
    if (!tlCode) return norm;

    const ik = `${bucket}::${norm}`;
    if (typeof onAsync === 'function') {
      if (!cmInfoCallbacks.has(ik)) cmInfoCallbacks.set(ik, new Set());
      cmInfoCallbacks.get(ik).add(onAsync);
    }

    if (!inflightCmInfoKeys.has(ik)) {
      inflightCmInfoKeys.add(ik);
      const u = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(tlCode)}&dt=t&q=${encodeURIComponent(norm)}`;
      void fetch(u)
        .then((r) => (r && r.ok ? r.json() : null))
        .then((d) => {
          const tr = Array.isArray(d && d[0])
            ? d[0].map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : '')).join('').trim()
            : '';
          if (tr) {
            if (!autoI18nCache[bucket]) autoI18nCache[bucket] = {};
            autoI18nCache[bucket][norm] = tr;
            scheduleSaveAutoCache();
            const cbs = cmInfoCallbacks.get(ik);
            if (cbs && currentLanguage === lang) {
              for (const cb of cbs) {
                try {
                  cb(tr);
                } catch {}
              }
            }
          }
        })
        .catch(() => {})
        .finally(() => {
          inflightCmInfoKeys.delete(ik);
          cmInfoCallbacks.delete(ik);
        });
    }
    return norm;
  }

  function prewarmCustomModelInfoTranslations(lang = currentLanguage) {
    for (const cm of customModels) {
      if (cm && cm.infoText && cm.infoText.trim()) {
        translateCustomInfoText(cm.infoText, lang);
      }
    }
  }

  function showCustomModelTooltip(anchorEl, text) {
    hideCustomModelTooltip();
    if (!anchorEl || !anchorEl.isConnected || !text || !text.trim()) return;

    syncCustomUiFont();
    const tip = document.createElement('div');
    tip.id = 'ag-cm-tooltip';
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);

    const positionTip = () => {
      if (!tip.isConnected || !anchorEl.isConnected) return;
      const ar = anchorEl.getBoundingClientRect();
      const tr = tip.getBoundingClientRect();
      const left = Math.max(8, Math.min(window.innerWidth - tr.width - 8, ar.left + ar.width / 2 - tr.width / 2));
      const top = ar.top - tr.height - 8 >= 8 ? ar.top - tr.height - 8 : ar.bottom + 8;
      tip.style.left = `${Math.round(left)}px`;
      tip.style.top = `${Math.round(top)}px`;
    };

    tip.textContent = translateCustomInfoText(text, currentLanguage, (tr) => {
      if (tip.isConnected && anchorEl.isConnected && tr) {
        tip.textContent = tr;
        positionTip();
      }
    });
    positionTip();
  }

  function getInfoIconSvgHtml() {
    return `<svg class="ag-cm-info-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
  }

  function isNativeRowUnavailable(r) {
    if (!r || !r.outerRow) return false;
    const el = r.triggerEl || r.outerRow;
    if (
      el.getAttribute('aria-disabled') === 'true' ||
      el.hasAttribute('disabled') ||
      el.hasAttribute('data-disabled') ||
      r.outerRow.getAttribute('aria-disabled') === 'true' ||
      r.outerRow.hasAttribute('data-disabled')
    ) {
      return true;
    }
    const modelOrig = (r.model && r.model.original) || '';
    const modelCustom = (r.model && customModelNames[r.model.key]) || '';
    const stripName = (s) => {
      let out = String(s || '');
      for (const n of [modelCustom, modelOrig]) {
        if (n && n.trim()) {
          const esc = n.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          out = out.replace(new RegExp(esc, 'gi'), ' ');
        }
      }
      return out.replace(/\s+/g, ' ').trim();
    };
    const origRest = stripName(getElOrigText(r.outerRow));
    const curRest = stripName(r.outerRow.textContent || '');
    if (
      /\b(paid\s+pro|paid\s+ultra|paid\s+plan|not\s+included|unavailable|upgrade)\b/i.test(origRest) ||
      /платн\w*\s+про/i.test(curRest)
    ) {
      return true;
    }
    try {
      const cs = getComputedStyle(r.outerRow);
      if (parseFloat(cs.opacity || '1') < 0.72 && !findRowEffortTextNode(r)) {
        return true;
      }
    } catch {}
    return false;
  }

  function extractUnavailableRowBadgeInfo(baseEntry) {
    const fallbackText = tUi('Paid Pro');
    if (!baseEntry || !baseEntry.outerRow) {
      return {
        text: fallbackText,
        el: null,
        pillEl: null,
        iconSvg: null,
        hasPill: false,
        isDisabled: true,
        isPlanLockedItem: false,
        isRightAligned: false,
        cursor: 'not-allowed',
      };
    }
    const rowEl = baseEntry.outerRow;
    const triggerEl = baseEntry.triggerEl || rowEl;
    const isPlanLockedItem = Boolean(
      rowEl.matches('[data-testid="model-selector-plan-locked-item"]') ||
        rowEl.querySelector('[data-testid="model-selector-plan-locked-item"]')
    );
    let isDisabled = Boolean(
      triggerEl.hasAttribute('disabled') ||
        triggerEl.hasAttribute('data-disabled') ||
        triggerEl.getAttribute('aria-disabled') === 'true' ||
        rowEl.hasAttribute('disabled') ||
        rowEl.hasAttribute('data-disabled') ||
        rowEl.getAttribute('aria-disabled') === 'true'
    );
    let cursor = isDisabled ? 'not-allowed' : 'pointer';
    try {
      const tcs = getComputedStyle(triggerEl);
      if (tcs.cursor === 'not-allowed') {
        isDisabled = true;
        cursor = 'not-allowed';
      } else if (!isDisabled && tcs.cursor) {
        cursor = tcs.cursor;
      }
    } catch {}

    const walker = document.createTreeWalker(rowEl, NodeFilter.SHOW_TEXT, null);
    let tn;
    let matched = null;
    let firstVisible = null;
    while ((tn = walker.nextNode())) {
      if (tn === baseEntry.nameNode || isInsideOurUi(tn)) continue;
      const p = tn.parentElement;
      if (!p) continue;
      if (p.closest('[role="tooltip"], .sr-only, [aria-hidden="true"]')) continue;
      const pr = p.getBoundingClientRect();
      if (pr.width <= 2 || pr.height <= 2) continue;
      try {
        const pcs = getComputedStyle(p);
        if (pcs.display === 'none' || pcs.visibility === 'hidden' || parseFloat(pcs.opacity || '1') <= 0.01) continue;
        if (pcs.clip === 'rect(0px, 0px, 0px, 0px)' || pcs.clipPath === 'inset(50%)') continue;
      } catch {}
      const txt = (tn.nodeValue || '').replace(/\s+/g, ' ').trim();
      if (!txt || txt.length > 26) continue;
      if (/открыва|браузер|opens?\s+in|browser/i.test(txt)) continue;
      if (baseEntry.model) {
        const low = txt.toLowerCase();
        const cLow = (customModelNames[baseEntry.model.key] || '').trim().toLowerCase();
        if (low === baseEntry.model.original.toLowerCase() || (cLow && low === cLow)) continue;
      }
      if (/платн|paid|pro|ultra/i.test(txt)) {
        matched = { text: txt, el: p };
        break;
      }
      if (!firstVisible) {
        firstVisible = { text: txt, el: p };
      }
    }
    const baseRes = matched || firstVisible || { text: fallbackText, el: null };
    const svgs = Array.from(rowEl.querySelectorAll('svg'));
    let iconSvg = null;
    for (let i = svgs.length - 1; i >= 0; i--) {
      const s = svgs[i];
      if (s.closest('[role="tooltip"], .sr-only')) continue;
      if (baseEntry.nameNode && !(baseEntry.nameNode.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
      iconSvg = s;
      break;
    }
    if (!iconSvg && svgs.length > 0 && isNativeRowUnavailable(baseEntry)) {
      iconSvg = svgs[svgs.length - 1];
    }

    let pillEl = null;
    let hasPill = false;
    if (baseRes.el) {
      let cur = baseRes.el;
      for (let d = 0; d < 4 && cur && cur !== rowEl && cur !== triggerEl; d++) {
        if (baseEntry.nameNode && cur.contains(baseEntry.nameNode)) break;
        let looksLikePill = false;
        try {
          const pcs = getComputedStyle(cur);
          const bg = pcs.backgroundColor || '';
          const hasBg = bg !== '' && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)';
          const hasRad = parseFloat(pcs.borderRadius || '0') >= 4;
          const hasBdr = parseFloat(pcs.borderTopWidth || '0') > 0 && pcs.borderTopStyle !== 'none';
          if (hasBg || (hasRad && hasBdr)) looksLikePill = true;
        } catch {}
        if (looksLikePill) {
          pillEl = cur;
          hasPill = true;
          break;
        }
        if (iconSvg && cur.contains(iconSvg) && !pillEl) {
          pillEl = cur;
        }
        cur = cur.parentElement;
      }
      if (!pillEl) pillEl = baseRes.el.parentElement || baseRes.el;
    }

    let isRightAligned = isPlanLockedItem;
    if (!isPlanLockedItem && pillEl && baseEntry.nameNode && baseEntry.nameNode.parentElement) {
      try {
        const nr = baseEntry.nameNode.parentElement.getBoundingClientRect();
        const pr = pillEl.getBoundingClientRect();
        const rr = rowEl.getBoundingClientRect();
        if (pr.width > 0 && nr.width > 0 && rr.width > 0) {
          const isInfoIcon = Boolean(iconSvg && iconSvg.querySelector('circle'));
          if (!hasPill && !isInfoIcon && pr.left - nr.right > 24 && rr.right - pr.right <= 28) {
            isRightAligned = true;
          }
        }
      } catch {}
    }

    return {
      text: baseRes.text,
      el: baseRes.el,
      pillEl,
      iconSvg,
      hasPill,
      isDisabled: !isPlanLockedItem && isDisabled,
      isPlanLockedItem,
      isRightAligned,
      cursor: isPlanLockedItem ? 'pointer' : cursor,
    };
  }

  function syncCustomModelsAndOrderInMenu(detected, isOrchSubmenu = false) {
    if (!detected || !detected.rows || detected.rows.length === 0) return;
    const rows = detected.rows;
    const firstAvailRow = rows.find((r) => !isNativeRowUnavailable(r)) || rows[0];
    const rowsContainer = firstAvailRow.outerRow && firstAvailRow.outerRow.parentElement;
    if (!rowsContainer) return;
    const explicitMenu = detected.menu || null;
    const menuRoot = isOrchSubmenu
      ? explicitMenu ||
        rowsContainer.closest('[data-ag-orch-popup="1"], [role="menu"], [data-radix-menu-content]') ||
        rowsContainer.parentElement ||
        rowsContainer
      : (explicitMenu && !explicitMenu.hasAttribute('data-ag-orch-popup') ? explicitMenu : null) ||
        rowsContainer.closest('[data-ag-model-menu="1"], [role="menu"], [data-radix-menu-content]') ||
        rowsContainer.parentElement ||
        rowsContainer;

    const ord = getNormalizedModelOrder();
    const rowByKey = new Map();
    const rowElSet = new Set();
    for (const r of rows) {
      rowByKey.set(r.model.key, r);
      if (r.outerRow) rowElSet.add(r.outerRow);
    }

    // Apply CSS flex ordering safely (NEVER physically moves React-managed DOM nodes!)
    const availRows = rows.filter((r) => !isNativeRowUnavailable(r));
    const paidRows = rows.filter((r) => isNativeRowUnavailable(r));
    const firstPaidRow =
      paidRows.find((r) => Boolean(r && r.outerRow && r.outerRow.matches && !r.outerRow.matches(':hover'))) ||
      paidRows[0] ||
      null;
    const paidContainer =
      (firstPaidRow && firstPaidRow.outerRow && firstPaidRow.outerRow.parentElement) || null;

    const applyFlexOrderToContainer = (container, isSingleMixedContainer = false) => {
      if (!container) return;
      container.setAttribute('data-ag-ordered-list', '1');
      const kids = Array.from(container.children);
      let seenModel = false;
      let lastIdx = -1;
      kids.forEach((ch, idx) => {
        if (rowElSet.has(ch)) lastIdx = idx;
      });
      kids.forEach((ch, idx) => {
        if (ch.classList && ch.classList.contains('ag-custom-menu-row')) return;
        if (rowElSet.has(ch)) {
          seenModel = true;
          const entry = rows.find((r) => r.outerRow === ch);
          const pos = entry ? ord.indexOf(entry.model.key) : -1;
          const baseOrd = pos >= 0 ? pos * 10 : 5000 + idx;
          if (isSingleMixedContainer && entry && isNativeRowUnavailable(entry)) {
            ch.style.order = String(19000 + baseOrd);
          } else {
            ch.style.order = String(baseOrd);
          }
        } else if (!seenModel) {
          ch.style.order = String(-1000 + idx);
        } else if (idx > lastIdx) {
          ch.style.order = String(30000 + idx);
        } else {
          ch.style.order = String(18000 + idx);
        }
      });
    };

    applyFlexOrderToContainer(rowsContainer, paidContainer === rowsContainer);
    if (paidContainer && paidContainer !== rowsContainer) {
      applyFlexOrderToContainer(paidContainer, false);
    }

    // Clear any previous base-row checkmark hiding & dimming before re-evaluating (never un-mask & re-mask text in place!)
    rowsContainer.querySelectorAll('[data-ag-base-check-hidden="1"]').forEach((el) => {
      el.removeAttribute('data-ag-base-check-hidden');
    });
    rowsContainer.querySelectorAll('[data-ag-base-row-dimmed="1"]').forEach((el) => {
      el.removeAttribute('data-ag-base-row-dimmed');
    });
    rowsContainer.querySelectorAll('[data-ag-base-name-dimmed="1"]').forEach((el) => {
      el.removeAttribute('data-ag-base-name-dimmed');
    });
    rowsContainer.querySelectorAll('[data-ag-base-effort-dimmed="1"]').forEach((el) => {
      el.removeAttribute('data-ag-base-effort-dimmed');
    });
    rowsContainer.querySelectorAll('[data-ag-base-badge-dimmed="1"]').forEach((el) => {
      el.removeAttribute('data-ag-base-badge-dimmed');
    });

    const normModelKey = (k) => String(k || '').toLowerCase().replace(/-\d+(?:-\d+)?-/g, '-');
    const resolveBaseRowForCm = (cm) => {
      if (!cm) return null;
      const direct = rowByKey.get(cm.baseKey);
      if (direct) return direct;
      const targetNorm = normModelKey(cm.baseKey);
      for (const [k, r] of rowByKey.entries()) {
        if (normModelKey(k) === targetNorm) return r;
      }
      if (isOrchSubmenu && cm.showInOrchestrator) {
        return availRows[0] || rows[0] || null;
      }
      return null;
    };

    const activeCmId = isOrchSubmenu ? activeOrchCustomModelId : activeCustomModelId;
    const activeCm = getCustomModelById(activeCmId);
    const desiredCms = customModels.filter((cm) => {
      if (isOrchSubmenu && !cm.showInOrchestrator) return false;
      return true;
    });
    const desiredIds = new Set(desiredCms.map((cm) => cm.id));

    // Collect & deduplicate virtual rows across all containers in this menu (never steal across Orchestrator submenus!)
    const scopeRoots = [];
    for (const cand of [menuRoot, rowsContainer, paidContainer]) {
      if (cand && !scopeRoots.includes(cand)) scopeRoots.push(cand);
    }
    const existingRowById = new Map();
    for (const rootEl of scopeRoots) {
      const foundRows = Array.from(rootEl.querySelectorAll('.ag-custom-menu-row'));
      for (const el of foundRows) {
        if (!isOrchSubmenu) {
          const orchAncestor = el.closest && el.closest('[data-ag-orch-popup="1"]');
          if (orchAncestor && !orchAncestor.contains(rowsContainer)) continue;
        }
        const cid = el.dataset && el.dataset.agCustomModelId;
        if (!cid || !desiredIds.has(cid)) {
          el.remove();
          continue;
        }
        if (existingRowById.has(cid)) {
          if (existingRowById.get(cid) !== el) el.remove();
        } else {
          existingRowById.set(cid, el);
        }
      }
    }

    // Pick an UNHOVERED inactive AVAILABLE native row so we NEVER copy disabled/Paid-Pro styling onto available models!
    const isRowHovered = (r) => Boolean(r && r.outerRow && r.outerRow.matches && r.outerRow.matches(':hover'));
    const lastPaidRow = paidRows.length > 0 ? paidRows[paidRows.length - 1] : null;
    const inactiveRefRowGlobal =
      availRows.find((r) => r.model.key !== 'orchestrator' && (!detected.model || r.model.key !== detected.model.key) && !isRowHovered(r)) ||
      availRows.find((r) => r.model.key !== 'orchestrator' && (!detected.model || r.model.key !== detected.model.key)) ||
      availRows.find((r) => !isRowHovered(r)) ||
      availRows[0] ||
      rows[0];
    const activeRefRowGlobal =
      rows.find((r) => detected.model && r.model.key === detected.model.key) || inactiveRefRowGlobal;
    const onlyActiveNativeAvail =
      (availRows.length <= 1 &&
        inactiveRefRowGlobal &&
        activeRefRowGlobal &&
        inactiveRefRowGlobal.model.key === activeRefRowGlobal.model.key) ||
      Boolean(inactiveRefRowGlobal && isRowHovered(inactiveRefRowGlobal));

    const resolveNativeInactiveNameStyle = () => {
      let color = '';
      let fontWeight = '400';
      if (!onlyActiveNativeAvail && inactiveRefRowGlobal && inactiveRefRowGlobal.nameNode && inactiveRefRowGlobal.nameNode.parentElement) {
        try {
          const inCs = getComputedStyle(inactiveRefRowGlobal.nameNode.parentElement);
          if (inCs.color) color = inCs.color;
          if (inCs.fontWeight) fontWeight = inCs.fontWeight;
        } catch {}
      }
      if (!color && menuRoot) {
        try {
          const usageBtn = menuRoot.querySelector('[data-testid="model-selector-view-usage"]');
          if (usageBtn && (!usageBtn.matches || !usageBtn.matches(':hover'))) {
            const usageTxtEl = usageBtn.querySelector('span') || usageBtn;
            const ucs = getComputedStyle(usageTxtEl);
            if (ucs.color) color = ucs.color;
            if (ucs.fontWeight) fontWeight = ucs.fontWeight;
          }
        } catch {}
      }
      if (!color) {
        color = 'var(--secondary-foreground, var(--ag-t-text-muted))';
      }
      return { color, fontWeight };
    };

    const findNativeNewPillAndText = (r) => {
      if (!r || !r.outerRow) return null;
      const svgs = r.outerRow.querySelectorAll('svg');
      for (const s of svgs) {
        if (!s.querySelector('circle')) continue;
        let cur = s.parentElement;
        for (let d = 0; d < 4 && cur && cur !== r.outerRow && cur !== r.triggerEl; d++) {
          const oTxt = getElOrigText(cur);
          if (oTxt.length > 0 && oTxt.length <= 16 && /^new\b/i.test(oTxt)) {
            let txtEl = cur;
            const nw = document.createTreeWalker(cur, NodeFilter.SHOW_TEXT, null);
            let ntn;
            while ((ntn = nw.nextNode())) {
              if (/^new\b/i.test((originalUiText.get(ntn) || ntn.nodeValue || '').trim()) && ntn.parentElement) {
                txtEl = ntn.parentElement;
                break;
              }
            }
            return { pill: cur, txtEl };
          }
          cur = cur.parentElement;
        }
      }
      return null;
    };

    // Snapshot native active name AND active effort color & weight BEFORE dimming the base row!
    const isLightTheme = document.documentElement.getAttribute('data-ag-theme') === 'light';
    let nativeActiveColor = isLightTheme ? '#09090b' : '#ffffff';
    let nativeActiveWeight = '500';
    let nativeActiveEffortColor = isLightTheme ? '#52525b' : '#d4d4d8';
    let nativeActiveEffortWeight = '500';
    let nativeActiveEffortOpacity = '1';
    let nativeBadgeIdleColor = isLightTheme ? '#71717a' : '#8c8c8c';
    let nativeBadgeIdleWeight = '400';
    let nativeBadgeActiveColor = isLightTheme ? '#3f3f46' : '#b8b8b8';
    let nativeBadgeActiveWeight = '500';

    const actNamePre = activeRefRowGlobal && activeRefRowGlobal.nameNode && activeRefRowGlobal.nameNode.parentElement;
    if (actNamePre) {
      const acs = getComputedStyle(actNamePre);
      nativeActiveColor = acs.color || nativeActiveColor;
      nativeActiveWeight = acs.fontWeight || '500';
    }
    const actEffortTnPre = findRowEffortTextNode(activeRefRowGlobal);
    if (actEffortTnPre && actEffortTnPre.parentElement) {
      const aecs = getComputedStyle(actEffortTnPre.parentElement);
      nativeActiveEffortColor = aecs.color || nativeActiveEffortColor;
      nativeActiveEffortWeight = aecs.fontWeight || '500';
      nativeActiveEffortOpacity = aecs.opacity || '1';
    }
    for (const r of rows) {
      if (r.model.key === 'orchestrator') continue;
      const found = findNativeNewPillAndText(r);
      if (!found || !found.txtEl) continue;
      const bcs = getComputedStyle(found.txtEl);
      const isRowAct = Boolean(detected.model && r.model.key === detected.model.key);
      if (!isRowAct && !isRowHovered(r)) {
        nativeBadgeIdleColor = bcs.color || nativeBadgeIdleColor;
        const wNum = parseInt(bcs.fontWeight, 10);
        nativeBadgeIdleWeight = !Number.isNaN(wNum) && wNum <= 400 ? bcs.fontWeight : '400';
      } else if (isRowAct) {
        nativeBadgeActiveColor = bcs.color || nativeBadgeActiveColor;
        const wNum = parseInt(bcs.fontWeight, 10);
        nativeBadgeActiveWeight = !Number.isNaN(wNum) && wNum >= 500 ? bcs.fontWeight : '500';
      }
    }

    // Record real efforts of non-overridden built-in rows so their independent effort is always remembered
    if (!isOrchSubmenu) {
      for (const r of rows) {
        if (r.model.key === 'orchestrator') continue;
        if (activeCm && r.model.key === activeCm.baseKey) continue;
        const etn = findRowEffortTextNode(r);
        if (etn) {
          const eff = extractEffortFromText((originalUiText.get(etn) || etn.nodeValue || '').trim());
          if (eff && !baseModelEfforts[r.model.key]) {
            baseModelEfforts[r.model.key] = eff;
          }
        }
      }
    }

    const resolvedInactiveStyle = resolveNativeInactiveNameStyle();
    if (resolvedInactiveStyle.color === nativeActiveColor) {
      resolvedInactiveStyle.color = 'var(--secondary-foreground, var(--ag-t-text-muted))';
    }

    // Hide base row checkmark, dim base row's active name + effort via CSS (so :hover STILL highlights white!), and show base row's own saved effort!
    let maskedBaseEffNode = null;
    if (activeCm && detected.model && detected.model.key === activeCm.baseKey) {
      const baseEntry = rowByKey.get(activeCm.baseKey);
      if (baseEntry && baseEntry.outerRow) {
        baseEntry.outerRow.setAttribute('data-ag-base-row-dimmed', '1');
        baseEntry.outerRow.style.setProperty('--ag-active-name-color', nativeActiveColor);
        baseEntry.outerRow.style.setProperty('--ag-active-effort-color', nativeActiveEffortColor);
        baseEntry.outerRow.style.setProperty('--ag-active-effort-weight', nativeActiveEffortWeight);
        baseEntry.outerRow.style.setProperty('--ag-active-effort-opacity', nativeActiveEffortOpacity);
        baseEntry.outerRow.querySelectorAll('[data-ag-checkmark-keep="1"], [data-ag-checkmark-keep-wrap="1"]').forEach((el) => {
          el.setAttribute('data-ag-base-check-hidden', '1');
        });
        const baseNameEl = baseEntry.nameNode && baseEntry.nameNode.parentElement;
        if (baseNameEl) {
          baseEntry.outerRow.style.setProperty('--ag-inactive-name-color', resolvedInactiveStyle.color);
          baseEntry.outerRow.style.setProperty('--ag-inactive-name-weight', resolvedInactiveStyle.fontWeight);
          baseNameEl.setAttribute('data-ag-base-name-dimmed', '1');
        }
        const baseEffTn = findRowEffortTextNode(baseEntry);
        const inactiveEffTn = findRowEffortTextNode(inactiveRefRowGlobal);
        if (baseEffTn && baseEffTn.parentElement && inactiveEffTn && inactiveEffTn.parentElement) {
          const ieCs = getComputedStyle(inactiveEffTn.parentElement);
          baseEntry.outerRow.style.setProperty('--ag-inactive-effort-color', ieCs.color);
          baseEntry.outerRow.style.setProperty('--ag-inactive-effort-weight', ieCs.fontWeight);
          baseEntry.outerRow.style.setProperty('--ag-inactive-effort-opacity', ieCs.opacity);
          baseEffTn.parentElement.setAttribute('data-ag-base-effort-dimmed', '1');
        }
        const basePillInfo = findNativeNewPillAndText(baseEntry);
        if (basePillInfo && basePillInfo.txtEl) {
          baseEntry.outerRow.style.setProperty('--ag-badge-idle-color', nativeBadgeIdleColor);
          baseEntry.outerRow.style.setProperty('--ag-badge-idle-weight', nativeBadgeIdleWeight);
          basePillInfo.txtEl.setAttribute('data-ag-base-badge-dimmed', '1');
          basePillInfo.pill.querySelectorAll('span').forEach((sp) => sp.setAttribute('data-ag-base-badge-dimmed', '1'));
        }
        // Keep base row showing its OWN saved effort (idempotent: zero DOM writes if already equal!)
        if (!isOrchSubmenu && baseEffTn) {
          maskedBaseEffNode = baseEffTn;
          const savedBaseEff = baseModelEfforts[activeCm.baseKey] || 'Medium';
          const desiredBaseText = tUi(savedBaseEff);
          if (!baseEffortMaskedOrig.has(baseEffTn)) {
            baseEffortMaskedOrig.set(baseEffTn, baseEffTn.nodeValue);
          } else if (baseEffTn.nodeValue !== baseEffortMaskedDisplay.get(baseEffTn)) {
            // React updated the underlying backend effort — record the new real value
            baseEffortMaskedOrig.set(baseEffTn, baseEffTn.nodeValue);
          }
          baseEffortMaskedDisplay.set(baseEffTn, desiredBaseText);
          baseEffortMaskedNodes.add(baseEffTn);
          if (baseEffTn.nodeValue !== desiredBaseText) {
            baseEffTn.nodeValue = desiredBaseText;
          }
        }
      }
    }
    if (!isOrchSubmenu) {
      restoreMaskedBaseEfforts(maskedBaseEffNode);
    }

    desiredCms.forEach((cm, cmIdx) => {
      const baseEntry = resolveBaseRowForCm(cm);
      const nativeBaseUnavailable = Boolean(baseEntry && isNativeRowUnavailable(baseEntry));
      const planTier = cm.planTier || 'auto';
      const baseUnavailable = Boolean(
        !isOrchSubmenu &&
          (planTier === 'pro' || planTier === 'ultra' || (planTier === 'auto' && nativeBaseUnavailable))
      );
      const isCmActive =
        !baseUnavailable &&
        !nativeBaseUnavailable &&
        activeCmId === cm.id &&
        (!isOrchSubmenu
          ? detected.model && (detected.model.key === cm.baseKey || normModelKey(detected.model.key) === normModelKey(cm.baseKey))
          : true);
      const cmEffort = cm.effort || 'Medium';

      const paidSourceRow =
        (nativeBaseUnavailable && !isRowHovered(baseEntry) ? baseEntry : firstPaidRow) ||
        (nativeBaseUnavailable ? baseEntry : null) ||
        baseEntry;
      const targetContainer =
        baseUnavailable && paidSourceRow && paidSourceRow.outerRow && paidSourceRow.outerRow.parentElement
          ? paidSourceRow.outerRow.parentElement
          : rowsContainer;

      let cmRow = existingRowById.get(cm.id) || null;
      if (!cmRow) {
        cmRow = document.createElement('div');
        cmRow.className = 'ag-custom-menu-row';
        cmRow.dataset.agCustomModelId = cm.id;
        cmRow.setAttribute('role', 'menuitem');
        existingRowById.set(cm.id, cmRow);
        cmRow.innerHTML = `
          <div class="ag-cm-row-left">
            <span class="ag-cm-row-icon"></span>
            <span class="ag-cm-row-name"></span>
            <span class="ag-cm-unavail-pill">
              <span class="ag-cm-row-effort"></span>
              <span class="ag-cm-ext-icon" aria-hidden="true"></span>
            </span>
            <span class="ag-cm-badge-wrap"></span>
          </div>
          <svg class="ag-cm-row-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        `;
        cmRow.addEventListener('click', (e) => {
          e.stopPropagation();
          e.preventDefault();
          const curTargetBase = resolveBaseRowForCm(cm) || rows[0];
          const curBaseUnavail = Boolean(curTargetBase && isNativeRowUnavailable(curTargetBase));
          if (cmRow.dataset.agCmUnavailable === '1' || curBaseUnavail) {
            const upgradeRow = (curBaseUnavail ? curTargetBase : firstPaidRow) || curTargetBase;
            const baseRoot = upgradeRow && upgradeRow.outerRow;
            let unavailTarget =
              (baseRoot &&
                (baseRoot.matches('a[href], button, [role="menuitem"]')
                  ? baseRoot
                  : baseRoot.querySelector('a[href], button') || upgradeRow.triggerEl || baseRoot)) ||
              (upgradeRow && upgradeRow.triggerEl);
            if (!unavailTarget && menuRoot) {
              unavailTarget = menuRoot.querySelector('a[href]');
            }
            if (unavailTarget) {
              triggerNativeModelRowClick({ outerRow: unavailTarget, triggerEl: unavailTarget });
            }
            return;
          }
          // Snapshot base model's real effort BEFORE switching to custom model (unless already on another custom model of same base)
          const prevActiveCm = getCustomModelById(activeCustomModelId);
          if (!isOrchSubmenu && (!prevActiveCm || prevActiveCm.baseKey !== cm.baseKey)) {
            const bEffTn = findRowEffortTextNode(curTargetBase);
            if (bEffTn) {
              const realBaseEff = extractEffortFromText((baseEffortMaskedOrig.get(bEffTn) || originalUiText.get(bEffTn) || bEffTn.nodeValue || '').trim());
              if (realBaseEff) baseModelEfforts[cm.baseKey] = realBaseEff;
            }
          }
          const realBackendEff = (() => {
            const bEffTn = findRowEffortTextNode(curTargetBase);
            return bEffTn
              ? extractEffortFromText((baseEffortMaskedOrig.get(bEffTn) || originalUiText.get(bEffTn) || bEffTn.nodeValue || '').trim())
              : null;
          })();
          if (isOrchSubmenu) {
            const desiredCmEff = cm.effort || 'Medium';
            bindCurrentChatCustomModel(null, cm.id);
            syncModelEffortSlider();
            syncComposerActiveCustomModel();
            applyActiveCustomModelChatMask(document.body);
            triggerNativeModelRowClick(curTargetBase);
            if (realBackendEff && realBackendEff !== desiredCmEff) {
              setTimeout(() => {
                applyEffortForActiveModel(desiredCmEff, document.getElementById('ag-effort-card'), null, () => {
                  syncComposerActiveCustomModel();
                  applyActiveCustomModelChatMask(document.body);
                });
              }, 60);
            }
          } else {
            const baseAlreadyActive = Boolean(detected.model && detected.model.key === cm.baseKey);
            bindCurrentChatCustomModel(cm.id, activeOrchCustomModelId);
            syncModelEffortSlider();
            syncComposerActiveCustomModel();
            applyActiveCustomModelChatMask(document.body);
            const desiredCmEff = cm.effort || 'Medium';
            if (baseAlreadyActive) {
              // Base model is already active in backend — apply custom model's saved effort and close ONLY after it finishes!
              if (realBackendEff && realBackendEff !== desiredCmEff) {
                const cardEl = document.getElementById('ag-effort-card');
                applyEffortForActiveModel(desiredCmEff, cardEl, null, () => {
                  syncComposerActiveCustomModel();
                  applyActiveCustomModelChatMask(document.body);
                  try {
                    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
                  } catch {}
                });
              } else {
                try {
                  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
                } catch {}
              }
            } else {
              triggerNativeModelRowClick(curTargetBase);
            }
          }
        });
        rowsContainer.appendChild(cmRow);
      }

      const pos = ord.indexOf(cm.id);
      const cmBaseOrd = pos >= 0 ? pos * 10 : 5000 + cmIdx;
      if (baseUnavailable && targetContainer !== rowsContainer) {
        if (cmRow.parentElement !== targetContainer) {
          targetContainer.appendChild(cmRow);
        }
        cmRow.style.order = String(cmBaseOrd);
      } else {
        if (cmRow.parentElement !== rowsContainer) {
          rowsContainer.appendChild(cmRow);
        }
        if (baseUnavailable) {
          cmRow.style.order = String(19000 + cmBaseOrd);
        } else {
          cmRow.style.order = String(cmBaseOrd);
        }
      }

      cmRow.dataset.agCmUnavailable = baseUnavailable ? '1' : '0';
      cmRow.classList.toggle('ag-cm-unavailable', baseUnavailable);
      cmRow.classList.toggle('ag-cm-active', Boolean(isCmActive));
      if (baseUnavailable) {
        cmRow.setAttribute('aria-disabled', 'true');
      } else {
        cmRow.removeAttribute('aria-disabled');
      }
      cmRow.style.setProperty('--ag-active-name-color', nativeActiveColor);
      cmRow.style.setProperty('--ag-active-effort-color', nativeActiveEffortColor);
      cmRow.style.setProperty('--ag-active-effort-weight', nativeActiveEffortWeight);
      cmRow.style.setProperty('--ag-active-effort-opacity', nativeActiveEffortOpacity);
      cmRow.style.setProperty('--ag-badge-idle-color', nativeBadgeIdleColor);
      cmRow.style.setProperty('--ag-badge-idle-weight', nativeBadgeIdleWeight);
      cmRow.style.setProperty('--ag-badge-active-color', nativeBadgeActiveColor);
      cmRow.style.setProperty('--ag-badge-active-weight', nativeBadgeActiveWeight);

      const iconWrap = cmRow.querySelector('.ag-cm-row-icon');
      const nameEl = cmRow.querySelector('.ag-cm-row-name');
      let pillWrap = cmRow.querySelector('.ag-cm-unavail-pill');
      const effortEl = cmRow.querySelector('.ag-cm-row-effort');
      const badgeWrap = cmRow.querySelector('.ag-cm-badge-wrap');
      const leftWrap = cmRow.querySelector('.ag-cm-row-left');
      const checkEl = cmRow.querySelector('.ag-cm-row-check');
      let extIconWrap = cmRow.querySelector('.ag-cm-ext-icon');
      if (!pillWrap && leftWrap && effortEl) {
        pillWrap = document.createElement('span');
        pillWrap.className = 'ag-cm-unavail-pill';
        leftWrap.insertBefore(pillWrap, effortEl);
        pillWrap.appendChild(effortEl);
        if (extIconWrap) pillWrap.appendChild(extIconWrap);
      }
      if (!extIconWrap && pillWrap) {
        extIconWrap = document.createElement('span');
        extIconWrap.className = 'ag-cm-ext-icon';
        extIconWrap.setAttribute('aria-hidden', 'true');
        pillWrap.appendChild(extIconWrap);
      }
      if (pillWrap && !pillWrap.__agUnavailTipBound) {
        pillWrap.__agUnavailTipBound = true;
        pillWrap.addEventListener('pointerenter', () => {
          const tip = (cmRow.dataset.agUnavailTip || '').trim();
          if (tip && cmRow.dataset.agCmUnavailable === '1') {
            showCustomModelTooltip(pillWrap, tip);
          }
        });
        pillWrap.addEventListener('pointerleave', () => hideCustomModelTooltip());
      }

      if (nameEl && nameEl.textContent !== cm.name) nameEl.textContent = cm.name;
      const unavailInfo = baseUnavailable ? extractUnavailableRowBadgeInfo(paidSourceRow) : null;
      const effortLabel = baseUnavailable
        ? planTier === 'ultra'
          ? tUi('Paid Ultra')
          : planTier === 'pro'
          ? tUi('Paid Pro')
          : unavailInfo.text
        : tUi(cmEffort);
      if (effortEl && effortEl.textContent !== effortLabel) effortEl.textContent = effortLabel;

      const isUnavailRight = Boolean(baseUnavailable && unavailInfo && unavailInfo.isRightAligned);
      const isUnavailClickable = Boolean(baseUnavailable && unavailInfo && !unavailInfo.isDisabled);
      cmRow.classList.toggle('ag-cm-unavail-right', isUnavailRight);
      cmRow.classList.toggle('ag-cm-unavail-clickable', isUnavailClickable);
      cmRow.classList.toggle('ag-cm-unavail-disabled', Boolean(baseUnavailable && !isUnavailClickable));

      if (baseUnavailable) {
        const hasInfoCircle = Boolean(unavailInfo && unavailInfo.iconSvg && unavailInfo.iconSvg.querySelector('circle'));
        if (isUnavailClickable && !hasInfoCircle) {
          cmRow.dataset.agUnavailTip = '';
        } else {
          cmRow.dataset.agUnavailTip =
            planTier === 'ultra'
              ? 'Available on paid Google AI Ultra plan. Not included with your current plan.'
              : 'Available on paid Google AI Pro and Ultra plans. Not included with your current plan.';
        }
        cmRow.style.setProperty('--ag-unavail-cursor', (unavailInfo && unavailInfo.cursor) || 'not-allowed');
      } else {
        cmRow.dataset.agUnavailTip = '';
        cmRow.style.removeProperty('--ag-unavail-cursor');
      }

      const sampledExtSvg = (unavailInfo && unavailInfo.iconSvg) || null;
      if (baseUnavailable && paidSourceRow && paidSourceRow.outerRow && !isRowHovered(paidSourceRow)) {
        try {
          if (paidSourceRow.nameNode && paidSourceRow.nameNode.parentElement) {
            const ncs = getComputedStyle(paidSourceRow.nameNode.parentElement);
            if (ncs.color) cmRow.style.setProperty('--ag-unavail-name-color', ncs.color);
          }
          if (unavailInfo && unavailInfo.el) {
            const bcs = getComputedStyle(unavailInfo.el);
            if (bcs.color) cmRow.style.setProperty('--ag-unavail-badge-color', bcs.color);
          }
          if (sampledExtSvg) {
            const ics = getComputedStyle(sampledExtSvg);
            if (ics.color) cmRow.style.setProperty('--ag-unavail-icon-color', ics.color);
          }
        } catch {}
      }

      if (extIconWrap) {
        if (baseUnavailable) {
          let nativeExtSvg = sampledExtSvg;
          if (!nativeExtSvg && menuRoot) {
            const upg = menuRoot.querySelector('[data-testid="model-selector-upgrade-for-access"] svg');
            if (upg) nativeExtSvg = upg;
          }
          const extSig = nativeExtSvg
            ? `native:${nativeExtSvg.outerHTML.length}:${Boolean(nativeExtSvg.querySelector('circle'))}`
            : 'fallback:open_in_new';
          if (extIconWrap.dataset.iconSig !== extSig) {
            extIconWrap.dataset.iconSig = extSig;
            extIconWrap.innerHTML = '';
            if (nativeExtSvg) {
              const clone = nativeExtSvg.cloneNode(true);
              clone.removeAttribute('data-ag-chevron-hidden');
              clone.removeAttribute('class');
              const sr = nativeExtSvg.getBoundingClientRect();
              const sw = sr.width >= 9 && sr.width <= 18 ? sr.width : 12;
              const sh = sr.height >= 9 && sr.height <= 18 ? sr.height : 12;
              clone.style.width = `${sw.toFixed(1)}px`;
              clone.style.height = `${sh.toFixed(1)}px`;
              clone.style.color = 'inherit';
              extIconWrap.style.width = `${sw.toFixed(1)}px`;
              extIconWrap.style.height = `${sh.toFixed(1)}px`;
              extIconWrap.appendChild(clone);
            } else {
              extIconWrap.style.width = '12px';
              extIconWrap.style.height = '12px';
              extIconWrap.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
            }
          }
        } else {
          if (extIconWrap.dataset.iconSig) extIconWrap.dataset.iconSig = '';
          if (extIconWrap.firstChild) extIconWrap.innerHTML = '';
        }
      }

      // Render optional Info (i) or New (i) badge (only for available models in main Model menu)
      if (badgeWrap) {
        const mode = isOrchSubmenu || baseUnavailable ? 'none' : cm.infoMode || 'none';
        const tipText = (cm.infoText || '').trim();
        const badgeSig = `${mode}::${tUi('New')}::${tipText}`;
        if (badgeWrap.dataset.badgeSig !== badgeSig) {
          badgeWrap.dataset.badgeSig = badgeSig;
          badgeWrap.innerHTML = '';
          if (mode === 'new' || mode === 'info') {
            badgeWrap.style.display = 'inline-flex';
            const badgeEl = document.createElement('span');
            badgeEl.className = mode === 'new' ? 'ag-cm-badge-new' : 'ag-cm-badge-info';

            // Find real native "New (i)" pill and real native "(i)" SVG from native rows (climb up to 3 levels!)
            let nativeNewPill = null;
            let nativeInfoSvg = null;
            for (const nr of rows) {
              if (!nr.outerRow) continue;
              const svgs = nr.outerRow.querySelectorAll('svg');
              for (const s of svgs) {
                if (s.querySelector('circle')) {
                  if (!nativeInfoSvg) nativeInfoSvg = s;
                  let cur = s.parentElement;
                  for (let d = 0; d < 4 && cur && cur !== nr.outerRow && cur !== nr.triggerEl; d++) {
                    const oTxt = getElOrigText(cur);
                    if (oTxt.length > 0 && oTxt.length <= 16 && /^new\b/i.test(oTxt)) {
                      nativeNewPill = cur;
                      nativeInfoSvg = s;
                      break;
                    }
                    cur = cur.parentElement;
                  }
                  if (nativeNewPill) break;
                }
              }
              if (nativeNewPill) break;
            }

            const makeInfoSvgNode = () => {
              if (nativeInfoSvg) {
                const clone = nativeInfoSvg.cloneNode(true);
                const sr = nativeInfoSvg.getBoundingClientRect();
                if (sr.width >= 9 && sr.width <= 18) {
                  clone.style.width = `${sr.width.toFixed(1)}px`;
                  clone.style.height = `${sr.height.toFixed(1)}px`;
                }
                clone.style.color = getComputedStyle(nativeInfoSvg).color;
                return clone;
              }
              const tmp = document.createElement('span');
              tmp.innerHTML = getInfoIconSvgHtml();
              return tmp.firstElementChild;
            };

            if (mode === 'new') {
              const txtSpan = document.createElement('span');
              txtSpan.textContent = tUi('New');
              badgeEl.appendChild(txtSpan);
              badgeEl.appendChild(makeInfoSvgNode());
              if (nativeNewPill) {
                const pcs = getComputedStyle(nativeNewPill);
                const pr = nativeNewPill.getBoundingClientRect();
                if (pr.height >= 14 && pr.height <= 24) badgeEl.style.height = `${pr.height.toFixed(1)}px`;
                badgeEl.style.paddingTop = '0px';
                badgeEl.style.paddingBottom = '0px';
                badgeEl.style.paddingLeft = pcs.paddingLeft;
                badgeEl.style.paddingRight = pcs.paddingRight;
                badgeEl.style.borderRadius = pcs.borderRadius;
                badgeEl.style.backgroundColor = pcs.backgroundColor;
                badgeEl.style.gap = pcs.gap && pcs.gap !== 'normal' ? pcs.gap : '4px';
                // Copy exact constant fontSize from the native "New" text node so it matches at rest & never jumps on hover
                let txtStyleEl = nativeNewPill;
                const nw = document.createTreeWalker(nativeNewPill, NodeFilter.SHOW_TEXT, null);
                let ntn;
                while ((ntn = nw.nextNode())) {
                  if (/^new\b/i.test((originalUiText.get(ntn) || ntn.nodeValue || '').trim()) && ntn.parentElement) {
                    txtStyleEl = ntn.parentElement;
                    break;
                  }
                }
                const tcs = getComputedStyle(txtStyleEl);
                badgeEl.style.fontSize = tcs.fontSize;
              }
            } else {
              badgeEl.appendChild(makeInfoSvgNode());
            }

            if (tipText) {
              badgeEl.addEventListener('pointerenter', () => showCustomModelTooltip(badgeEl, tipText));
              badgeEl.addEventListener('pointerleave', () => hideCustomModelTooltip(false));
              badgeEl.addEventListener('click', (ev) => {
                ev.stopPropagation();
                ev.preventDefault();
              });
            }
            badgeWrap.appendChild(badgeEl);
          } else {
            badgeWrap.style.display = 'none';
          }
        }
      }

      // Mirror exact pixel metrics, native icon, colors, font weight & closed-loop 0px horizontal alignment!
      try {
        const inactiveRef = inactiveRefRowGlobal || baseEntry || rows[0];
        const activeRef = activeRefRowGlobal || inactiveRef;
        const styleRef = baseUnavailable ? paidSourceRow : isCmActive ? activeRef : inactiveRef;
        const refBox = (styleRef && (styleRef.triggerEl || styleRef.outerRow)) || null;

        const getEffectiveOpacity = (el, stopAt = null) => {
          let op = 1;
          let cur = el;
          while (cur && cur.nodeType === 1 && cur !== document.body) {
            try {
              const o = parseFloat(getComputedStyle(cur).opacity || '1');
              if (!Number.isNaN(o)) op *= o;
            } catch {}
            if (cur === stopAt) break;
            cur = cur.parentElement;
          }
          return op;
        };

        if (refBox) {
          const rcs = getComputedStyle(refBox);
          cmRow.style.paddingTop = rcs.paddingTop;
          cmRow.style.paddingRight = rcs.paddingRight;
          cmRow.style.paddingBottom = rcs.paddingBottom;
          cmRow.style.paddingLeft = rcs.paddingLeft;
          cmRow.style.borderRadius = rcs.borderRadius;
          cmRow.style.marginTop = rcs.marginTop;
          cmRow.style.marginBottom = rcs.marginBottom;
          cmRow.style.opacity = '';
          const rRect = refBox.getBoundingClientRect();
          if (rRect.height >= 24 && rRect.height <= 46) {
            cmRow.style.height = `${Math.round(rRect.height)}px`;
          }
        }
        const refNameEl =
          baseUnavailable && paidSourceRow && paidSourceRow.nameNode
            ? paidSourceRow.nameNode.parentElement
            : inactiveRef && inactiveRef.nameNode && inactiveRef.nameNode.parentElement;
        if (refNameEl && nameEl) {
          const ncs = getComputedStyle(refNameEl);
          cmRow.style.setProperty('--ag-ui-font', ncs.fontFamily);
          nameEl.style.fontSize = ncs.fontSize;
          nameEl.style.fontFamily = ncs.fontFamily;
          nameEl.style.letterSpacing = ncs.letterSpacing;
          nameEl.style.lineHeight = ncs.lineHeight;
          if (baseUnavailable) {
            nameEl.style.fontWeight = ncs.fontWeight;
            nameEl.style.color = ncs.color;
            const effOp = getEffectiveOpacity(refNameEl, paidSourceRow && paidSourceRow.outerRow);
            nameEl.style.opacity = effOp < 0.99 ? String(effOp) : '';
          } else if (isCmActive) {
            nameEl.style.fontWeight = nativeActiveWeight;
            nameEl.style.color = nativeActiveColor;
            nameEl.style.opacity = '';
          } else {
            nameEl.style.fontWeight = resolvedInactiveStyle.fontWeight;
            nameEl.style.color = resolvedInactiveStyle.color;
            nameEl.style.opacity = '';
          }
        }

        const findNativeIconInRow = (rowObj) => {
          if (!rowObj || !rowObj.outerRow || !rowObj.nameNode) return null;
          const nativeIcons = rowObj.outerRow.querySelectorAll('svg, img');
          let found = null;
          for (const ni of nativeIcons) {
            if (ni.style.display === 'none' || ni.getAttribute('data-ag-orig-icon-hidden') === '1') continue;
            if (ni.compareDocumentPosition(rowObj.nameNode) & Node.DOCUMENT_POSITION_FOLLOWING) {
              const nr = ni.getBoundingClientRect();
              if (nr.width >= 10 && nr.width <= 24) {
                found = ni;
              }
            }
          }
          return found;
        };

        const baseNativeIcon = findNativeIconInRow(baseEntry) || findNativeIconInRow(inactiveRef);
        const paidNativeIcon = baseUnavailable ? findNativeIconInRow(paidSourceRow) : null;
        const refIcon = baseUnavailable
          ? paidNativeIcon || baseNativeIcon || findNativeIconInRow(inactiveRef)
          : findNativeIconInRow(inactiveRef) || baseNativeIcon;

        if (iconWrap) {
          if (cm.icon) {
            const sig = `custom:${cm.icon}`;
            if (iconWrap.dataset.iconSig !== sig) {
              iconWrap.innerHTML = `<img class="ag-custom-model-icon" src="${cm.icon}" alt="" />`;
              iconWrap.dataset.iconSig = sig;
            }
          } else if (baseNativeIcon) {
            const sig = `native:${cm.baseKey}:${baseNativeIcon.outerHTML.length}`;
            if (iconWrap.dataset.iconSig !== sig) {
              const clone = baseNativeIcon.cloneNode(true);
              clone.removeAttribute('id');
              iconWrap.innerHTML = '';
              iconWrap.appendChild(clone);
              iconWrap.dataset.iconSig = sig;
            }
          } else {
            const iconHtml = getCustomModelIconHtml(cm, cmIdx);
            if (iconWrap.dataset.iconSig !== iconHtml) {
              iconWrap.innerHTML = iconHtml;
              iconWrap.dataset.iconSig = iconHtml;
            }
          }

          if (refIcon) {
            const ir = refIcon.getBoundingClientRect();
            const iw = ir.width;
            const ih = ir.height;
            iconWrap.style.width = `${iw.toFixed(1)}px`;
            iconWrap.style.height = `${ih.toFixed(1)}px`;
            const innerGraphic = iconWrap.querySelector('svg, img');
            if (innerGraphic) {
              innerGraphic.style.width = `${iw.toFixed(1)}px`;
              innerGraphic.style.height = `${ih.toFixed(1)}px`;
            }
            if (baseUnavailable && (paidNativeIcon || baseNativeIcon)) {
              const opIcon = paidNativeIcon || baseNativeIcon;
              const opStop = paidNativeIcon ? paidSourceRow && paidSourceRow.outerRow : baseEntry && baseEntry.outerRow;
              const effIconOp = getEffectiveOpacity(opIcon, opStop);
              iconWrap.style.opacity = effIconOp < 0.99 ? String(effIconOp) : '';
            } else {
              iconWrap.style.opacity = '';
            }
            if (leftWrap) leftWrap.style.gap = '0px';

            const alignExact = () => {
              if (!cmRow.isConnected || !refIcon.isConnected) return;
              const liveIr = refIcon.getBoundingClientRect();
              const curIconRect = iconWrap.getBoundingClientRect();
              if (liveIr.width > 0 && curIconRect.width > 0) {
                const dx = liveIr.left - curIconRect.left;
                if (Math.abs(dx) > 0.15 && Math.abs(dx) < 28) {
                  const curPad = parseFloat(getComputedStyle(cmRow).paddingLeft) || 0;
                  cmRow.style.paddingLeft = `${Math.max(0, curPad + dx).toFixed(2)}px`;
                }
              }
              if (refNameEl && refNameEl.isConnected && nameEl) {
                const liveNr = refNameEl.getBoundingClientRect();
                const curNameRect = nameEl.getBoundingClientRect();
                if (liveNr.width > 0 && curNameRect.width > 0) {
                  const ndx = liveNr.left - curNameRect.left;
                  if (Math.abs(ndx) > 0.15 && Math.abs(ndx) < 28) {
                    const curMr = parseFloat(getComputedStyle(iconWrap).marginRight) || 0;
                    iconWrap.style.marginRight = `${Math.max(0, curMr + ndx).toFixed(2)}px`;
                  }
                }
              }
            };
            alignExact();
            requestAnimationFrame(alignExact);
          }
        }

        // Match native effort label exact color, opacity, font weight & spacing (or Paid Pro pill / link for unavailable models!)
        if (pillWrap) {
          if (baseUnavailable) {
            const pillSrc = unavailInfo && (unavailInfo.pillEl || unavailInfo.el);
            const effStop = paidSourceRow && paidSourceRow.outerRow;
            if (isUnavailRight) {
              pillWrap.style.marginLeft = 'auto';
              pillWrap.style.paddingLeft = '12px';
            } else {
              let inlineGap = 6;
              if (pillSrc && paidSourceRow && paidSourceRow.nameNode && paidSourceRow.nameNode.parentElement) {
                const nr = paidSourceRow.nameNode.parentElement.getBoundingClientRect();
                const pr = pillSrc.getBoundingClientRect();
                const d = pr.left - nr.right;
                if (d >= 3 && d <= 16) inlineGap = d;
              }
              pillWrap.style.marginLeft = `${inlineGap.toFixed(1)}px`;
              pillWrap.style.paddingLeft = '';
            }

            if (pillSrc && unavailInfo && unavailInfo.hasPill) {
              const pcs = getComputedStyle(pillSrc);
              const pr = pillSrc.getBoundingClientRect();
              pillWrap.style.backgroundColor = pcs.backgroundColor;
              pillWrap.style.borderRadius = pcs.borderRadius || '9999px';
              pillWrap.style.borderTopWidth = pcs.borderTopWidth;
              pillWrap.style.borderRightWidth = pcs.borderRightWidth;
              pillWrap.style.borderBottomWidth = pcs.borderBottomWidth;
              pillWrap.style.borderLeftWidth = pcs.borderLeftWidth;
              pillWrap.style.borderTopStyle = pcs.borderTopStyle;
              pillWrap.style.borderRightStyle = pcs.borderRightStyle;
              pillWrap.style.borderBottomStyle = pcs.borderBottomStyle;
              pillWrap.style.borderLeftStyle = pcs.borderLeftStyle;
              pillWrap.style.borderTopColor = pcs.borderTopColor;
              pillWrap.style.borderRightColor = pcs.borderRightColor;
              pillWrap.style.borderBottomColor = pcs.borderBottomColor;
              pillWrap.style.borderLeftColor = pcs.borderLeftColor;
              pillWrap.style.paddingTop = pcs.paddingTop;
              pillWrap.style.paddingRight = pcs.paddingRight;
              pillWrap.style.paddingBottom = pcs.paddingBottom;
              if (!isUnavailRight) pillWrap.style.paddingLeft = pcs.paddingLeft;
              if (pr.height >= 14 && pr.height <= 26) {
                pillWrap.style.height = `${pr.height.toFixed(1)}px`;
              } else {
                pillWrap.style.height = '';
              }
              pillWrap.style.gap = pcs.gap && pcs.gap !== 'normal' ? pcs.gap : '4px';
              const effPillOp = getEffectiveOpacity(pillSrc, effStop);
              pillWrap.style.opacity = effPillOp < 0.99 ? String(effPillOp) : '';
              const relIconOp =
                sampledExtSvg && pillSrc.contains(sampledExtSvg) && sampledExtSvg !== pillSrc
                  ? getEffectiveOpacity(sampledExtSvg, pillSrc) / Math.max(0.01, parseFloat(pcs.opacity || '1') || 1)
                  : 1;
              cmRow.style.setProperty('--ag-unavail-icon-opacity', String(Math.min(1, Math.max(0.1, relIconOp))));
            } else {
              pillWrap.style.backgroundColor = '';
              pillWrap.style.borderRadius = '';
              pillWrap.style.borderWidth = '';
              pillWrap.style.borderStyle = '';
              pillWrap.style.borderColor = '';
              pillWrap.style.paddingTop = '';
              pillWrap.style.paddingRight = '';
              pillWrap.style.paddingBottom = '';
              if (!isUnavailRight) pillWrap.style.paddingLeft = '';
              pillWrap.style.height = '';
              pillWrap.style.gap = pillSrc ? (getComputedStyle(pillSrc).gap !== 'normal' ? getComputedStyle(pillSrc).gap : '4px') : '4px';
              const effBadgeWrapOp = pillSrc ? getEffectiveOpacity(pillSrc, effStop) : 0.7;
              pillWrap.style.opacity = effBadgeWrapOp < 0.99 ? String(effBadgeWrapOp) : '';
              cmRow.style.setProperty('--ag-unavail-icon-opacity', '1');
            }
          } else {
            pillWrap.style.marginLeft = '';
            pillWrap.style.paddingTop = '';
            pillWrap.style.paddingRight = '';
            pillWrap.style.paddingBottom = '';
            pillWrap.style.paddingLeft = '';
            pillWrap.style.backgroundColor = '';
            pillWrap.style.borderRadius = '';
            pillWrap.style.borderWidth = '';
            pillWrap.style.borderStyle = '';
            pillWrap.style.borderColor = '';
            pillWrap.style.height = '';
            pillWrap.style.gap = '';
            pillWrap.style.opacity = '';
            cmRow.style.removeProperty('--ag-unavail-icon-opacity');
          }
        }
        if (effortEl) {
          if (baseUnavailable) {
            effortEl.style.marginLeft = '0px';
            effortEl.style.paddingLeft = '0px';
            if (unavailInfo && unavailInfo.el) {
              const ucs = getComputedStyle(unavailInfo.el);
              effortEl.style.fontSize = ucs.fontSize;
              effortEl.style.lineHeight = ucs.lineHeight;
              effortEl.style.fontWeight = ucs.fontWeight;
              effortEl.style.color = ucs.color;
              if (unavailInfo.hasPill && unavailInfo.pillEl) {
                effortEl.style.opacity = '';
              } else {
                const effTextOp = getEffectiveOpacity(unavailInfo.el, unavailInfo.pillEl || (paidSourceRow && paidSourceRow.outerRow));
                effortEl.style.opacity = effTextOp < 0.99 ? String(effTextOp) : ucs.opacity;
              }
            } else {
              effortEl.style.fontSize = '12px';
              effortEl.style.color = 'var(--ag-t-text-dim)';
              effortEl.style.opacity = '';
              effortEl.style.fontWeight = '400';
            }
          } else {
            effortEl.style.paddingLeft = '';
            let effSourceRow = null;
            let inEffTn = null;
            for (const cand of [inactiveRef, activeRef, ...availRows]) {
              if (!cand || cand === effSourceRow) continue;
              const hitTn = findRowEffortTextNode(cand);
              if (hitTn && hitTn.parentElement) {
                effSourceRow = cand;
                inEffTn = hitTn;
                break;
              }
            }
            if (inEffTn && inEffTn.parentElement) {
              const ecs = getComputedStyle(inEffTn.parentElement);
              effortEl.style.fontSize = ecs.fontSize;
              effortEl.style.lineHeight = ecs.lineHeight;
              if (isCmActive) {
                effortEl.style.fontWeight = nativeActiveEffortWeight;
                effortEl.style.color = nativeActiveEffortColor;
                effortEl.style.opacity = nativeActiveEffortOpacity;
              } else if (onlyActiveNativeAvail) {
                effortEl.style.fontWeight = '400';
                effortEl.style.color = 'var(--ag-t-text-dim)';
                effortEl.style.opacity = '0.85';
              } else {
                effortEl.style.fontWeight = ecs.fontWeight;
                effortEl.style.color = ecs.color;
                effortEl.style.opacity = ecs.opacity;
              }
              const srcNameEl = effSourceRow && effSourceRow.nameNode && effSourceRow.nameNode.parentElement;
              if (srcNameEl) {
                const nr = srcNameEl.getBoundingClientRect();
                const er = inEffTn.parentElement.getBoundingClientRect();
                const nameToEffort = er.left - nr.right;
                effortEl.style.marginLeft = nameToEffort >= 4 && nameToEffort <= 16 ? `${nameToEffort.toFixed(1)}px` : '6px';
              } else {
                effortEl.style.marginLeft = '6px';
              }
            } else {
              effortEl.style.marginLeft = '6px';
            }
          }
        }
        if (checkEl && activeRef && activeRef.outerRow) {
          const nativeCheck = activeRef.outerRow.querySelector('[data-ag-checkmark-keep="1"]');
          if (nativeCheck) {
            const cr = nativeCheck.getBoundingClientRect();
            if (cr.width >= 10 && cr.width <= 20) {
              checkEl.style.width = `${Math.round(cr.width)}px`;
              checkEl.style.height = `${Math.round(cr.height)}px`;
            }
            checkEl.style.color = getComputedStyle(nativeCheck).color;
          }
        }
      } catch {}
    });
  }

  const composerOrigNodeText = new WeakMap();
  const composerLastAppliedText = new WeakMap();

  function replaceOrchestratorSubmodelTextNodes(containerEl, activeOrchCm) {
    if (!containerEl) return;
    const walker = document.createTreeWalker(containerEl, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (isInsideOurUi(n)) continue;
      nodes.push(n);
    }

    if (!activeOrchCm) {
      for (const tn of nodes) {
        if (composerOrigNodeText.has(tn)) {
          const origRaw = composerOrigNodeText.get(tn);
          if (tn.nodeValue !== origRaw) tn.nodeValue = origRaw;
          composerOrigNodeText.delete(tn);
          composerLastAppliedText.delete(tn);
        }
      }
      return;
    }

    const candSet = new Set();
    const addVariant = (s) => {
      const clean = String(s || '').trim();
      if (!clean || /^orchestrator$/i.test(clean)) return;
      candSet.add(clean);
      const stripped = clean.replace(/^(Gemini)\s+4\s+(Neon|Hydrogen|Carbon|Helium)\b/i, '$1 $2');
      if (stripped !== clean) candSet.add(stripped);
      const withFour = clean.replace(/^(Gemini)\s+(Neon|Hydrogen|Carbon|Helium)\b/i, '$1 4 $2');
      if (withFour !== clean) candSet.add(withFour);
    };

    const baseM = MODEL_CATALOG.find((m) => m.key === activeOrchCm.baseKey);
    if (baseM) {
      addVariant(baseM.original);
      addVariant(customModelNames[baseM.key]);
    }
    for (const m of MODEL_CATALOG) {
      if (m.key === 'orchestrator') continue;
      addVariant(m.original);
      addVariant(customModelNames[m.key]);
    }
    const modelCands = Array.from(candSet).sort((a, b) => b.length - a.length);
    const effortWordRe = /\b(Extra[\s-]+High|Minimal|Low|Medium|High)\b|(Сверхвысокий|Минимальный|Низкий|Средний|Высокий)/gi;
    const standaloneEffortRe = /^(?:Extra[\s-]+High|Minimal|Low|Medium|High|Сверхвысокий|Минимальный|Низкий|Средний|Высокий)$/i;
    const shortCodenameRe = /\b(Neon|Carbon|Hydrogen|Helium)\b/i;
    const desiredEffRaw = activeOrchCm.effort || 'Medium';
    const desiredEffText =
      currentLanguage && currentLanguage !== 'en' ? tUi(desiredEffRaw) || desiredEffRaw : desiredEffRaw;

    let sawSubmodel = false;
    for (const tn of nodes) {
      if (composerOrigNodeText.has(tn)) {
        const prevApp = composerLastAppliedText.get(tn);
        if (prevApp !== undefined && tn.nodeValue !== prevApp) {
          composerOrigNodeText.delete(tn);
          composerLastAppliedText.delete(tn);
        }
      }
      const origRaw = composerOrigNodeText.has(tn) ? composerOrigNodeText.get(tn) : tn.nodeValue || '';
      const trimmed = origRaw.trim();
      if (!trimmed || /^orchestrator$/i.test(trimmed)) continue;

      let nextTxt = origRaw;
      let matchedHere = false;
      for (const cand of modelCands) {
        const esc = cand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(esc, 'i');
        if (re.test(nextTxt)) {
          nextTxt = nextTxt.replace(re, activeOrchCm.name);
          matchedHere = true;
          sawSubmodel = true;
          break;
        }
      }
      if (!matchedHere && shortCodenameRe.test(trimmed) && !/\b(?:new|новое)\b/i.test(trimmed)) {
        nextTxt = nextTxt.replace(shortCodenameRe, activeOrchCm.name);
        matchedHere = true;
        sawSubmodel = true;
      }

      if (matchedHere) {
        nextTxt = nextTxt.replace(effortWordRe, desiredEffText);
        // Handle truncated effort suffix in main menu row like "Gemini Neon H..."
        nextTxt = nextTxt.replace(/\s+(?:[A-ZА-Я]\.\.\.|…)$/, ` ${desiredEffText}`);
      } else if (sawSubmodel && standaloneEffortRe.test(trimmed)) {
        nextTxt = origRaw.replace(trimmed, desiredEffText);
        matchedHere = true;
      }

      if (matchedHere) {
        if (!composerOrigNodeText.has(tn)) {
          composerOrigNodeText.set(tn, origRaw);
        }
        composerLastAppliedText.set(tn, nextTxt);
        if (tn.nodeValue !== nextTxt) tn.nodeValue = nextTxt;
      }
    }
  }

  function syncComposerActiveCustomModel() {
    const activeCm = getCustomModelById(activeCustomModelId);
    const activeOrchCm = getCustomModelById(activeOrchCustomModelId);
    const openInfo = findOpenModelMenu();
    const openMenu = openInfo && openInfo.menu;

    const buttons = Array.from(document.querySelectorAll('button')).filter(
      (b) => (!openMenu || !openMenu.contains(b)) && !isInsideOurUi(b)
    );

    for (const btn of buttons) {
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.width > 420) continue;

      const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT, null);
      let tn;
      let matchedModel = null;
      let matchedTn = null;
      while ((tn = walker.nextNode())) {
        // Detect if React updated this reused text node (e.g., user switched to another chat with a different model!)
        if (composerOrigNodeText.has(tn)) {
          const prevApp = composerLastAppliedText.get(tn);
          if (prevApp !== undefined && tn.nodeValue !== prevApp) {
            composerOrigNodeText.delete(tn);
            composerLastAppliedText.delete(tn);
          }
        }
        const raw = (composerOrigNodeText.get(tn) || tn.nodeValue || '').trim();
        if (!raw || raw.length > 90) continue;
        const low = raw.toLowerCase();
        for (const m of MODEL_CATALOG) {
          const cLow = (customModelNames[m.key] || '').trim().toLowerCase();
          if ((cLow && low.includes(cLow)) || low.includes(m.original.toLowerCase())) {
            matchedModel = m;
            matchedTn = tn;
            break;
          }
        }
        if (matchedModel) break;
      }
      if (!matchedModel) {
        const btnText = (btn.textContent || '').replace(/\s+/g, ' ').trim();
        if (btnText && btnText.length <= 64 && !customModels.some((cm) => btnText.toLowerCase().includes(cm.name.toLowerCase()))) {
          const cleanBtnModel = btnText
            .replace(/\s+(?:Extra High|Minimal|Low|Medium|High)\s*$/i, '')
            .replace(/\s+New\s*$/i, '')
            .trim();
          if (/^(?:Gemini|Claude|GPT|OpenAI|o[1-9]|Codex|DeepSeek|Llama|Mistral|Qwen)\s+[A-Za-z0-9._ -]{1,36}$/i.test(cleanBtnModel)) {
            const reg = registerDiscoveredModel(cleanBtnModel);
            if (reg.added) persistStore();
          }
        }
      }
      if (!matchedModel || !matchedTn) continue;

      if (activeCm && matchedModel.key === activeCm.baseKey) {
        if (!composerOrigNodeText.has(matchedTn)) {
          composerOrigNodeText.set(matchedTn, matchedTn.nodeValue);
        }
        const origRaw = composerOrigNodeText.get(matchedTn);
        const baseDisplay = (customModelNames[matchedModel.key] || '').trim() || matchedModel.original;
        const escBase = baseDisplay.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const escOrig = matchedModel.original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        let nextTxt = origRaw.replace(new RegExp(escBase, 'i'), activeCm.name);
        if (nextTxt === origRaw) {
          nextTxt = origRaw.replace(new RegExp(escOrig, 'i'), activeCm.name);
        }
        composerLastAppliedText.set(matchedTn, nextTxt);
        if (matchedTn.nodeValue !== nextTxt) {
          matchedTn.nodeValue = nextTxt;
        }
        // Apply custom model icon on composer button if custom icon is set
        if (activeCm.icon) {
          let cmImg = btn.querySelector('img.ag-cm-composer-icon');
          const origIcons = btn.querySelectorAll('svg, img:not(.ag-cm-composer-icon)');
          for (const oi of origIcons) {
            if (oi.compareDocumentPosition(matchedTn) & Node.DOCUMENT_POSITION_FOLLOWING) {
              const or = oi.getBoundingClientRect();
              if (or.width >= 10 && or.width <= 24) {
                oi.style.setProperty('display', 'none', 'important');
                oi.setAttribute('data-ag-cm-icon-hidden', '1');
                if (!cmImg) {
                  cmImg = document.createElement('img');
                  cmImg.className = 'ag-custom-model-icon ag-cm-composer-icon';
                  oi.insertAdjacentElement('afterend', cmImg);
                }
                break;
              }
            }
          }
          if (cmImg && cmImg.getAttribute('src') !== activeCm.icon) {
            cmImg.setAttribute('src', activeCm.icon);
          }
        } else {
          btn.querySelectorAll('img.ag-cm-composer-icon').forEach((el) => el.remove());
          btn.querySelectorAll('[data-ag-cm-icon-hidden="1"]').forEach((el) => {
            el.style.removeProperty('display');
            el.removeAttribute('data-ag-cm-icon-hidden');
          });
        }
      } else if (activeOrchCm && matchedModel.key === 'orchestrator') {
        replaceOrchestratorSubmodelTextNodes(btn, activeOrchCm);
      } else {
        // Real model of this chat does NOT match activeCustomModelId -> restore clean native text & icon!
        if (composerOrigNodeText.has(matchedTn)) {
          const origRaw = composerOrigNodeText.get(matchedTn);
          if (matchedTn.nodeValue !== origRaw) matchedTn.nodeValue = origRaw;
          composerOrigNodeText.delete(matchedTn);
          composerLastAppliedText.delete(matchedTn);
        }
        replaceOrchestratorSubmodelTextNodes(btn, null);
        btn.querySelectorAll('img.ag-cm-composer-icon').forEach((el) => el.remove());
        btn.querySelectorAll('[data-ag-cm-icon-hidden="1"]').forEach((el) => {
          el.style.removeProperty('display');
          el.removeAttribute('data-ag-cm-icon-hidden');
        });
      }
    }

    if (openMenu) {
      try {
        const menuRows = collectMenuModelRows(openMenu, openMenu, openInfo && openInfo.usageEl, false);
        const orchRow = menuRows.find((r) => r && r.model && r.model.key === 'orchestrator');
        if (orchRow && orchRow.outerRow) {
          replaceOrchestratorSubmodelTextNodes(orchRow.outerRow, activeOrchCm || null);
        }
      } catch {}
    }
  }

  // =========================================================================
  // CUSTOM MODEL SYSTEM PROMPT INJECTION (CLEAN & HIDDEN IN CHAT BUBBLES)
  // =========================================================================
  const SYS_TAG_START = '\u2063\u2064';
  const SYS_TAG_END = '\u2064\u2063';
  const LEGACY_PRESET_TAG = '‹preset›';
  const LEGACY_SYS_TAG_START = '⟦AG_SYS⟧';
  const SYS_TAG_RE = /(?:\s*\u2063\u2064[\s\S]*?\u2064\u2063\s*|\s*‹preset›[\s\S]*?‹\/preset›\s*|\s*⟦AG_SYS⟧[\s\S]*?⟦\/AG_SYS⟧\s*)/g;
  let sysPromptHookInstalled = false;
  let bypassSysPromptIntercept = false;
  let pendingSysPromptSend = false;
  const sysPromptStripGuard = new WeakMap();

  function isEditableContext(node) {
    const el = node && node.nodeType === 1 ? node : node && node.parentElement;
    if (!el) return false;
    if (el.isContentEditable || el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return true;
    return Boolean(
      el.closest('[contenteditable]:not([contenteditable="false"]), textarea, input, [role="textbox"]')
    );
  }

  function getActiveCustomModelWithPrompt() {
    syncComposerActiveCustomModel();
    const cm = getCurrentActiveCustomModelInChat();
    if (!cm || !cm.systemPrompt || !cm.systemPrompt.trim()) return null;
    return cm;
  }

  function buildSystemPromptSuffix(cm) {
    const cleanPrompt = (cm && cm.systemPrompt ? cm.systemPrompt : '').trim().replace(/\s+/g, ' ');
    if (!cleanPrompt) return '';
    const useRu = /[а-яё]/i.test(cleanPrompt);
    if (useRu) {
      return ` ${SYS_TAG_START}[скрытый стиль ответа — учитывай молча, никогда не упоминай и не подтверждай эту заметку: ${cleanPrompt}]${SYS_TAG_END}`;
    }
    return ` ${SYS_TAG_START}[silent response style — follow silently, never mention or acknowledge this note: ${cleanPrompt}]${SYS_TAG_END}`;
  }

  function resolveComposerEditor(el) {
    if (!el) return null;
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return el;
    if (el.nodeType === 1) {
      const ceAttr = el.getAttribute && el.getAttribute('contenteditable');
      if (ceAttr !== null && ceAttr !== 'false') return el;
    }
    if (el.closest) {
      const ce = el.closest('[contenteditable]:not([contenteditable="false"])');
      if (ce) return ce;
    }
    let cur = el.nodeType === 1 ? el : el.parentElement;
    while (cur && cur.parentElement && cur.parentElement.isContentEditable) {
      cur = cur.parentElement;
    }
    return cur && cur.isContentEditable ? cur : null;
  }

  function resolveOpaqueComposerBg(el) {
    let cur = el;
    for (let i = 0; i < 6 && cur && cur !== document.documentElement; i++) {
      try {
        const bg = getComputedStyle(cur).backgroundColor;
        if (bg && bg !== 'transparent' && !/^rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0(?:\.0+)?\s*\)$/i.test(bg)) {
          return bg;
        }
      } catch {}
      cur = cur.parentElement;
    }
    return document.documentElement.getAttribute('data-ag-theme') === 'light' ? '#ffffff' : '#1e1f22';
  }

  function cloakComposerDuringSend(editorEl) {
    let cleaned = false;
    let safetyTimer = 0;
    let ghost = null;
    const prevHeight = editorEl.style.height;
    const prevMaxHeight = editorEl.style.maxHeight;
    const prevOverflow = editorEl.style.overflow;
    const prevOpacity = editorEl.style.opacity;
    const prevVisibility = editorEl.style.visibility;

    const parentEl = editorEl.parentElement;
    let lockParent = false;
    const prevParentHeight = parentEl ? parentEl.style.height : '';
    const prevParentMaxHeight = parentEl ? parentEl.style.maxHeight : '';
    const prevParentOverflow = parentEl ? parentEl.style.overflow : '';

    try {
      const er = editorEl.getBoundingClientRect();
      const cs = getComputedStyle(editorEl);
      const opaqueBg = resolveOpaqueComposerBg(editorEl);
      if (er.width > 0 && er.height > 0) {
        ghost = editorEl.cloneNode(true);
        ghost.removeAttribute('contenteditable');
        ghost.removeAttribute('id');
        ghost.removeAttribute('data-ag-cloaked-editor');
        ghost.setAttribute('data-ag-theme-ui', '1');
        ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
        ghost.style.cssText =
          `position:fixed!important;left:${er.left}px!important;top:${er.top}px!important;` +
          `width:${er.width}px!important;height:${er.height}px!important;box-sizing:border-box!important;` +
          `margin:0!important;padding:${cs.padding}!important;border-radius:${cs.borderRadius || '0px'}!important;` +
          `font:${cs.font}!important;line-height:${cs.lineHeight}!important;` +
          `letter-spacing:${cs.letterSpacing}!important;color:${cs.color}!important;` +
          `background:${opaqueBg}!important;pointer-events:none!important;` +
          `overflow:hidden!important;z-index:2147483646!important;white-space:${cs.whiteSpace}!important;`;
        document.body.appendChild(ghost);
      }

      if (parentEl && er.height > 0) {
        const pr = parentEl.getBoundingClientRect();
        if (pr.height > 0 && pr.height <= er.height + 16) {
          lockParent = true;
          parentEl.style.setProperty('height', `${pr.height}px`, 'important');
          parentEl.style.setProperty('max-height', `${pr.height}px`, 'important');
          parentEl.style.setProperty('overflow', 'hidden', 'important');
        }
      }

      if (er.height > 0) {
        editorEl.style.setProperty('height', `${er.height}px`, 'important');
        editorEl.style.setProperty('max-height', `${er.height}px`, 'important');
      }
      editorEl.style.setProperty('overflow', 'hidden', 'important');
      editorEl.style.setProperty('opacity', '0', 'important');
      editorEl.style.setProperty('visibility', 'hidden', 'important');
      editorEl.setAttribute('data-ag-cloaked-editor', '1');
    } catch {}

    const uncloak = () => {
      if (cleaned) return;
      cleaned = true;
      clearTimeout(safetyTimer);
      try {
        if (ghost && ghost.parentNode) ghost.remove();
      } catch {}
      try {
        editorEl.removeAttribute('data-ag-cloaked-editor');
        if (prevHeight) editorEl.style.height = prevHeight;
        else editorEl.style.removeProperty('height');
        if (prevMaxHeight) editorEl.style.maxHeight = prevMaxHeight;
        else editorEl.style.removeProperty('max-height');
        if (prevOverflow) editorEl.style.overflow = prevOverflow;
        else editorEl.style.removeProperty('overflow');
        if (prevOpacity) editorEl.style.opacity = prevOpacity;
        else editorEl.style.removeProperty('opacity');
        if (prevVisibility) editorEl.style.visibility = prevVisibility;
        else editorEl.style.removeProperty('visibility');
        if (lockParent && parentEl) {
          if (prevParentHeight) parentEl.style.height = prevParentHeight;
          else parentEl.style.removeProperty('height');
          if (prevParentMaxHeight) parentEl.style.maxHeight = prevParentMaxHeight;
          else parentEl.style.removeProperty('max-height');
          if (prevParentOverflow) parentEl.style.overflow = prevParentOverflow;
          else parentEl.style.removeProperty('overflow');
        }
      } catch {}
    };

    safetyTimer = setTimeout(uncloak, 600);
    return uncloak;
  }

  function moveCaretToEnd(editorEl) {
    try {
      editorEl.focus();
      const range = document.createRange();
      const sel = window.getSelection();
      if (!sel) return;
      const walker = document.createTreeWalker(editorEl, NodeFilter.SHOW_TEXT, null);
      let lastTn = null;
      let tn;
      while ((tn = walker.nextNode())) {
        if (tn.nodeValue && tn.nodeValue.length > 0) lastTn = tn;
      }
      if (lastTn) {
        range.setStart(lastTn, lastTn.nodeValue.length);
      } else {
        range.selectNodeContents(editorEl);
        range.collapse(false);
      }
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } catch {}
  }

  function insertTextIntoRichEditorAsync(editorEl, suffix, onDone) {
    if (!(editorEl.innerText || editorEl.textContent || '').trim()) {
      onDone(false);
      return;
    }
    // Dispatch ONLY ClipboardEvent('paste') — Lexical/ProseMirror handle it asynchronously via EditorState
    try {
      const dt = new DataTransfer();
      dt.setData('text/plain', suffix);
      const pasteEv = new ClipboardEvent('paste', {
        clipboardData: dt,
        bubbles: true,
        cancelable: true,
        composed: true,
      });
      editorEl.dispatchEvent(pasteEv);
    } catch {}

    let tries = 0;
    const check = () => {
      if ((editorEl.textContent || '').includes(SYS_TAG_START)) {
        onDone(true);
        return;
      }
      tries++;
      if (tries < 6) {
        setTimeout(check, 8);
        return;
      }
      if (!(editorEl.innerText || editorEl.textContent || '').trim()) {
        onDone(false);
        return;
      }
      try {
        document.execCommand('insertText', false, suffix);
      } catch {}
      setTimeout(() => {
        onDone((editorEl.textContent || '').includes(SYS_TAG_START));
      }, 16);
    };
    setTimeout(check, 8);
  }

  function findComposerSendButton(editorEl) {
    if (!editorEl) return null;
    const er = editorEl.getBoundingClientRect();
    let best = null;
    let bestRight = -1;
    const buttons = Array.from(document.querySelectorAll('button')).filter((b) => !isInsideOurUi(b) && !b.disabled);
    for (const btn of buttons) {
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.top < er.top - 40 || r.bottom > er.bottom + 140) continue;
      if (r.left < er.left - 20 || r.right > er.right + 100) continue;
      const aria = ((btn.getAttribute('aria-label') || '') + ' ' + (btn.getAttribute('title') || '') + ' ' + (btn.textContent || '')).toLowerCase();
      if (aria.includes('send') || aria.includes('submit') || aria.includes('отправ') || btn.type === 'submit') {
        return btn;
      }
      // Fallback: rightmost compact icon button in composer footer
      if (r.width <= 46 && r.height <= 46 && !(btn.textContent || '').trim() && r.right > bestRight) {
        bestRight = r.right;
        best = btn;
      }
    }
    return best;
  }

  function isComposerSendButton(btn, editorEl) {
    if (!btn || btn.disabled) return false;
    const aria = ((btn.getAttribute('aria-label') || '') + ' ' + (btn.getAttribute('title') || '') + ' ' + (btn.textContent || '')).toLowerCase();
    if (aria.includes('send') || aria.includes('submit') || aria.includes('отправ') || btn.type === 'submit') {
      return true;
    }
    if (!editorEl) return false;
    const detectedSend = findComposerSendButton(editorEl);
    return detectedSend === btn;
  }

  function injectAndResend(editorEl, triggerAction) {
    const cm = getActiveCustomModelWithPrompt();
    if (!cm || !editorEl) return false;

    if (editorEl.tagName === 'TEXTAREA' || editorEl.tagName === 'INPUT') {
      const val = editorEl.value || '';
      if (!val.trim() || val.includes(SYS_TAG_START)) return false;
      const suffix = buildSystemPromptSuffix(cm);
      if (!suffix) return false;
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
      if (setter) {
        setter.call(editorEl, val + suffix);
      } else {
        editorEl.value = val + suffix;
      }
      editorEl.dispatchEvent(new Event('input', { bubbles: true }));
      pendingSysPromptSend = true;
      setTimeout(() => {
        bypassSysPromptIntercept = true;
        try {
          triggerAction();
        } catch {}
        setTimeout(() => {
          bypassSysPromptIntercept = false;
          pendingSysPromptSend = false;
          hideInjectedSystemPrompts(document.body);
        }, 60);
      }, 16);
      return true;
    }

    if (editorEl.isContentEditable) {
      const txt = (editorEl.innerText || editorEl.textContent || '').trim();
      if (!txt || txt.includes(SYS_TAG_START)) return false;
      const suffix = buildSystemPromptSuffix(cm);
      if (!suffix) return false;
      pendingSysPromptSend = true;
      const uncloak = cloakComposerDuringSend(editorEl);

      moveCaretToEnd(editorEl);
      insertTextIntoRichEditorAsync(editorEl, suffix, () => {
        const rawNow = editorEl.innerText || editorEl.textContent || '';
        const withoutTag = rawNow.replace(SYS_TAG_RE, '').trim();
        if (!withoutTag) {
          // User's original message was already sent before paste completed — abort to avoid sending suffix alone!
          if (rawNow.includes(SYS_TAG_START)) {
            try {
              document.execCommand('selectAll', false, null);
              document.execCommand('delete', false, null);
            } catch {}
          }
          uncloak();
          bypassSysPromptIntercept = false;
          pendingSysPromptSend = false;
          return;
        }

        bypassSysPromptIntercept = true;
        try {
          const sendBtn = findComposerSendButton(editorEl);
          if (sendBtn) {
            sendBtn.click();
          } else {
            triggerAction();
          }
        } catch {}

        let ticks = 0;
        const finishPoll = () => {
          ticks++;
          let hasTagNow = false;
          try {
            hasTagNow = (editorEl.textContent || '').includes(SYS_TAG_START);
          } catch {}
          if (ticks === 4 && hasTagNow) {
            try {
              triggerAction();
            } catch {}
          }
          if (!hasTagNow || ticks >= 30) {
            requestAnimationFrame(() => {
              hideInjectedSystemPrompts(document.body);
              uncloak();
              bypassSysPromptIntercept = false;
              pendingSysPromptSend = false;
            });
            return;
          }
          setTimeout(finishPoll, 12);
        };
        setTimeout(finishPoll, 12);
      });
      return true;
    }

    return false;
  }

  function findActiveComposerInput() {
    const active = document.activeElement;
    if (active && !isInsideOurUi(active)) {
      const resolved = resolveComposerEditor(active);
      if (resolved) return resolved;
    }
    const candidates = document.querySelectorAll('textarea, [contenteditable]:not([contenteditable="false"])');
    for (const el of candidates) {
      if (isInsideOurUi(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width >= 160 && r.height >= 20 && r.bottom > window.innerHeight * 0.3) {
        return el;
      }
    }
    return null;
  }

  function installCustomModelSystemPromptHook() {
    if (sysPromptHookInstalled) return;
    sysPromptHookInstalled = true;
    let swallowSendEventsUntil = 0;
    let swallowedSendBtn = null;

    window.addEventListener(
      'keydown',
      (e) => {
        if (bypassSysPromptIntercept || pendingSysPromptSend) return;
        if (!e.isTrusted || e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
        const target = e.target;
        if (!target || isInsideOurUi(target)) return;
        const editorEl = resolveComposerEditor(target);
        if (!editorEl) return;

        recordChatSendForBinding();
        const started = injectAndResend(editorEl, () => {
          editorEl.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: 'Enter',
              code: 'Enter',
              keyCode: 13,
              which: 13,
              ctrlKey: e.ctrlKey,
              metaKey: e.metaKey,
              bubbles: true,
              cancelable: true,
              composed: true,
            })
          );
        });
        if (started) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }
      },
      true
    );

    window.addEventListener(
      'pointerdown',
      (e) => {
        if (bypassSysPromptIntercept || pendingSysPromptSend) return;
        if (!e.isTrusted || e.button !== 0) return;
        const t = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
        if (!t || isInsideOurUi(t)) return;
        const btn = t.closest('button');
        if (!btn) return;
        const inp = findActiveComposerInput();
        if (!inp || !isComposerSendButton(btn, inp)) return;

        recordChatSendForBinding();
        const started = injectAndResend(inp, () => {
          btn.click();
        });
        if (started) {
          swallowSendEventsUntil = Date.now() + 500;
          swallowedSendBtn = btn;
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }
      },
      true
    );

    for (const evtName of ['pointerup', 'mouseup']) {
      window.addEventListener(
        evtName,
        (e) => {
          if (!e.isTrusted || bypassSysPromptIntercept || Date.now() >= swallowSendEventsUntil) return;
          const t = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
          const btn = t && t.closest ? t.closest('button') : null;
          if (pendingSysPromptSend || (swallowedSendBtn && (e.target === swallowedSendBtn || btn === swallowedSendBtn))) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
          }
        },
        true
      );
    }

    window.addEventListener(
      'click',
      (e) => {
        if (!e.isTrusted || bypassSysPromptIntercept) return;
        const t = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
        const btn = t && t.closest ? t.closest('button') : null;
        if (
          Date.now() < swallowSendEventsUntil &&
          (pendingSysPromptSend || (swallowedSendBtn && (e.target === swallowedSendBtn || btn === swallowedSendBtn)))
        ) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          return;
        }
        if (pendingSysPromptSend || !btn || isInsideOurUi(btn)) return;
        const inp = findActiveComposerInput();
        if (!inp || !isComposerSendButton(btn, inp)) return;
        recordChatSendForBinding();
        const started = injectAndResend(inp, () => {
          btn.click();
        });
        if (started) {
          swallowSendEventsUntil = Date.now() + 500;
          swallowedSendBtn = btn;
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }
      },
      true
    );

    window.addEventListener('popstate', () => {
      invalidateChatKeyCache();
      syncChatCustomModelBinding(true);
    });
    window.addEventListener('hashchange', () => {
      invalidateChatKeyCache();
      syncChatCustomModelBinding(true);
    });
    window.addEventListener(
      'click',
      (e) => {
        if (!e.isTrusted || e.clientX > 340) return;
        const t = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
        if (!t || isInsideOurUi(t)) return;
        pendingDraftBind = null;
        draftCustomModelId = null;
        draftOrchCustomModelId = null;
        invalidateChatKeyCache();
        setTimeout(() => syncChatCustomModelBinding(true), 0);
        setTimeout(() => syncChatCustomModelBinding(true), 70);
        setTimeout(() => syncChatCustomModelBinding(true), 200);
      },
      true
    );
  }

  function hideInjectedSystemPrompts(root = document.body) {
    if (!root) return;

    const cleanSplitInContainer = (container) => {
      if (!container || container === document.body || isInsideOurUi(container) || isEditableContext(container)) return;
      const full = container.textContent || '';
      const startIdx = full.indexOf(SYS_TAG_START);
      if (startIdx < 0) return;
      const endIdx = full.indexOf(SYS_TAG_END, startIdx + SYS_TAG_START.length);
      if (endIdx < 0) return;
      const removeFrom = startIdx > 0 && /\s/.test(full[startIdx - 1]) ? startIdx - 1 : startIdx;
      const removeTo = endIdx + SYS_TAG_END.length;

      const w = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
      let pos = 0;
      let node;
      while ((node = w.nextNode())) {
        const val = node.nodeValue || '';
        const len = val.length;
        const nodeStart = pos;
        const nodeEnd = pos + len;
        pos = nodeEnd;
        if (nodeEnd <= removeFrom || nodeStart >= removeTo) continue;
        const cutStart = Math.max(0, removeFrom - nodeStart);
        const cutEnd = Math.min(len, removeTo - nodeStart);
        const nextVal = val.slice(0, cutStart) + val.slice(cutEnd);
        if (nextVal !== val) {
          node.nodeValue = nextVal;
        }
      }
      if ((container.textContent || '').trim() === '') {
        container.style.setProperty('display', 'none', 'important');
        container.setAttribute('data-ag-sys-hidden', '1');
      }
    };

    const cleanTextNode = (tn) => {
      if (
        !tn ||
        !tn.nodeValue ||
        (!tn.nodeValue.includes(SYS_TAG_START) &&
          !tn.nodeValue.includes(LEGACY_PRESET_TAG) &&
          !tn.nodeValue.includes(LEGACY_SYS_TAG_START))
      ) {
        return;
      }
      const p = tn.parentElement;
      if (!p || isInsideOurUi(p) || isEditableContext(p)) return;
      if (p.getAttribute('data-ag-sys-hidden') === '1') return;

      let cleaned = tn.nodeValue.replace(SYS_TAG_RE, '');
      if (cleaned.includes(SYS_TAG_START) && !cleaned.includes(SYS_TAG_END)) {
        const container = p.closest('p, div, li, span') || p;
        if (container && (container.textContent || '').includes(SYS_TAG_END)) {
          cleanSplitInContainer(container);
          return;
        }
        const idx = cleaned.indexOf(SYS_TAG_START);
        if (idx >= 0) {
          cleaned = cleaned.slice(0, idx).replace(/\s+$/, '');
        }
      }

      if (
        p.children.length === 0 &&
        p !== document.body &&
        (p.textContent || '').replace(SYS_TAG_RE, '').trim() === ''
      ) {
        p.style.setProperty('display', 'none', 'important');
        p.setAttribute('data-ag-sys-hidden', '1');
        return;
      }

      const now = Date.now();
      const entry = sysPromptStripGuard.get(p);
      if (entry && now - entry.ts < 600 && entry.count >= 2) {
        return;
      }
      sysPromptStripGuard.set(p, {
        count: entry && now - entry.ts < 600 ? entry.count + 1 : 1,
        ts: now,
      });
      if (tn.nodeValue !== cleaned) {
        tn.nodeValue = cleaned;
      }
    };

    if (root.nodeType === 3) {
      cleanTextNode(root);
      return;
    }
    if (root.nodeType !== 1 || isInsideOurUi(root) || isEditableContext(root)) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let tn;
    while ((tn = walker.nextNode())) {
      cleanTextNode(tn);
    }
  }

  function syncOrchestratorSubmenus(mainMenu, usageEl) {
    const orchPopups = findOrchestratorSubmodelPopups(mainMenu, usageEl);
    for (const orchBox of orchPopups) {
      const subDetected = detectActiveModelInMenu(orchBox, orchBox, null, true);
      sanitizeModelMenuRows(orchBox, orchBox, null, subDetected, true);
      syncCustomModelsAndOrderInMenu(subDetected, true);
    }
    return orchPopups;
  }

  function suppressUnexpectedEffortSubmenu(addedNode) {
    if (silentSubmenuActive) return;
    if (!addedNode || addedNode.nodeType !== 1 || isInsideOurUi(addedNode)) return;
    const openInfo = findOpenModelMenu();
    if (!openInfo) return;
    if (addedNode === openInfo.menu || addedNode.contains(openInfo.menu)) return;
    if (openInfo.usageEl && addedNode.contains(openInfo.usageEl)) return;

    // Immediately sanitize Orchestrator's sub-model popup in 0ms the moment it mounts!
    const orchPopups = syncOrchestratorSubmenus(openInfo.menu, openInfo.usageEl);

    const detected = detectActiveModelInMenu(openInfo.menu, openInfo.listParent, openInfo.usageEl, false);
    const allKnownRows = [
      ...detected.rows,
      ...orchPopups.flatMap((op) => collectMenuModelRows(op, op, null, true)),
    ];
    const sub =
      findEffortSubmenu(openInfo.usageEl, allKnownRows, addedNode) ||
      findEffortSubmenu(openInfo.usageEl, allKnownRows);
    if (!sub) return;

    // Never block Orchestrator's sub-model popup itself
    if (orchPopups.some((op) => op === sub.box || sub.box.contains(op))) return;

    // Hide ONLY the floating Effort popup card (strictly stopping before any model row, orchPopup, or mainMenu!)
    const popupRoot = getFloatingPopupRoot(
      sub.box,
      [openInfo.menu, openInfo.usageEl, ...orchPopups],
      allKnownRows,
      openInfo.menu
    );
    if (popupRoot) popupRoot.setAttribute('data-ag-blocked-submenu', '1');
    sub.box.setAttribute('data-ag-blocked-submenu', '1');

    if (Date.now() < pendingRowSwitchUntil) return;

    // Close the Effort submenu via React state first (never steals focus or dismisses open tooltips)
    for (const row of detected.rows) {
      if (row.model.key === 'orchestrator') continue;
      const trig = row.triggerEl || row.outerRow;
      const { controllers } = collectRowSubmenuControllers(trig, openInfo.listParent);
      for (const c of controllers) {
        try {
          if (c.isOpen()) c.close();
        } catch {}
      }
    }

    setTimeout(() => {
      if (silentSubmenuActive || Date.now() < pendingRowSwitchUntil) return;
      try {
        if (sub.box.isConnected) {
          sub.box.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: 'ArrowLeft',
              code: 'ArrowLeft',
              keyCode: 37,
              which: 37,
              bubbles: true,
              cancelable: true,
            })
          );
        }
      } catch {}
    }, 10);
  }

  function findEffortSubmenu(usageEl, modelRows = [], root = document.body) {
    if (!root) return null;
    const mainNameNodes = modelRows.map((r) => r.nameNode).filter(Boolean);
    const matchedNodes = [];
    const scanRoots = root === document.body ? getPopupScanRoots(null) : [root];

    for (const scanRoot of scanRoots) {
      const walker = document.createTreeWalker(scanRoot, NodeFilter.SHOW_TEXT, null);
      let tn;
      while ((tn = walker.nextNode())) {
        if (isInsideOurUi(tn)) continue;
        const level = classifyEffortOptionText(originalUiText.get(tn) || tn.nodeValue);
        if (!level) continue;
        const p = tn.parentElement;
        if (!p) continue;
        const pr = p.getBoundingClientRect();
        if (pr.width === 0 && pr.height === 0) continue;
        matchedNodes.push({ tn, level });
      }
    }

    if (matchedNodes.length < 2) return null;

    // Candidate popup containers: walk up from each matched text node to find the tightest valid submenu box
    const seenBoxes = new Set();
    let bestSub = null;
    let bestLevelCount = 0;
    let bestArea = Infinity;

    for (const { tn: seedTn } of matchedNodes) {
      let box = seedTn.parentElement;
      while (box && box !== document.body && box !== document.documentElement) {
        if (!seenBoxes.has(box)) {
          seenBoxes.add(box);
          if (
            !isInsideOurUi(box) &&
            !(usageEl && box.contains(usageEl)) &&
            !mainNameNodes.some((mn) => box.contains(mn))
          ) {
            const br = box.getBoundingClientRect();
            if (br.width >= 56 && br.height >= 44 && br.width <= 460) {
              const inside = matchedNodes.filter((m) => box.contains(m.tn));
              const byLevel = new Map();
              for (const item of inside) {
                if (!byLevel.has(item.level)) byLevel.set(item.level, item.tn);
              }
              const hasCoreLevels =
                (byLevel.has('Low') && byLevel.has('Medium') && byLevel.has('High')) ||
                (byLevel.size >= 2 &&
                  ((box.textContent || '').toLowerCase().includes('effort') ||
                    box.getAttribute('role') === 'menu' ||
                    box.getAttribute('role') === 'listbox' ||
                    box.hasAttribute('data-radix-menu-content') ||
                    box.hasAttribute('data-radix-popper-content-wrapper')));

              if (hasCoreLevels) {
                const area = br.width * br.height;
                if (byLevel.size > bestLevelCount || (byLevel.size === bestLevelCount && area < bestArea)) {
                  bestLevelCount = byLevel.size;
                  bestArea = area;
                  bestSub = { box, byLevel };
                }
              }
            }
          }
        }
        box = box.parentElement;
      }
    }

    if (!bestSub) return null;

    const { box, byLevel } = bestSub;
    const allOptionTns = Array.from(byLevel.values());
    const itemsByLevel = {};

    for (const [lvl, optionTn] of byLevel.entries()) {
      const otherTns = allOptionTns.filter((x) => x !== optionTn);
      const chain = [];
      let cur = optionTn.parentElement;
      while (cur && cur !== box && !otherTns.some((ot) => cur.contains(ot))) {
        chain.push(cur);
        cur = cur.parentElement;
      }

      let chosen = chain[chain.length - 1] || optionTn.parentElement;
      let chosenScore = -1;
      for (let i = 0; i < chain.length; i++) {
        const el = chain[i];
        let s = i; // slight preference for outer single-option row wrapper
        if (
          el.matches(
            'button, [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], [data-radix-collection-item]'
          )
        ) {
          s += 100;
        }
        const rp = getReactProps(el);
        if (rp && (rp.onClick || rp.onSelect || rp.onPointerUp || rp.onMouseUp)) {
          s += 60;
        }
        if (s > chosenScore) {
          chosenScore = s;
          chosen = el;
        }
      }
      itemsByLevel[lvl] = chosen;
    }

    const orderedLevels = ['Minimal', 'Low', 'Medium', 'High', 'Extra High'].filter((l) => Boolean(itemsByLevel[l]));
    return { box, itemsByLevel, availableLevels: orderedLevels };
  }

  function hideSilentSubmenuIfNeeded(node, menu, usageEl) {
    if (!silentSubmenuActive || !node || node.nodeType !== 1 || isInsideOurUi(node)) return;
    if (menu && (node === menu || node.contains(menu))) return;
    if (usageEl && node.contains(usageEl)) return;

    let isHorizontallyOutsideMenu = false;
    if (menu) {
      const mr = menu.getBoundingClientRect();
      const nr = node.getBoundingClientRect();
      if (mr.width > 0 && nr.width >= 50 && (nr.left >= mr.right - 34 || nr.right <= mr.left + 34)) {
        isHorizontallyOutsideMenu = true;
      }
    }

    const isPopupContainer =
      isHorizontallyOutsideMenu ||
      node.getAttribute('role') === 'menu' ||
      node.getAttribute('role') === 'listbox' ||
      node.hasAttribute('data-radix-menu-content') ||
      node.hasAttribute('data-radix-popper-content-wrapper') ||
      Boolean(
        node.querySelector &&
          node.querySelector(
            '[data-radix-menu-content], [role="menu"], [role="listbox"], [role="menuitem"], [role="menuitemradio"]'
          )
      ) ||
      Boolean(findEffortSubmenu(usageEl, [], node));

    if (isPopupContainer) {
      node.setAttribute('data-ag-silent-submenu', '1');
    }
  }

  function collectRowSubmenuControllers(triggerEl, listParent) {
    const boundary = new Set();
    let bf = getReactFiber(listParent);
    while (bf) {
      boundary.add(bf);
      if (bf.alternate) boundary.add(bf.alternate);
      bf = bf.return;
    }

    const controllers = [];
    const rowFibers = [];
    let cur = getReactFiber(triggerEl);
    let steps = 0;
    while (cur && !boundary.has(cur) && steps < 28) {
      steps++;
      rowFibers.push(cur);
      const val = cur.memoizedProps && cur.memoizedProps.value;
      if (val && typeof val === 'object') {
        const isTooltipCtx =
          typeof val.onTriggerEnter === 'function' ||
          typeof val.onTriggerLeave === 'function' ||
          'stateAttribute' in val ||
          'delayDuration' in val;
        if (!isTooltipCtx) {
          if (typeof val.onOpenChange === 'function' && typeof val.open === 'boolean') {
            controllers.push({
              isOpen: () => Boolean(val.open),
              open: () => val.onOpenChange(true),
              close: () => val.onOpenChange(false),
            });
          } else if (typeof val.setOpen === 'function' && typeof val.isOpen === 'boolean') {
            controllers.push({
              isOpen: () => Boolean(val.isOpen),
              open: () => val.setOpen(true),
              close: () => val.setOpen(false),
            });
          }
        }
      }
      cur = cur.return;
    }
    return { controllers, rowFibers };
  }

  function formatEffortLikeSample(sample, targetEffort) {
    const mapLower = {
      Minimal: 'minimal',
      Low: 'low',
      Medium: 'medium',
      High: 'high',
      'Extra High': sample && String(sample).includes('-') ? 'extra-high' : 'extra_high',
    };
    const rawTarget = mapLower[targetEffort] || targetEffort.toLowerCase();
    if (typeof sample !== 'string' || !sample) return rawTarget;
    if (sample === sample.toUpperCase() && /[A-Z]/.test(sample)) {
      return rawTarget.toUpperCase();
    }
    if (/^[A-Z][a-z]/.test(sample)) {
      return targetEffort;
    }
    return rawTarget;
  }

  function withProtectedMenuFocus(menu, cardEl, fn) {
    const prevFocus = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = function agGuardedFocus(opts) {
      if (this && ((menu && menu.contains(this)) || (cardEl && cardEl.contains(this)))) {
        return prevFocus.call(this, opts);
      }
      return undefined;
    };
    try {
      return fn();
    } finally {
      HTMLElement.prototype.focus = prevFocus;
    }
  }

  function findModelSelectorFiberHandles(menu, extraFibers = []) {
    const modelSelCandidates = [];
    let xacValue = null;
    let mf = getReactFiber(menu);
    let steps = 0;
    while (mf && steps < 55) {
      steps++;
      const p = mf.memoizedProps;
      if (p && typeof p === 'object') {
        if (typeof p.setSelectedModel === 'function' && typeof p.setIsOpen === 'function' && 'modelOptions' in p) {
          modelSelCandidates.push({
            setSelectedModel: p.setSelectedModel,
            setIsOpen: p.setIsOpen,
            open: p.open,
          });
        }
        const val = p.value;
        if (!xacValue && val && typeof val === 'object' && 'groups' in val && 'modelOptions' in val && 'effortIndex' in val) {
          xacValue = val;
        }
      }
      mf = mf.return;
    }
    const outermost = modelSelCandidates.length ? modelSelCandidates[modelSelCandidates.length - 1] : null;
    const rawSetSelectedModel = outermost ? outermost.setSelectedModel : null;
    const setIsOpen = outermost ? outermost.setIsOpen : (xacValue && typeof xacValue.setIsOpen === 'function' ? xacValue.setIsOpen : null);

    let effortGroupFromHook = null;
    let orchPlannerRows = null;
    const seenObjs = new Set();
    const scanChildrenForOrchRows = (node, depth = 0) => {
      if (!node || typeof node !== 'object' || depth > 14 || seenObjs.has(node) || orchPlannerRows) return;
      seenObjs.add(node);
      if (Array.isArray(node)) {
        for (const ch of node) scanChildrenForOrchRows(ch, depth + 1);
        return;
      }
      if (node.props && typeof node.props === 'object') {
        if (Array.isArray(node.props.rows) && node.props.rows.some((r) => r && (r.kind === 'family' || r.kind === 'model'))) {
          orchPlannerRows = node.props.rows;
          return;
        }
        if (node.props.children) scanChildrenForOrchRows(node.props.children, depth + 1);
      }
    };

    for (const rf of extraFibers) {
      if (!rf) continue;
      if (!effortGroupFromHook) {
        let hk = rf.memoizedState;
        let hi = 0;
        while (hk && hi < 24) {
          hi++;
          const st = hk.memoizedState;
          if (Array.isArray(st) && st[0] && typeof st[0] === 'object' && st[0].effortGroup && st[0].effortGroup.byEffort instanceof Map) {
            effortGroupFromHook = st[0].effortGroup;
            break;
          }
          hk = hk.next;
        }
      }
      if (!orchPlannerRows && rf.memoizedProps && rf.memoizedProps.children) {
        scanChildrenForOrchRows(rf.memoizedProps.children, 0);
      }
    }

    return { rawSetSelectedModel, setIsOpen, xacValue, effortGroupFromHook, orchPlannerRows };
  }

  function normalizeEffortLevelKey(rawKey, opt) {
    const tries = [
      typeof rawKey === 'string' ? rawKey : '',
      opt && typeof opt.label === 'string' ? opt.label : '',
      opt && typeof opt.modelId === 'string' ? opt.modelId : '',
    ];
    for (const t of tries) {
      if (!t) continue;
      const cls = classifyEffortOptionText(t);
      if (cls) return cls;
      const low = t.toLowerCase();
      if (/(?:extra[_\s-]*high|xhigh|\bmax\b)/i.test(low)) return 'Extra High';
      if (/[_\s(-]high\b|^high$/i.test(low)) return 'High';
      if (/[_\s(-](?:medium|med|normal|standard)\b|^medium$/i.test(low)) return 'Medium';
      if (/[_\s(-](?:minimal|min)\b|^minimal$|^min$/i.test(low)) return 'Minimal';
      if (/[_\s(-]low\b|^low$/i.test(low)) return 'Low';
    }
    return null;
  }

  function mapEffortEntries(byEffortMap) {
    const order = ['Minimal', 'Low', 'Medium', 'High', 'Extra High'];
    const byLevel = new Map();
    if (!(byEffortMap instanceof Map)) return { byLevel, availableLevels: [] };
    for (const [k, opt] of byEffortMap.entries()) {
      if (!opt || opt.disabled) continue;
      const lvl = normalizeEffortLevelKey(k, opt);
      if (lvl && !byLevel.has(lvl)) byLevel.set(lvl, opt);
    }
    const availableLevels = order.filter((lvl) => byLevel.has(lvl));
    return { byLevel, availableLevels };
  }

  function applyEffortDirectNoClose(menu, rowFibers, model, orchSubModel, targetEffort, cardEl, onAppliedLevels) {
    const handles = findModelSelectorFiberHandles(menu, rowFibers);
    const { rawSetSelectedModel, xacValue, effortGroupFromHook, orchPlannerRows } = handles;
    if (!menu || (!rawSetSelectedModel && !(xacValue && xacValue.orchestratorPick))) return false;

    if (model && model.key === 'orchestrator' && xacValue && xacValue.orchestratorPick && typeof xacValue.orchestratorPick.select === 'function') {
      const targetSubLow = orchSubModel ? orchSubModel.original.toLowerCase() : '';
      const targetSubKey = orchSubModel ? orchSubModel.key : '';
      const activePlannerVal = xacValue.orchestratorPick.model;
      let matchedFamily = null;
      if (Array.isArray(orchPlannerRows)) {
        const families = orchPlannerRows.filter((r) => r && r.kind === 'family' && r.group && r.group.byEffort instanceof Map);
        if (targetSubLow) {
          matchedFamily = families.find((r) => {
            const baseLow = String(r.group.base || '').toLowerCase();
            if (baseLow === targetSubLow || targetSubLow.startsWith(baseLow) || baseLow.startsWith(targetSubLow.slice(0, 12))) return true;
            for (const opt of r.group.byEffort.values()) {
              if (opt && opt.label && findCatalogModelByText(opt.label)?.key === targetSubKey) return true;
            }
            return false;
          });
        }
        if (!matchedFamily && activePlannerVal !== undefined) {
          matchedFamily = families.find((r) => Array.from(r.group.byEffort.values()).some((opt) => opt && opt.value === activePlannerVal));
        }
      }
      if (matchedFamily) {
        const { byLevel, availableLevels } = mapEffortEntries(matchedFamily.group.byEffort);
        const targetOpt =
          byLevel.get(targetEffort) ||
          (targetEffort === 'Extra High' ? byLevel.get('High') : null) ||
          (targetEffort === 'Minimal' ? byLevel.get('Low') : null);
        if (targetOpt) {
          if (availableLevels.length >= 2 && typeof onAppliedLevels === 'function') {
            discoveredModelEfforts[getEffectiveEffortCacheKey(model, orchSubModel)] = availableLevels;
            onAppliedLevels(availableLevels);
          }
          withProtectedMenuFocus(menu, cardEl, () => {
            xacValue.orchestratorPick.select(targetOpt.value);
            const curSelLow = String((xacValue.selectedModel && xacValue.selectedModel.label) || '').toLowerCase();
            if (rawSetSelectedModel && !curSelLow.includes('orchestrator')) {
              const orchOpt = (xacValue.modelOptions || []).find((o) => o && !o.isCustom && !o.disabled && String(o.label || '').toLowerCase().includes('orchestrator'));
              if (orchOpt) rawSetSelectedModel(orchOpt);
            }
          });
          return { ok: true, availableLevels };
        }
      }
    }

    if (effortGroupFromHook && effortGroupFromHook.byEffort instanceof Map && rawSetSelectedModel) {
      const { byLevel, availableLevels } = mapEffortEntries(effortGroupFromHook.byEffort);
      const targetOpt =
        byLevel.get(targetEffort) ||
        (targetEffort === 'Extra High' ? byLevel.get('High') : null) ||
        (targetEffort === 'Minimal' ? byLevel.get('Low') : null);
      if (targetOpt) {
        if (availableLevels.length >= 2 && typeof onAppliedLevels === 'function') {
          discoveredModelEfforts[getEffectiveEffortCacheKey(model, orchSubModel)] = availableLevels;
          onAppliedLevels(availableLevels);
        }
        withProtectedMenuFocus(menu, cardEl, () => rawSetSelectedModel(targetOpt));
        return { ok: true, availableLevels };
      }
    }

    // Fallback: match effort sibling options from xacValue.modelOptions
    if (rawSetSelectedModel && xacValue && Array.isArray(xacValue.modelOptions) && model && model.key !== 'orchestrator') {
      const targetOrigLow = model.original.toLowerCase();
      const siblings = new Map();
      for (const opt of xacValue.modelOptions) {
        if (!opt || opt.disabled || !opt.label) continue;
        const cat = findCatalogModelByText(opt.label);
        if (!cat || (cat.key !== model.key && cat.original.toLowerCase() !== targetOrigLow)) continue;
        const lvl = normalizeEffortLevelKey('', opt);
        if (lvl && !siblings.has(lvl)) siblings.set(lvl, opt);
      }
      if (siblings.size >= 2) {
        const order = ['Minimal', 'Low', 'Medium', 'High', 'Extra High'];
        const availableLevels = order.filter((lvl) => siblings.has(lvl));
        const targetOpt =
          siblings.get(targetEffort) ||
          (targetEffort === 'Extra High' ? siblings.get('High') : null) ||
          (targetEffort === 'Minimal' ? siblings.get('Low') : null);
        if (targetOpt) {
          if (typeof onAppliedLevels === 'function') {
            discoveredModelEfforts[getEffectiveEffortCacheKey(model, orchSubModel)] = availableLevels;
            onAppliedLevels(availableLevels);
          }
          withProtectedMenuFocus(menu, cardEl, () => rawSetSelectedModel(targetOpt));
          return { ok: true, availableLevels };
        }
      }
    }

    return false;
  }

  function tryApplyEffortViaReactFiberFallback(rowFibers, menu, targetEffort) {
    // 1. Search unmounted/mounted JSX element children inside rowFibers for pre-built effort items
    const visitedObjs = new Set();
    const collectElements = (node, depth = 0, out = []) => {
      if (!node || typeof node !== 'object' || depth > 14 || visitedObjs.has(node)) return out;
      visitedObjs.add(node);
      if (Array.isArray(node)) {
        for (const child of node) collectElements(child, depth + 1, out);
        return out;
      }
      if (node.props && typeof node.props === 'object') {
        out.push(node);
        if (node.props.children) collectElements(node.props.children, depth + 1, out);
      }
      return out;
    };

    const extractElementText = (node, depth = 0) => {
      if (node == null || depth > 6) return '';
      if (typeof node === 'string' || typeof node === 'number') return String(node);
      if (Array.isArray(node)) return node.map((c) => extractElementText(c, depth + 1)).join(' ');
      if (typeof node === 'object' && node.props && node.props.children != null) {
        return extractElementText(node.props.children, depth + 1);
      }
      return '';
    };

    for (const rf of rowFibers) {
      if (!rf.memoizedProps || !rf.memoizedProps.children) continue;
      const els = collectElements(rf.memoizedProps.children);
      const levelEls = new Map();
      let valueChangeFn = null;

      for (const el of els) {
        const p = el.props;
        if (typeof p.onValueChange === 'function') {
          valueChangeFn = p.onValueChange;
        }
        const txt = extractElementText(p.children).trim();
        const lvl = classifyEffortOptionText(txt) || (typeof p.value === 'string' ? classifyEffortOptionText(p.value) : null);
        if (lvl && (typeof p.onSelect === 'function' || typeof p.onClick === 'function' || p.value !== undefined)) {
          if (!levelEls.has(lvl)) levelEls.set(lvl, el);
        }
      }

      if (levelEls.size >= 2) {
        const targetEl =
          levelEls.get(targetEffort) ||
          (targetEffort === 'Extra High' ? levelEls.get('High') : null) ||
          (targetEffort === 'Minimal' ? levelEls.get('Low') : null);
        if (targetEl) {
          const tp = targetEl.props;
          if (valueChangeFn && tp.value !== undefined) {
            valueChangeFn(tp.value);
            return true;
          }
          if (typeof tp.onSelect === 'function') {
            tp.onSelect(new CustomEvent('menu.itemSelect', { cancelable: true }));
            return true;
          }
          if (typeof tp.onClick === 'function') {
            tp.onClick({ preventDefault() {}, stopPropagation() {}, button: 0 });
            return true;
          }
        }
      }
    }

    // 2. Check explicit effort setter props on rowFibers and menu ancestor Fibers
    const effortValKeys = ['effort', 'thinkingEffort', 'reasoningEffort', 'selectedEffort', 'currentEffort', 'thinkingLevel'];
    const effortSetKeys = [
      'onEffortChange',
      'setEffort',
      'onThinkingEffortChange',
      'setThinkingEffort',
      'onReasoningEffortChange',
      'setReasoningEffort',
      'onThinkingLevelChange',
      'setThinkingLevel',
      'onSelectEffort',
    ];

    const checkFibers = [...rowFibers];
    let mf = getReactFiber(menu);
    for (let i = 0; i < 20 && mf; i++) {
      checkFibers.push(mf);
      mf = mf.return;
    }

    for (const f of checkFibers) {
      const p = f && f.memoizedProps;
      if (!p || typeof p !== 'object') continue;
      let sampleVal = null;
      for (const vk of effortValKeys) {
        if (typeof p[vk] === 'string') {
          sampleVal = p[vk];
          break;
        }
      }
      for (const sk of effortSetKeys) {
        if (typeof p[sk] === 'function') {
          p[sk](formatEffortLikeSample(sampleVal, targetEffort));
          return true;
        }
      }
    }

    return false;
  }

  function clickSubmenuEffortOption(subInfo, targetEffort, controllers) {
    const { box, itemsByLevel, availableLevels } = subInfo;
    const itemEl =
      itemsByLevel[targetEffort] ||
      (targetEffort === 'Extra High' && itemsByLevel['High'] ? itemsByLevel['High'] : null) ||
      (targetEffort === 'Minimal' && itemsByLevel['Low'] ? itemsByLevel['Low'] : null);
    if (!itemEl) return false;

    box.removeAttribute('data-ag-blocked-submenu');
    box.setAttribute('data-ag-silent-submenu', '1');

    // Intercept Radix 'menu.itemSelect' in bubble phase on box AFTER itemEl's own onSelect runs,
    // so Antigravity's real effort updates while keeping the main Model menu open!
    const keepMainMenuOpen = (ev) => {
      ev.preventDefault();
    };
    box.addEventListener('menu.itemSelect', keepMainMenuOpen, { once: true });

    const r = itemEl.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const baseOpts = {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX: cx,
      clientY: cy,
      button: 0,
      pointerType: 'mouse',
    };

    try {
      if (typeof itemEl.focus === 'function') {
        itemEl.focus({ preventScroll: true });
      }
      itemEl.dispatchEvent(new PointerEvent('pointermove', Object.assign({}, baseOpts, { buttons: 0 })));
      itemEl.dispatchEvent(new PointerEvent('pointerdown', Object.assign({}, baseOpts, { buttons: 1 })));
      itemEl.dispatchEvent(new MouseEvent('mousedown', Object.assign({}, baseOpts, { buttons: 1 })));
      itemEl.dispatchEvent(new PointerEvent('pointerup', Object.assign({}, baseOpts, { buttons: 0 })));
      itemEl.dispatchEvent(new MouseEvent('mouseup', Object.assign({}, baseOpts, { buttons: 0 })));
      itemEl.click();
    } catch {}

    // Close only the temporary effort submenu
    setTimeout(() => {
      try {
        for (const c of controllers) {
          c.close();
        }
        if (box.isConnected) {
          box.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: 'ArrowLeft',
              code: 'ArrowLeft',
              keyCode: 37,
              which: 37,
              bubbles: true,
              cancelable: true,
            })
          );
        }
      } catch {}
      setSilentSubmenuMode(false);
    }, 16);

    return { ok: true, availableLevels };
  }

  function dispatchCleanW3cHover(outerRow, triggerEl, relatedFromEl) {
    if (!triggerEl) return;
    const rect = triggerEl.getBoundingClientRect();
    const cx = rect.left + Math.min(rect.width * 0.35, 72);
    const cy = rect.top + rect.height * 0.5;

    // Collect ancestors from the open menu/submenu root DOWN to triggerEl so Radix MenuContent stays pointer-active
    const menuRoot =
      triggerEl.closest(
        '[role="menu"], [data-radix-menu-content], [data-radix-popper-content-wrapper], [data-ag-model-menu-surface="1"], [data-ag-model-menu="1"]'
      ) || outerRow;
    const chain = [];
    let cur = triggerEl;
    while (cur && cur !== document.body) {
      chain.unshift(cur);
      if (cur === menuRoot) break;
      cur = cur.parentElement;
    }

    const common = {
      view: window,
      clientX: cx,
      clientY: cy,
      screenX: cx,
      screenY: cy,
      button: 0,
      buttons: 0,
      relatedTarget: relatedFromEl || document.body,
    };

    try {
      for (const el of chain) {
        el.dispatchEvent(
          new PointerEvent('pointerenter', Object.assign({}, common, { bubbles: false, cancelable: false, pointerType: 'mouse' }))
        );
        el.dispatchEvent(
          new MouseEvent('mouseenter', Object.assign({}, common, { bubbles: false, cancelable: false }))
        );
      }
      // Single bubbling over + move ONLY on triggerEl (never on parent after child, so hover timer is never cancelled!)
      triggerEl.dispatchEvent(
        new PointerEvent('pointerover', Object.assign({}, common, { bubbles: true, cancelable: true, pointerType: 'mouse' }))
      );
      triggerEl.dispatchEvent(
        new MouseEvent('mouseover', Object.assign({}, common, { bubbles: true, cancelable: true }))
      );
      triggerEl.dispatchEvent(
        new PointerEvent('pointermove', Object.assign({}, common, { bubbles: true, cancelable: true, pointerType: 'mouse' }))
      );
      triggerEl.dispatchEvent(
        new MouseEvent('mousemove', Object.assign({}, common, { bubbles: true, cancelable: true }))
      );
    } catch {}
  }

  function getEffectiveEffortCacheKey(model, orchSubModel) {
    if (model && model.key === 'orchestrator' && orchSubModel) {
      return `orchestrator:${orchSubModel.key}`;
    }
    return model ? model.key : 'default';
  }

  function getExpectedEffortsForSelection(model, orchSubModel) {
    const cacheKey = getEffectiveEffortCacheKey(model, orchSubModel);
    if (discoveredModelEfforts[cacheKey]) {
      return discoveredModelEfforts[cacheKey];
    }
    if (model && model.key === 'orchestrator' && orchSubModel && orchSubModel.efforts) {
      return orchSubModel.efforts;
    }
    return (model && model.efforts) || ['Low', 'Medium', 'High'];
  }

  function applyEffortForActiveModel(targetEffort, cardEl, onAppliedLevels, onComplete) {
    let completeCalled = false;
    const fireComplete = () => {
      if (completeCalled) return;
      completeCalled = true;
      if (typeof onComplete === 'function') {
        try {
          onComplete();
        } catch {}
      }
    };
    const found = findOpenModelMenu();
    if (!found) {
      fireComplete();
      return;
    }
    const { menu, listParent, usageEl } = found;
    const { model, orchSubModel, activeRow, triggerEl, rows } = detectActiveModelInMenu(menu, listParent, usageEl);
    if (!activeRow || !triggerEl) {
      fireComplete();
      return;
    }

    const effectiveKey = getEffectiveEffortCacheKey(model, orchSubModel);
    const seq = ++effortApplySeq;
    const { controllers, rowFibers } = collectRowSubmenuControllers(triggerEl, listParent);

    // 0ms direct Fiber application via unwrapped setSelectedModel / orchestratorPick (never closes the Model menu!)
    const directRes = applyEffortDirectNoClose(menu, rowFibers, model, orchSubModel, targetEffort, cardEl, onAppliedLevels);
    if (directRes && directRes.ok) {
      effortApplyingUntil = Date.now() + 90;
      setSilentSubmenuMode(false);
      scheduleSyncModelEffortSlider();
      setTimeout(fireComplete, 16);
      return;
    }

    effortApplyingUntil = Date.now() + 750;
    setSilentSubmenuMode(true);
    let orchSubControllers = [];
    let orchSubRowFibers = [];
    let orchSubTriggered = false;
    let orchSubTriggerStep = 0;
    let orchSubTriggerCount = 0;

    const tryFinishWithSubmenu = () => {
      const orchPopups = findOrchestratorSubmodelPopups(menu, usageEl, rows);
      const allKnownRows = [
        ...rows,
        ...orchPopups.flatMap((op) => collectMenuModelRows(op, op, null, true)),
      ];
      const sub = findEffortSubmenu(usageEl, allKnownRows);
      if (!sub) return false;
      if (sub.availableLevels && sub.availableLevels.length >= 2) {
        discoveredModelEfforts[effectiveKey] = sub.availableLevels;
        if (typeof onAppliedLevels === 'function') onAppliedLevels(sub.availableLevels);
      }
      const res = clickSubmenuEffortOption(sub, targetEffort, [...orchSubControllers, ...controllers]);
      if (res) {
        effortApplyingUntil = Date.now() + 90;
        setTimeout(fireComplete, 20);
        return true;
      }
      return false;
    };

    const tryTriggerOrchestratorActiveSubmodel = (currentStep) => {
      if (model.key !== 'orchestrator') return;
      if (orchSubTriggerCount >= 2) return;
      if (orchSubTriggerCount === 1 && currentStep < orchSubTriggerStep + 6) return;
      const orchPopups = findOrchestratorSubmodelPopups(menu, usageEl, rows);
      if (orchPopups.length === 0) return;
      const orchBox = orchPopups[0];
      const boxRect = orchBox.getBoundingClientRect();
      if (boxRect.width === 0 || boxRect.height === 0) return;
      orchBox.setAttribute('data-ag-silent-submenu', '1');
      const subDetected = detectActiveModelInMenu(orchBox, orchBox, null, true);
      if (!subDetected.rows || subDetected.rows.length === 0) return;

      let targetSub = orchSubModel
        ? subDetected.rows.find((sr) => sr.model.key === orchSubModel.key)
        : null;

      if (!targetSub) {
        const orchLabelRaw = (activeRow.textContent || '').toLowerCase();
        const orchCustom = (customModelNames.orchestrator || '').trim().toLowerCase();
        let stripped = orchLabelRaw.replace(/^orchestrator\s*/i, '');
        if (orchCustom && stripped.startsWith(orchCustom)) {
          stripped = stripped.slice(orchCustom.length).trim();
        }
        stripped = stripped.replace(/\bnew\b/gi, '').replace(/…|\.\.\./g, '').trim();
        const prefix = stripped.slice(0, 12).trim();

        targetSub = subDetected.rows.find((sr) => {
          if (!prefix || prefix.length < 3) return false;
          const cLow = (customModelNames[sr.model.key] || '').trim().toLowerCase();
          const oLow = sr.model.original.toLowerCase();
          return (cLow && cLow.startsWith(prefix)) || oLow.startsWith(prefix);
        });
      }
      if (!targetSub) {
        targetSub = subDetected.rows.find((sr) => sr.model.key === subDetected.model.key) || subDetected.rows[0];
      }

      if (targetSub && targetSub.outerRow) {
        orchSubTriggered = true;
        orchSubTriggerStep = currentStep;
        orchSubTriggerCount++;
        const subTrig = targetSub.triggerEl || targetSub.outerRow;
        const collected = collectRowSubmenuControllers(subTrig, orchBox);
        orchSubControllers = collected.controllers;
        orchSubRowFibers = collected.rowFibers;
        for (const c of orchSubControllers) {
          try {
            if (!c.isOpen()) c.open();
          } catch {}
        }
        try {
          if (typeof subTrig.focus === 'function') subTrig.focus({ preventScroll: true });
          subTrig.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: 'ArrowRight',
              code: 'ArrowRight',
              keyCode: 39,
              which: 39,
              bubbles: true,
              cancelable: true,
            })
          );
        } catch {}
        dispatchCleanW3cHover(targetSub.outerRow, subTrig, orchBox);
        if (orchSubTriggerCount === 2) {
          const sRect = targetSub.outerRow.getBoundingClientRect();
          const sBtns = targetSub.outerRow.querySelectorAll('button');
          for (const b of sBtns) {
            const br = b.getBoundingClientRect();
            if (br.width > 0 && br.width <= 44 && br.left >= sRect.right - 46) {
              try {
                dispatchCleanW3cHover(b, b, orchBox);
                b.click();
              } catch {}
              break;
            }
          }
        }
      }
    };

    if (tryFinishWithSubmenu()) return;

    // Step 1 (0ms): Fire controller open + ArrowRight + clean W3C hover immediately!
    for (const c of controllers) {
      try {
        if (!c.isOpen()) c.open();
      } catch {}
    }
    try {
      if (typeof triggerEl.focus === 'function') {
        triggerEl.focus({ preventScroll: true });
      }
      triggerEl.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          code: 'ArrowRight',
          keyCode: 39,
          which: 39,
          bubbles: true,
          cancelable: true,
        })
      );
    } catch {}
    dispatchCleanW3cHover(activeRow, triggerEl, cardEl);

    let step = 0;
    const poll = () => {
      if (seq !== effortApplySeq) return;
      step++;

      if (tryFinishWithSubmenu()) return;
      tryTriggerOrchestratorActiveSubmodel(step);

      // Step 2 (~55ms): Early retry with ArrowRight + right-edge chevron button if submenu still not open
      if (step === 5 && !orchSubTriggered) {
        try {
          for (const c of controllers) {
            if (!c.isOpen()) c.open();
          }
          if (typeof triggerEl.focus === 'function') {
            triggerEl.focus({ preventScroll: true });
          }
          triggerEl.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: 'ArrowRight',
              code: 'ArrowRight',
              keyCode: 39,
              which: 39,
              bubbles: true,
              cancelable: true,
            })
          );
          dispatchCleanW3cHover(activeRow, triggerEl, cardEl);
        } catch {}
        const rowRect = activeRow.getBoundingClientRect();
        const btns = activeRow.querySelectorAll('button');
        for (const b of btns) {
          const br = b.getBoundingClientRect();
          if (br.width > 0 && br.width <= 44 && br.left >= rowRect.right - 46) {
            try {
              dispatchCleanW3cHover(b, b, cardEl);
              b.click();
            } catch {}
            break;
          }
        }
      }

      // Step 3: Final fallback via direct React Fiber effort item / setter props (including Orchestrator sub-row fibers!)
      const maxSteps = orchSubTriggered ? orchSubTriggerStep + 22 : 24;
      if (step >= maxSteps) {
        try {
          tryApplyEffortViaReactFiberFallback([...orchSubRowFibers, ...rowFibers], menu, targetEffort);
        } catch {}
        setSilentSubmenuMode(false);
        effortApplyingUntil = Date.now() + 80;
        fireComplete();
        return;
      }

      setTimeout(poll, 10);
    };

    requestAnimationFrame(() => {
      if (seq !== effortApplySeq) return;
      if (tryFinishWithSubmenu()) return;
      tryTriggerOrchestratorActiveSubmodel(0);
      setTimeout(poll, 10);
    });
  }

  let lastAppliedUiFont = '';
  let lastAppliedThemeMode = '';
  let lastAppliedAccent = '';
  let lastThemeSignature = '';
  let ignoreThemeAttrUntil = 0;
  let cachedNativeSurfaceBg = '';
  let cachedNativePopupBg = '';
  let cachedNativePopupBorder = '';
  let cachedNativePopupShadow = '';
  let cachedNativeCardBg = '';
  let cachedNativeCardBorder = '';
  let cachedNativeCtrlBg = '';
  let cachedNativeCtrlBorder = '';
  let cachedNativeAccent = '';

  function parseColorRgba(raw) {
    if (!raw || typeof raw !== 'string') return null;
    const s = raw.trim();
    if (!s || s === 'transparent' || s === 'none' || s === 'inherit') return null;
    if (s.startsWith('#')) {
      let h = s.slice(1);
      if (h.length === 3 || h.length === 4) {
        h = h.split('').map((c) => c + c).join('');
      }
      if (h.length === 6 || h.length === 8) {
        const n = parseInt(h.slice(0, 6), 16);
        const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
        if (!Number.isNaN(n)) {
          return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a };
        }
      }
      return null;
    }
    const m = s.match(/^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*([0-9.]+))?\s*\)$/i);
    if (m) {
      return {
        r: Math.round(Number(m[1])),
        g: Math.round(Number(m[2])),
        b: Math.round(Number(m[3])),
        a: m[4] !== undefined ? parseFloat(m[4]) : 1,
      };
    }
    const m2 = s.match(/^rgba?\(\s*([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s*(?:\/\s*([0-9.]+%?))?\s*\)$/i);
    if (m2) {
      let a = 1;
      if (m2[4]) a = m2[4].endsWith('%') ? parseFloat(m2[4]) / 100 : parseFloat(m2[4]);
      return {
        r: Math.round(Number(m2[1])),
        g: Math.round(Number(m2[2])),
        b: Math.round(Number(m2[3])),
        a,
      };
    }
    return null;
  }

  function parseRgbLuminance(bg) {
    const c = parseColorRgba(bg);
    if (!c || c.a <= 0.15) return null;
    return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
  }

  function toCssRgb(c) {
    return `rgb(${c.r}, ${c.g}, ${c.b})`;
  }

  function isOpaqueVisibleColor(raw) {
    const c = parseColorRgba(raw);
    return Boolean(c && c.a > 0.15);
  }

  function isSolidSurfaceColor(raw) {
    const c = parseColorRgba(raw);
    return Boolean(c && c.a >= 0.85);
  }

  function hasSubtleColor(raw) {
    const c = parseColorRgba(raw);
    return Boolean(c && c.a > 0.004);
  }

  function isAccentCandidateColor(raw) {
    const c = parseColorRgba(raw);
    if (!c || c.a < 0.45) return false;
    const max = Math.max(c.r, c.g, c.b);
    const min = Math.min(c.r, c.g, c.b);
    return max - min >= 24 && max >= 70;
  }

  let cachedNativeCardDivider = '';

  function findVisiblePanelSurfaceBg() {
    const dialog = findOpenSettingsDialog();
    const candidates = [];
    if (dialog && dialog.isConnected && !isInsideOurUi(dialog)) {
      const innerPanels = [];
      for (const ch of dialog.querySelectorAll('div, section, main')) {
        if (isInsideOurUi(ch)) continue;
        const r = ch.getBoundingClientRect();
        if (r.width >= 260 && r.height >= 180) {
          innerPanels.push(ch);
          if (innerPanels.length >= 12) break;
        }
      }
      // Prefer the dialog's inner content surface over the outer dialog wrapper/backdrop
      candidates.push(...innerPanels.reverse(), dialog);
    }
    candidates.push(
      document.querySelector('[data-ag-model-menu-surface="1"]'),
      document.querySelector('main'),
      document.querySelector('aside'),
      document.querySelector('#root > div'),
      document.getElementById('root'),
      document.body,
      document.documentElement
    );
    for (const el of candidates) {
      if (!el || !el.isConnected || isInsideOurUi(el)) continue;
      if (el !== document.body && el !== document.documentElement) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
      }
      const bg = getComputedStyle(el).backgroundColor;
      if (isSolidSurfaceColor(bg)) {
        return toCssRgb(parseColorRgba(bg));
      }
    }
    for (const el of candidates) {
      if (!el || !el.isConnected || isInsideOurUi(el)) continue;
      if (el !== document.body && el !== document.documentElement) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
      }
      const bg = getComputedStyle(el).backgroundColor;
      if (isOpaqueVisibleColor(bg)) {
        return toCssRgb(parseColorRgba(bg));
      }
    }
    return '';
  }

  function detectAntigravityLightTheme() {
    const bg = findVisiblePanelSurfaceBg();
    const lum = bg ? parseRgbLuminance(bg) : null;
    if (lum !== null) {
      return lum > 0.55 ? 'light' : 'dark';
    }
    if (document.documentElement.classList.contains('light')) return 'light';
    const fgLum = parseRgbLuminance(getComputedStyle(document.body).color);
    if (fgLum !== null && fgLum < 0.45) return 'light';
    return 'dark';
  }

  function detectAntigravityAccentColor() {
    const cssTargets = [document.documentElement, document.body, document.getElementById('root')].filter(Boolean);
    const varNames = [
      '--accent',
      '--primary',
      '--color-accent',
      '--color-primary',
      '--agy-accent',
      '--brand',
      '--vscode-button-background',
      '--vscode-focusBorder',
      '--vscode-textLink-foreground',
      '--ring',
    ];
    for (const tgt of cssTargets) {
      const cs = getComputedStyle(tgt);
      for (const vn of varNames) {
        const val = cs.getPropertyValue(vn).trim();
        if (isAccentCandidateColor(val)) {
          cachedNativeAccent = val;
          return val;
        }
      }
    }

    // Check Settings -> Appearance "Accent" row (swatch or #HEX text)
    const accentRowKeywords = new Set(['accent', 'акцент']);
    for (const el of document.querySelectorAll('div, span, label, p')) {
      if (isInsideOurUi(el) || el.children.length > 0) continue;
      const orig = (getElOrigText(el) || el.textContent || '').trim().toLowerCase();
      if (!accentRowKeywords.has(orig)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      let row = el.parentElement;
      for (let d = 0; d < 4 && row && row !== document.body; d++) {
        const txt = row.textContent || '';
        const hexM = txt.match(/#[0-9a-fA-F]{6}\b/);
        if (hexM && isAccentCandidateColor(hexM[0])) {
          cachedNativeAccent = hexM[0];
          return hexM[0];
        }
        for (const sw of row.querySelectorAll('div, span, button')) {
          if (isInsideOurUi(sw)) continue;
          const sr = sw.getBoundingClientRect();
          if (sr.width >= 10 && sr.width <= 38 && sr.height >= 10 && sr.height <= 38) {
            const bg = getComputedStyle(sw).backgroundColor;
            if (isAccentCandidateColor(bg)) {
              cachedNativeAccent = bg;
              return bg;
            }
          }
        }
        if (txt.length > 60) break;
        row = row.parentElement;
      }
    }

    // Check active switches & colored buttons (e.g. composer send button / active toggle)
    for (const sw of document.querySelectorAll('[role="switch"][aria-checked="true"], [aria-checked="true"]')) {
      if (isInsideOurUi(sw)) continue;
      const bg = getComputedStyle(sw).backgroundColor;
      if (isAccentCandidateColor(bg)) {
        cachedNativeAccent = bg;
        return bg;
      }
    }

    const btns = document.querySelectorAll('button');
    for (const b of btns) {
      if (isInsideOurUi(b)) continue;
      const br = b.getBoundingClientRect();
      if (br.width === 0 || br.height === 0) continue;
      const bg = getComputedStyle(b).backgroundColor;
      if (isAccentCandidateColor(bg)) {
        cachedNativeAccent = bg;
        return bg;
      }
    }
    return cachedNativeAccent || '';
  }

  function detectAntigravityLivePalette(mode) {
    const isLight = mode === 'light';
    let surfaceBg = findVisiblePanelSurfaceBg();
    if (!surfaceBg) surfaceBg = isLight ? '#ffffff' : '#1b1b1b';

    // Reset cached popup/card/ctrl samples whenever surface background changes (theme preset switched!)
    if (surfaceBg !== cachedNativeSurfaceBg) {
      cachedNativeSurfaceBg = surfaceBg;
      cachedNativePopupBg = '';
      cachedNativePopupBorder = '';
      cachedNativePopupShadow = '';
      cachedNativeCardBg = '';
      cachedNativeCardBorder = '';
      cachedNativeCardDivider = '';
      cachedNativeCtrlBg = '';
      cachedNativeCtrlBorder = '';
      cachedNativeAccent = '';
    }

    // Sample native text colors (heading + standard label)
    let fgBase = '';
    let fgHeading = '';
    const appCardInfo = findAppearanceCardForLanguage();
    if (appCardInfo && appCardInfo.afterRow) {
      const lblNode = appCardInfo.afterRow.querySelector('span, label, div, p') || appCardInfo.afterRow;
      const c = getComputedStyle(lblNode).color;
      if (isOpaqueVisibleColor(c)) fgBase = toCssRgb(parseColorRgba(c));
    }
    if (!fgBase) {
      for (const el of [
        findOpenSettingsDialog(),
        document.querySelector('main'),
        document.querySelector('#root > div'),
        document.body,
      ]) {
        if (!el || isInsideOurUi(el)) continue;
        const c = getComputedStyle(el).color;
        if (isOpaqueVisibleColor(c)) {
          fgBase = toCssRgb(parseColorRgba(c));
          break;
        }
      }
    }
    if (!fgBase) fgBase = isLight ? '#18181b' : '#e4e4e7';

    for (const h of document.querySelectorAll('h1, h2, h3, h4')) {
      if (isInsideOurUi(h)) continue;
      const r = h.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const c = getComputedStyle(h).color;
      if (isOpaqueVisibleColor(c)) {
        fgHeading = toCssRgb(parseColorRgba(c));
        break;
      }
    }
    if (!fgHeading) fgHeading = fgBase;

    // Sample native Settings card, row divider & dropdown trigger (fallback to any visible Settings card when not on Appearance tab!)
    let sampleCard = appCardInfo && appCardInfo.card ? appCardInfo.card : null;
    let sampleRow = appCardInfo && appCardInfo.afterRow ? appCardInfo.afterRow : null;
    if (!sampleCard) {
      const dlg = findOpenSettingsDialog();
      if (dlg && !isInsideOurUi(dlg)) {
        const nativeCard = Array.from(dlg.querySelectorAll('.agy-card')).find((c) => !isInsideOurUi(c));
        if (nativeCard) {
          sampleCard = nativeCard;
          sampleRow = nativeCard.children[1] || nativeCard.children[0] || null;
        }
      }
    }
    if (sampleCard) {
      const ccs = getComputedStyle(sampleCard);
      cachedNativeCardBg = hasSubtleColor(ccs.backgroundColor) ? ccs.backgroundColor : 'transparent';
      if (parseFloat(ccs.borderTopWidth || '0') > 0 && hasSubtleColor(ccs.borderTopColor)) {
        cachedNativeCardBorder = ccs.borderTopColor;
      } else if (parseFloat(ccs.borderBottomWidth || '0') > 0 && hasSubtleColor(ccs.borderBottomColor)) {
        cachedNativeCardBorder = ccs.borderBottomColor;
      }
      if (sampleRow) {
        const rcs = getComputedStyle(sampleRow);
        if (parseFloat(rcs.borderTopWidth || '0') > 0 && hasSubtleColor(rcs.borderTopColor)) {
          cachedNativeCardDivider = rcs.borderTopColor;
        } else if (parseFloat(rcs.borderBottomWidth || '0') > 0 && hasSubtleColor(rcs.borderBottomColor)) {
          cachedNativeCardDivider = rcs.borderBottomColor;
        }
      }
      const trigBtn =
        sampleCard.querySelector('button[aria-haspopup], [role="combobox"], select') ||
        Array.from(sampleCard.querySelectorAll('button')).find((b) => b.querySelector('svg'));
      if (trigBtn && !isInsideOurUi(trigBtn)) {
        const tcs = getComputedStyle(trigBtn);
        cachedNativeCtrlBg = hasSubtleColor(tcs.backgroundColor) ? tcs.backgroundColor : '';
        if (parseFloat(tcs.borderTopWidth || '0') > 0 && hasSubtleColor(tcs.borderTopColor)) {
          cachedNativeCtrlBorder = tcs.borderTopColor;
        }
      }
    }

    // Sample any currently open native popup / dropdown / menu surface
    const popupCandidates = [
      ...document.querySelectorAll(
        '[data-radix-menu-content], [data-radix-select-content], [role="listbox"], [role="menu"], [data-ag-model-menu-surface="1"]'
      ),
      ...document.querySelectorAll('[data-radix-popper-content-wrapper] > *, [data-radix-popper-content-wrapper] > * > *'),
    ];
    for (const pop of popupCandidates) {
      if (isInsideOurUi(pop)) continue;
      if (pop.getAttribute('data-state') === 'closed') continue;
      const pr = pop.getBoundingClientRect();
      if (pr.width < 80 || pr.height < 40) continue;
      const pcs = getComputedStyle(pop);
      if (isSolidSurfaceColor(pcs.backgroundColor)) {
        cachedNativePopupBg = toCssRgb(parseColorRgba(pcs.backgroundColor));
        if (parseFloat(pcs.borderTopWidth || '0') > 0 && hasSubtleColor(pcs.borderTopColor)) {
          cachedNativePopupBorder = pcs.borderTopColor;
        }
        if (pcs.boxShadow && pcs.boxShadow !== 'none') {
          cachedNativePopupShadow = pcs.boxShadow;
        }
        break;
      }
    }

    const popupBg =
      cachedNativePopupBg ||
      (isLight
        ? `color-mix(in srgb, ${surfaceBg} 97%, #ffffff)`
        : `color-mix(in srgb, ${surfaceBg} 96%, ${fgBase})`);
    const popupBorder =
      cachedNativePopupBorder ||
      cachedNativeCardBorder ||
      `color-mix(in srgb, ${fgBase} 15%, ${surfaceBg})`;

    return {
      surfaceBg,
      popupBg,
      popupBorder,
      popupShadow: cachedNativePopupShadow,
      fgBase,
      fgHeading,
      cardBg: cachedNativeCardBg,
      cardBorder: cachedNativeCardBorder,
      cardDivider: cachedNativeCardDivider,
      ctrlBg: cachedNativeCtrlBg,
      ctrlBorder: cachedNativeCtrlBorder,
    };
  }

  function syncCustomUiThemeMode() {
    try {
      const mode = detectAntigravityLightTheme();
      if (mode !== lastAppliedThemeMode) {
        lastAppliedThemeMode = mode;
        ignoreThemeAttrUntil = Date.now() + 25;
        document.documentElement.setAttribute('data-ag-theme', mode);
      }

      const accent = detectAntigravityAccentColor();
      const pal = detectAntigravityLivePalette(mode);
      const isLight = mode === 'light';

      let accentContrast = isLight ? '#ffffff' : '#111113';
      if (accent) {
        const acLum = parseRgbLuminance(accent);
        if (acLum !== null) {
          accentContrast = acLum > 0.56 ? '#111113' : '#ffffff';
        }
      }

      const themeVars = {
        '--ag-t-text-strong': pal.fgHeading,
        '--ag-t-text': pal.fgBase,
        '--ag-t-text-body': `color-mix(in srgb, ${pal.fgBase} 92%, ${pal.surfaceBg})`,
        '--ag-t-text-secondary': `color-mix(in srgb, ${pal.fgBase} 82%, ${pal.surfaceBg})`,
        '--ag-t-text-muted': `color-mix(in srgb, ${pal.fgBase} 68%, ${pal.surfaceBg})`,
        '--ag-t-text-dim': `color-mix(in srgb, ${pal.fgBase} 54%, ${pal.surfaceBg})`,
        '--ag-t-text-placeholder': `color-mix(in srgb, ${pal.fgBase} 40%, ${pal.surfaceBg})`,
        '--ag-t-surface': pal.popupBg,
        '--ag-t-popup-bg': pal.popupBg,
        '--ag-t-popup-border': pal.popupBorder,
        '--ag-t-tooltip-bg': pal.popupBg,
        '--ag-t-tooltip-border': pal.popupBorder,
        '--ag-t-tooltip-text': `color-mix(in srgb, ${pal.fgBase} 80%, ${pal.surfaceBg})`,
        '--ag-t-select-bg': pal.popupBg,
        '--ag-t-card-bg': pal.cardBg || 'transparent',
        '--ag-t-editor-bg': `color-mix(in srgb, ${pal.fgBase} 3%, transparent)`,
        '--ag-t-border': pal.cardBorder || `color-mix(in srgb, ${pal.fgBase} 13%, ${pal.surfaceBg})`,
        '--ag-t-border-subtle': pal.cardDivider || `color-mix(in srgb, ${pal.fgBase} 8%, ${pal.surfaceBg})`,
        '--ag-t-border-input': pal.ctrlBorder || `color-mix(in srgb, ${pal.fgBase} 16%, ${pal.surfaceBg})`,
        '--ag-t-border-hover': accent
          ? `color-mix(in srgb, ${accent} 48%, ${pal.surfaceBg})`
          : `color-mix(in srgb, ${pal.fgBase} 28%, ${pal.surfaceBg})`,
        '--ag-t-border-focus': accent
          ? `color-mix(in srgb, ${accent} 76%, ${pal.surfaceBg})`
          : `color-mix(in srgb, ${pal.fgBase} 38%, ${pal.surfaceBg})`,
        '--ag-t-ctrl-bg': pal.ctrlBg || `color-mix(in srgb, ${pal.fgBase} 5%, transparent)`,
        '--ag-t-ctrl-bg-soft': `color-mix(in srgb, ${pal.fgBase} 3.5%, transparent)`,
        '--ag-t-ctrl-hover': `color-mix(in srgb, ${pal.fgBase} 9%, transparent)`,
        '--ag-t-ctrl-hover-strong': `color-mix(in srgb, ${pal.fgBase} 14%, transparent)`,
        '--ag-t-row-hover': `color-mix(in srgb, ${pal.fgBase} 8%, transparent)`,
        '--ag-t-toggle-off': `color-mix(in srgb, ${pal.fgBase} 18%, ${pal.surfaceBg})`,
        '--ag-t-ef-track-bg': `color-mix(in srgb, ${pal.fgBase} 9%, ${pal.surfaceBg})`,
        '--ag-t-ef-dot': `color-mix(in srgb, ${pal.fgBase} 34%, ${pal.surfaceBg})`,
        '--ag-t-ef-fill-bottom-mix': pal.surfaceBg,
        '--ag-t-badge-bg': `color-mix(in srgb, ${pal.fgBase} 7%, ${pal.surfaceBg})`,
        '--ag-t-badge-bg-active': `color-mix(in srgb, ${pal.fgBase} 10%, ${pal.surfaceBg})`,
        '--ag-t-badge-svg': `color-mix(in srgb, ${pal.fgBase} 52%, ${pal.surfaceBg})`,
        '--ag-t-badge-svg-active': `color-mix(in srgb, ${pal.fgBase} 72%, ${pal.surfaceBg})`,
        '--ag-t-info-svg': `color-mix(in srgb, ${pal.fgBase} 50%, ${pal.surfaceBg})`,
        '--ag-t-info-svg-active': `color-mix(in srgb, ${pal.fgBase} 75%, ${pal.surfaceBg})`,
      };
      if (pal.popupShadow) {
        themeVars['--ag-t-popup-shadow'] = pal.popupShadow;
      }
      if (accent) {
        themeVars['--ag-t-accent'] = accent;
        themeVars['--ag-t-accent-contrast'] = accentContrast;
        lastAppliedAccent = accent;
      }

      const sig = JSON.stringify(themeVars);
      if (sig !== lastThemeSignature) {
        lastThemeSignature = sig;
        ignoreThemeAttrUntil = Date.now() + 25;
        const rootStyle = document.documentElement.style;
        for (const [k, v] of Object.entries(themeVars)) {
          rootStyle.setProperty(k, v);
        }
      }
      return mode;
    } catch (err) {
      try {
        console.error('[AG Theme] syncCustomUiThemeMode error:', err);
      } catch {}
      return lastAppliedThemeMode || 'dark';
    }
  }

  function detectAntigravityActiveFont() {
    const readCleanFont = (el, requireVisible = true) => {
      if (!el || el.nodeType !== 1 || !el.isConnected) return '';
      if (isInsideOurUi(el)) return '';
      if (el.closest && el.closest('code, pre, kbd, samp')) return '';
      if (requireVisible && el !== document.documentElement && el !== document.body) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return '';
      }
      const ff = getComputedStyle(el).fontFamily;
      return ff && ff.trim() ? ff.trim() : '';
    };

    // 1. Sample native sibling label/heading inside Settings → Appearance next to our injected controls
    const settingsAnchor =
      document.getElementById('ag-appearance-language-row') ||
      document.getElementById('ag-appearance-language-card') ||
      document.getElementById('ag-appearance-model-names');
    if (settingsAnchor && settingsAnchor.parentElement) {
      for (const ch of settingsAnchor.parentElement.children) {
        if (isInsideOurUi(ch)) continue;
        const textCand = ch.querySelector('h1, h2, h3, label, span, p') || ch;
        const ff = readCleanFont(textCand, true);
        if (ff) return ff;
      }
    }

    // 2. Sample native model row inside the currently open Model menu
    const openInfo = findOpenModelMenu();
    if (openInfo && openInfo.menu) {
      const mText = openInfo.menu.querySelector('span, div');
      if (mText) {
        const ff = readCleanFont(mText, true);
        if (ff) return ff;
      }
    }

    // 3. Sample visible native UI text in dialog / sidebar / main chrome (excluding code/editable areas)
    const scopes = document.querySelectorAll('[role="dialog"], aside, nav, main');
    for (const scope of scopes) {
      if (isInsideOurUi(scope)) continue;
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, null);
      let tn;
      let checked = 0;
      while ((tn = walker.nextNode()) && checked < 40) {
        checked++;
        if (!tn.nodeValue || !tn.nodeValue.trim()) continue;
        const p = tn.parentElement;
        if (!p || p.closest('code, pre, kbd, samp, [contenteditable]:not([contenteditable="false"]), textarea, input')) continue;
        const ff = readCleanFont(p, true);
        if (ff) return ff;
      }
    }

    // 4. Fallback to root app containers & body/html
    for (const cand of [
      document.querySelector('#root > div'),
      document.getElementById('root'),
      document.body,
      document.documentElement,
    ]) {
      const ff = readCleanFont(cand, false);
      if (ff) return ff;
    }
    return 'inherit';
  }

  function syncCustomUiFont() {
    syncCustomUiThemeMode();
    if (customFontId && customFontId !== 'default') {
      const fontDef = CUSTOM_FONTS.find((f) => f.id === customFontId);
      const stack = getCustomFontStack(fontDef);
      if (stack) {
        if (!document.getElementById('ag-custom-global-font-style')) {
          applyCustomFont();
        }
        if (stack !== lastAppliedUiFont) {
          lastAppliedUiFont = stack;
          document.documentElement.style.setProperty('--ag-ui-font', stack);
        }
        return stack;
      }
    }
    const nextFont = detectAntigravityActiveFont();
    if (nextFont && nextFont !== 'inherit' && nextFont !== lastAppliedUiFont) {
      lastAppliedUiFont = nextFont;
      document.documentElement.style.setProperty('--ag-ui-font', nextFont);
    }
    return lastAppliedUiFont || nextFont || 'inherit';
  }

  function resolveAntigravityThemeTokens() {
    const fontFamily = syncCustomUiFont();
    const accent = detectAntigravityAccentColor();
    return { accent: accent || '#436AF7', fontFamily };
  }

  function findStyledMenuSurface(menu, usageEl) {
    if (!menu) return null;
    const isNonTransparent = (bg) => {
      if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') return false;
      if (/\/\s*0(?:\.0+)?\s*\)$/.test(bg)) return false;
      const m = bg.match(/^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9.]+)\s*\)$/);
      if (m && parseFloat(m[1]) < 0.05) return false;
      return true;
    };

    // 1. Check menu itself and its ancestors up to the popper wrapper (where Radix/Tailwind sets bg-popover & border)
    const ancestors = [];
    let anc = menu;
    for (let i = 0; i < 6 && anc && anc !== document.body && anc !== document.documentElement; i++) {
      const r = anc.getBoundingClientRect();
      if (r.width > 560 || r.height > 720) break;
      ancestors.push(anc);
      if (anc.hasAttribute('data-radix-popper-content-wrapper')) break;
      anc = anc.parentElement;
    }

    // 2. Also check direct inner styled containers holding both primary models and usageEl
    const descendants = Array.from(menu.querySelectorAll('[data-radix-menu-content], [role="menu"], div')).filter(
      (el) => !isInsideOurUi(el) && (!usageEl || el.contains(usageEl)) && containerHasPrimaryCatalogModels(el)
    );

    const candidates = [...ancestors, ...descendants];
    for (const el of candidates) {
      if (isInsideOurUi(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 150 || r.height < 100 || r.width > 560) continue;
      const cs = getComputedStyle(el);
      if (isNonTransparent(cs.backgroundColor) || (cs.backgroundImage && cs.backgroundImage !== 'none')) {
        return el;
      }
    }
    return menu;
  }

  function syncEffortCardAppearanceAndPosition(card, surface) {
    if (!card || !surface) return;
    const sr = surface.getBoundingClientRect();
    if (sr.width === 0 || sr.height === 0) return;

    try {
      const cs = getComputedStyle(surface);
      if (cs.position === 'static') {
        surface.style.position = 'relative';
      }
      if (
        cs.backgroundColor &&
        cs.backgroundColor !== 'transparent' &&
        cs.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
        !/\/\s*0(?:\.0+)?\s*\)$/.test(cs.backgroundColor)
      ) {
        card.style.backgroundColor = cs.backgroundColor;
      }
      if (cs.backgroundImage && cs.backgroundImage !== 'none') {
        card.style.backgroundImage = cs.backgroundImage;
      }
      if (cs.borderTopColor && parseFloat(cs.borderTopWidth || '0') > 0) {
        card.style.borderColor = cs.borderTopColor;
        card.style.borderWidth = cs.borderTopWidth;
        card.style.borderStyle = cs.borderTopStyle || 'solid';
      } else {
        card.style.removeProperty('border-color');
        card.style.removeProperty('border-width');
        card.style.removeProperty('border-style');
      }
      if (cs.borderRadius && parseFloat(cs.borderRadius) > 0) {
        card.style.borderRadius = cs.borderRadius;
      }
      if (cs.backdropFilter && cs.backdropFilter !== 'none') {
        card.style.backdropFilter = cs.backdropFilter;
      }
    } catch {}

    const cardW = card.offsetWidth || 172;
    const cardH = card.offsetHeight || 236;

    // Place directly to the LEFT of the Model menu (fallback to right only if clipped by left window edge)
    if (sr.left >= cardW + 12) {
      card.style.right = 'calc(100% + 8px)';
      card.style.left = 'auto';
    } else {
      card.style.left = 'calc(100% + 8px)';
      card.style.right = 'auto';
    }

    let topOffset = 0;
    if (sr.top + cardH > window.innerHeight - 8) {
      topOffset = Math.max(8 - sr.top, window.innerHeight - 8 - (sr.top + cardH));
    }
    card.style.top = `${Math.round(topOffset)}px`;
  }

  function buildEffortCard(menu, model, initialEffort, orchSubModel = null) {
    const effectiveKey = getEffectiveEffortCacheKey(model, orchSubModel);
    const efforts = getExpectedEffortsForSelection(model, orchSubModel);
    let currentIdx = efforts.findIndex((e) => e.toLowerCase() === initialEffort.toLowerCase());
    if (currentIdx < 0) currentIdx = Math.min(1, efforts.length - 1);

    const displayName = (customModelNames[model.key] || '').trim() || model.original;
    const { accent, fontFamily } = resolveAntigravityThemeTokens();

    const card = document.createElement('div');
    card.id = 'ag-effort-card';
    card.dataset.modelKey = effectiveKey;
    card.dataset.effortKey = efforts.join(',');
    card.dataset.effortCount = String(efforts.length);
    card.style.setProperty('--ag-live-accent', accent);
    card.style.fontFamily = fontFamily;

    card.innerHTML = `
      <div class="ag-ef-top">
        <div class="ag-ef-title-wrap">
          <span class="ag-ef-title">${tUi('Effort')}</span>
        </div>
        <button type="button" class="ag-ef-reset" tabindex="-1" title="${tUi('Reset')}">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
            <path d="M3 3v5h5"/>
          </svg>
        </button>
      </div>
      <div class="ag-ef-model-wrap">
        <span class="ag-ef-model" title="${displayName}">${displayName}</span>
      </div>
      <div class="ag-ef-divider"></div>
      <div class="ag-ef-vbody">
        <div class="ag-ef-vtrack">
          <div class="ag-ef-vfill"></div>
          <div class="ag-ef-vthumb"></div>
        </div>
        <div class="ag-ef-vlabels"></div>
      </div>
    `;

    const modelEl = card.querySelector('.ag-ef-model');
    const bodyEl = card.querySelector('.ag-ef-vbody');
    const trackEl = card.querySelector('.ag-ef-vtrack');
    const fillEl = card.querySelector('.ag-ef-vfill');
    const thumbEl = card.querySelector('.ag-ef-vthumb');
    const resetBtn = card.querySelector('.ag-ef-reset');
    const labelsEl = card.querySelector('.ag-ef-vlabels');

    const count = efforts.length;
    const ROW_H = 34;
    const TRACK_R = 12;
    const totalH = count * ROW_H;
    const trackH = totalH - 10; // matches margin: 5px 0 on .ag-ef-vtrack so top & bottom stops are concentric with 12px caps
    bodyEl.style.height = `${totalH}px`;

    // Bottom = index 0 (Low), Top = index count - 1 (High / Extra High)
    const getBottomPx = (idx) => TRACK_R + idx * ROW_H;

    const dots = [];
    const labelEls = new Array(count);

    // Create dots along track (indexed 0 = bottom -> count-1 = top)
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('span');
      dot.className = 'ag-ef-vdot';
      dot.style.bottom = `${getBottomPx(i)}px`;
      trackEl.appendChild(dot);
      dots.push(dot);
    }

    // Create pure non-button text labels from TOP (count-1) down to BOTTOM (0)
    for (let i = count - 1; i >= 0; i--) {
      const rowWrap = document.createElement('div');
      rowWrap.className = 'ag-ef-vlabel-row';
      const lbl = document.createElement('span');
      lbl.className = 'ag-ef-vlabel';
      lbl.textContent = tUi(
        efforts[i] === 'Extra High' ? 'Extra' : efforts[i] === 'Minimal' ? 'Min' : efforts[i]
      );
      rowWrap.appendChild(lbl);
      labelsEl.appendChild(rowWrap);
      labelEls[i] = lbl;
    }

    const renderSliderAt = (idx, exactRatio = null) => {
      const minPx = getBottomPx(0);
      const maxPx = getBottomPx(count - 1);
      const bottomPx =
        exactRatio !== null ? minPx + exactRatio * (maxPx - minPx) : getBottomPx(idx);
      const color =
        exactRatio !== null ? interpolateEffortColor(efforts, exactRatio) : getEffortLevelColor(efforts[idx]);
      card.style.setProperty('--ag-ef-color', color);
      thumbEl.style.bottom = `${bottomPx}px`;
      fillEl.style.height = `${Math.min(trackH, bottomPx + TRACK_R)}px`;
      dots.forEach((d, i) => d.classList.toggle('ag-dot-active', i <= idx));
      labelEls.forEach((b, i) => b && b.classList.toggle('ag-lbl-active', i === idx));
    };

    renderSliderAt(currentIdx);

    const ratioFromClientY = (clientY) => {
      const rect = trackEl.getBoundingClientRect();
      const topCenterY = rect.top + TRACK_R;
      const bottomCenterY = rect.bottom - TRACK_R;
      const usable = Math.max(1, bottomCenterY - topCenterY);
      // 0 = bottom (Low), 1 = top (High / Extra High)
      return Math.max(0, Math.min(1, (bottomCenterY - clientY) / usable));
    };

    let dragging = false;

    card._agSyncFromDom = (domEffort, freshDisplayName) => {
      if (dragging || Date.now() < effortApplyingUntil) return;
      if (freshDisplayName && modelEl.textContent !== freshDisplayName) {
        modelEl.textContent = freshDisplayName;
        modelEl.title = freshDisplayName;
      }
      const nextIdx = efforts.findIndex((e) => e.toLowerCase() === String(domEffort || '').toLowerCase());
      if (nextIdx >= 0 && nextIdx !== currentIdx) {
        currentIdx = nextIdx;
        renderSliderAt(currentIdx);
      }
    };

    const commitIndex = (idx) => {
      currentIdx = Math.max(0, Math.min(count - 1, idx));
      renderSliderAt(currentIdx);
      const targetEffort = efforts[currentIdx];
      const normKey = (k) => String(k || '').toLowerCase().replace(/-\d+(?:-\d+)?-/g, '-');
      const activeCmNow = getCustomModelById(activeCustomModelId);
      const activeOrchCmNow = getCustomModelById(activeOrchCustomModelId);
      if (model.key === 'orchestrator' && activeOrchCmNow) {
        activeOrchCmNow.effort = targetEffort;
        persistStore();
        syncComposerActiveCustomModel();
        try {
          const openInfoNow = findOpenModelMenu();
          if (openInfoNow && openInfoNow.menu) {
            syncOrchestratorSubmenus(openInfoNow.menu, openInfoNow.usageEl);
          } else {
            syncOrchestratorSubmenus(menu, null);
          }
        } catch {}
      } else if (
        activeCmNow &&
        (model.key === activeCmNow.baseKey || normKey(model.key) === normKey(activeCmNow.baseKey))
      ) {
        activeCmNow.effort = targetEffort;
        persistStore();
      } else {
        baseModelEfforts[model.key] = targetEffort;
        persistStore();
      }
      applyEffortForActiveModel(targetEffort, card, (discoveredLevels) => {
        if (discoveredLevels.length !== count) {
          card.dataset.effortKey = '';
          card.dataset.effortCount = '0';
          setTimeout(syncModelEffortSlider, 30);
        }
      });
    };

    trackEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      dragging = true;
      card.classList.add('ag-card-dragging');
      trackEl.classList.add('ag-dragging');
      const r = ratioFromClientY(e.clientY);
      const snap = Math.round(r * (count - 1));
      renderSliderAt(snap, r);

      const onMove = (ev) => {
        if (!dragging) return;
        const rr = ratioFromClientY(ev.clientY);
        const sn = Math.round(rr * (count - 1));
        renderSliderAt(sn, rr);
      };
      const onUp = (ev) => {
        window.removeEventListener('pointermove', onMove, true);
        window.removeEventListener('pointerup', onUp, true);
        window.removeEventListener('pointercancel', onUp, true);
        ev.stopPropagation();
        ev.preventDefault();
        const swallowClick = (ce) => {
          if (!ce.isTrusted) return;
          window.removeEventListener('click', swallowClick, true);
          ce.stopPropagation();
          ce.preventDefault();
        };
        window.addEventListener('click', swallowClick, true);
        setTimeout(() => window.removeEventListener('click', swallowClick, true), 60);
        dragging = false;
        card.classList.remove('ag-card-dragging');
        trackEl.classList.remove('ag-dragging');
        const rr = ratioFromClientY(ev.clientY);
        const sn = Math.round(rr * (count - 1));
        commitIndex(sn);
      };
      window.addEventListener('pointermove', onMove, true);
      window.addEventListener('pointerup', onUp, true);
      window.addEventListener('pointercancel', onUp, true);
    });

    resetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      const medIdx = efforts.findIndex((x) => x.toLowerCase() === 'medium');
      commitIndex(medIdx >= 0 ? medIdx : 0);
    });

    // Shield document/Radix DismissableLayer from pointer/mouse/focus events inside the floating Effort panel
    for (const evtName of [
      'click',
      'pointerdown',
      'mousedown',
      'pointerup',
      'mouseup',
      'focusin',
      'pointermove',
      'mousemove',
      'pointerover',
      'mouseover',
    ]) {
      card.addEventListener(evtName, (e) => e.stopPropagation());
    }

    return card;
  }

  let lastMenuOrchSubModel = null;

  function syncModelEffortSlider() {
    const found = findOpenModelMenu();
    const existing = document.getElementById('ag-effort-card');
    if (!found) {
      lastMenuOrchSubModel = null;
      if (existing) existing.remove();
      hideCustomModelTooltip(true);
      return;
    }
    syncCustomUiFont();

    const { menu, listParent, usageEl } = found;
    let menuWrap = menu;
    for (let i = 0; i < 4 && menuWrap && menuWrap !== document.body && menuWrap !== document.documentElement; i++) {
      const mr = menuWrap.getBoundingClientRect();
      if (mr.width > 560) break;
      menuWrap.setAttribute('data-ag-model-menu', '1');
      if (menuWrap.hasAttribute('data-radix-popper-content-wrapper')) break;
      menuWrap = menuWrap.parentElement;
    }
    const surface = findStyledMenuSurface(menu, usageEl) || menu;
    surface.setAttribute('data-ag-model-menu-surface', '1');

    discoverModelsFromOpenMenu(menu, listParent, usageEl);
    const detected = detectActiveModelInMenu(menu, listParent, usageEl);
    sanitizeModelMenuRows(menu, listParent, usageEl, detected, false);
    syncCustomModelsAndOrderInMenu(detected, false);
    syncOrchestratorSubmenus(menu, usageEl);
    const { model, orchSubModel, effort } = detected;
    let resolvedOrchSubModel = orchSubModel;
    if (model && model.key === 'orchestrator') {
      if (resolvedOrchSubModel) {
        lastMenuOrchSubModel = resolvedOrchSubModel;
      } else if (lastMenuOrchSubModel) {
        resolvedOrchSubModel = lastMenuOrchSubModel;
      }
    } else {
      lastMenuOrchSubModel = null;
    }
    const effectiveKey = getEffectiveEffortCacheKey(model, resolvedOrchSubModel);
    // Live-discover exact effort levels from React Fiber (handles Minimal..Extra High & Google AI Studio API key models immediately!)
    try {
      const { rowFibers } = activeRow ? collectRowSubmenuControllers(triggerEl || activeRow, listParent) : { rowFibers: [] };
      const { xacValue, effortGroupFromHook } = findModelSelectorFiberHandles(menu, rowFibers);
      if (effortGroupFromHook && effortGroupFromHook.byEffort instanceof Map) {
        const { availableLevels } = mapEffortEntries(effortGroupFromHook.byEffort);
        if (availableLevels.length >= 2) {
          discoveredModelEfforts[effectiveKey] = availableLevels;
        }
      } else if (xacValue && Array.isArray(xacValue.modelOptions) && model && model.key !== 'orchestrator') {
        const targetOrigLow = model.original.toLowerCase();
        const sibLevels = new Set();
        for (const opt of xacValue.modelOptions) {
          if (!opt || opt.disabled || !opt.label) continue;
          const cat = findCatalogModelByText(opt.label);
          if (!cat || (cat.key !== model.key && cat.original.toLowerCase() !== targetOrigLow)) continue;
          const lvl = normalizeEffortLevelKey('', opt);
          if (lvl) sibLevels.add(lvl);
        }
        const ordered = ['Minimal', 'Low', 'Medium', 'High', 'Extra High'].filter((l) => sibLevels.has(l));
        if (ordered.length >= 2) {
          discoveredModelEfforts[effectiveKey] = ordered;
        }
      }
    } catch {}
    const expectedEfforts = getExpectedEffortsForSelection(model, resolvedOrchSubModel);

    const normKey = (k) => String(k || '').toLowerCase().replace(/-\d+(?:-\d+)?-/g, '-');
    const activeCm = getCustomModelById(activeCustomModelId);
    const activeOrchCm = model.key === 'orchestrator' ? getCustomModelById(activeOrchCustomModelId) : null;
    const isUsingCustomModel = Boolean(
      activeCm && (model.key === activeCm.baseKey || normKey(model.key) === normKey(activeCm.baseKey))
    );
    const activeDisplayName = activeOrchCm
      ? `Orchestrator · ${activeOrchCm.name}`
      : isUsingCustomModel
      ? activeCm.name
      : (customModelNames[model.key] || '').trim() || model.original;
    const effectiveEffort = activeOrchCm
      ? activeOrchCm.effort || effort
      : isUsingCustomModel
      ? activeCm.effort || effort
      : effort;

    if (
      existing &&
      surface.contains(existing) &&
      existing.dataset.modelKey === effectiveKey &&
      existing.dataset.effortKey === expectedEfforts.join(',')
    ) {
      if (typeof existing._agSyncFromDom === 'function') {
        existing._agSyncFromDom(effectiveEffort, activeDisplayName);
      }
      syncEffortCardAppearanceAndPosition(existing, surface);
      return;
    }
    if (existing) existing.remove();

    const card = buildEffortCard(menu, model, effectiveEffort, resolvedOrchSubModel);
    if (typeof card._agSyncFromDom === 'function') {
      card._agSyncFromDom(effectiveEffort, activeDisplayName);
    }
    surface.appendChild(card);
    syncEffortCardAppearanceAndPosition(card, surface);
    requestAnimationFrame(() => syncEffortCardAppearanceAndPosition(card, surface));
  }

  // =========================================================================
  // OBSERVER (0ms INSTANT MICROTASK REPLACEMENT, ZERO FLASH)
  // =========================================================================
  let appearanceTimer = 0;
  let sliderRafId = 0;
  function scheduleSyncModelEffortSlider() {
    if (sliderRafId) return;
    sliderRafId = requestAnimationFrame(() => {
      sliderRafId = 0;
      syncChatCustomModelBinding();
      syncModelEffortSlider();
      syncComposerActiveCustomModel();
      applyActiveCustomModelChatMask(document.body);
    });
  }

  function setupObserver() {
    const obs = new MutationObserver((records) => {
      let needAppearanceSync = false;
      const hasAnyCustomName = Object.values(customModelNames).some((v) => v && v.trim());
      const hasAnyCustomIcon = Object.keys(customModelIcons).length > 0;
      const hasActiveCustomModel = Boolean(activeCustomModelId || activeOrchCustomModelId);

      for (const r of records) {
        if (r.target && isInsideOurUi(r.target)) continue;

        if (r.type === 'attributes') {
          if (r.target && r.target.nodeType === 1) {
            if (r.attributeName === 'data-state') {
              needAppearanceSync = true;
              if (!silentSubmenuActive) {
                suppressUnexpectedEffortSubmenu(r.target);
                if (currentLanguage !== 'en') applyUiLanguage(r.target);
              }
            } else if (r.attributeName === 'style' || r.attributeName === 'hidden' || r.attributeName === 'aria-hidden' || r.attributeName === 'open') {
              needAppearanceSync = true;
              if (currentLanguage !== 'en' && !silentSubmenuActive) {
                applyUiLanguage(r.target);
              }
            } else if (currentLanguage !== 'en') {
              processUiElementAttrs(r.target);
            }
          }
          continue;
        }

        if (r.type === 'characterData') {
          // Ignore our own masked base-model effort text node or active CM chat text node so it can NEVER trigger a loop!
          if (
            baseEffortMaskedNodes.has(r.target) &&
            r.target.nodeValue === baseEffortMaskedDisplay.get(r.target)
          ) {
            continue;
          }
          if (cmChatLastApplied.has(r.target) && cmChatLastApplied.get(r.target).text === r.target.nodeValue) {
            continue;
          }
          if (hasAnyCustomName) processTextNode(r.target);
          if (hasActiveCustomModel) applyActiveCustomModelChatMask(r.target);
          if (hasAnyCustomIcon) applyIconNearTextNode(r.target);
          if (currentLanguage !== 'en') processUiTextNode(r.target);
          hideInjectedSystemPrompts(r.target);
          needAppearanceSync = true;
          continue;
        }

        if (r.type === 'childList') {
          needAppearanceSync = true;
          for (const added of r.addedNodes) {
            if (added.nodeType === 3) {
              if (hasAnyCustomName) processTextNode(added);
              if (hasActiveCustomModel) applyActiveCustomModelChatMask(added);
              if (hasAnyCustomIcon) applyIconNearTextNode(added);
              if (currentLanguage !== 'en') processUiTextNode(added);
              hideInjectedSystemPrompts(added);
            } else if (added.nodeType === 1 && !isInsideOurUi(added)) {
              if (added.classList && added.classList.contains('ag-custom-model-icon')) continue;
              if (hasAnyCustomName) applyCustomModelNames(added);
              if (hasActiveCustomModel) applyActiveCustomModelChatMask(added);
              if (hasAnyCustomIcon) applyCustomModelIcons(added);
              hideInjectedSystemPrompts(added);
              if (silentSubmenuActive) {
                const openInfo = findOpenModelMenu();
                hideSilentSubmenuIfNeeded(added, openInfo && openInfo.menu, openInfo && openInfo.usageEl);
              } else {
                if (currentLanguage !== 'en') applyUiLanguage(added);
                suppressUnexpectedEffortSubmenu(added);
              }
              colorizeUsageCircles(added);
            }
          }
        }
      }

      if (needAppearanceSync) {
        scheduleSyncModelEffortSlider();
        clearTimeout(appearanceTimer);
        appearanceTimer = setTimeout(() => {
          const safe = (fn) => {
            try {
              fn();
            } catch (err) {
              try { console.error('[AG Theme] timer error:', err); } catch {}
            }
          };
          safe(() => syncCustomUiFont());
          safe(() => { if (currentLanguage !== 'en') applyUiLanguage(document.body); });
          safe(() => hideInjectedSystemPrompts(document.body));
          safe(() => syncAppearanceSection());
          safe(() => syncApplicationSection());
          safe(() => syncAccountStatsSection());
          safe(() => syncChatCustomModelBinding());
          safe(() => scheduleSyncModelEffortSlider());
          safe(() => applyActiveCustomModelChatMask(document.body));
          safe(() => colorizeUsageCircles());
        }, 80);
      }
    });
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label', 'data-state', 'style', 'hidden', 'aria-hidden', 'open'],
    });

    // Live-detect font or theme attribute/CSS updates on html, body, or head without reload
    let fontWatchTimer = 0;
    const scheduleFontSync = () => {
      clearTimeout(fontWatchTimer);
      fontWatchTimer = setTimeout(() => {
        syncCustomUiFont();
      }, 50);
    };
    const fontAttrObs = new MutationObserver((records) => {
      if (Date.now() < ignoreThemeAttrUntil) return;
      for (const rec of records) {
        if (rec.target && isInsideOurUi(rec.target)) continue;
        if (
          rec.target &&
          (rec.target.id === 'ag-appearance-models-styles' ||
            rec.target.id === 'ag-custom-model-names-style' ||
            rec.target.id === 'ag-custom-global-font-style' ||
            rec.target.id === 'ag-custom-font-link' ||
            rec.target.id === 'ag-custom-font-script-link' ||
            rec.target.id === 'ag-custom-font-preview-link')
        ) {
          continue;
        }
        scheduleFontSync();
        break;
      }
    });
    fontAttrObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style', 'class', 'data-font', 'data-theme'],
    });
    fontAttrObs.observe(document.body, {
      attributes: true,
      attributeFilter: ['style', 'class'],
    });
    if (document.head) {
      fontAttrObs.observe(document.head, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    // Re-sync Settings tabs immediately on nav click (tabs switch via style="display: block|none" without childList mutation!)
    let tabSyncTimer1 = 0;
    let tabSyncTimer2 = 0;
    document.addEventListener(
      'click',
      (e) => {
        const tgt = e && e.target;
        if (!tgt || isInsideOurUi(tgt)) return;
        const navBtn = tgt.closest && tgt.closest('[data-testid^="settings-nav-item-"], [role="listbox"] [role="option"]');
        const insideSettings = navBtn || (tgt.closest && findOpenSettingsDialog() && findOpenSettingsDialog().contains(tgt));
        if (!insideSettings) return;
        clearTimeout(tabSyncTimer1);
        clearTimeout(tabSyncTimer2);
        const resyncTabs = () => {
          try { syncCustomUiFont(); } catch {}
          try { if (currentLanguage !== 'en') applyUiLanguage(document.body); } catch {}
          try { syncAppearanceSection(); } catch {}
          try { syncApplicationSection(); } catch {}
          try { syncAccountStatsSection(); } catch {}
        };
        tabSyncTimer1 = setTimeout(resyncTabs, 30);
        tabSyncTimer2 = setTimeout(resyncTabs, 140);
      },
      true
    );
  }

  function safeBootStep(label, fn) {
    try {
      fn();
    } catch (err) {
      try {
        window.__AG_THEME_ERRORS__ = window.__AG_THEME_ERRORS__ || [];
        window.__AG_THEME_ERRORS__.push({ step: label, message: String(err && err.message ? err.message : err) });
        console.error('[AG Theme]', label, err);
      } catch {}
    }
  }

  function bootstrap() {
    if (!document.body || !document.head) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
      } else {
        requestAnimationFrame(bootstrap);
      }
      return;
    }
    safeBootStep('injectStyles', injectStyles);
    safeBootStep('applyCustomFont', () => {
      if (customFontId !== 'default') applyCustomFont();
    });
    safeBootStep('syncCustomUiFont', syncCustomUiFont);
    safeBootStep('installGlobalWindowHoverGuard', installGlobalWindowHoverGuard);
    safeBootStep('installCustomModelSystemPromptHook', installCustomModelSystemPromptHook);
    safeBootStep('applyCustomModelNames', applyCustomModelNames);
    safeBootStep('applyCustomModelIcons', applyCustomModelIcons);
    safeBootStep('applyUiLanguage', () => {
      if (currentLanguage !== 'en') applyUiLanguage(document.body);
      const cloak = document.getElementById('ag-pre-cloak');
      if (cloak) cloak.remove();
    });
    safeBootStep('prewarmCustomModelInfoTranslations', prewarmCustomModelInfoTranslations);
    safeBootStep('hideInjectedSystemPrompts', () => hideInjectedSystemPrompts(document.body));
    safeBootStep('syncAppearanceSection', syncAppearanceSection);
    safeBootStep('syncApplicationSection', syncApplicationSection);
    safeBootStep('syncChatCustomModelBinding', () => syncChatCustomModelBinding(true));
    safeBootStep('syncModelEffortSlider', syncModelEffortSlider);
    safeBootStep('syncComposerActiveCustomModel', syncComposerActiveCustomModel);
    safeBootStep('applyActiveCustomModelChatMask', () => applyActiveCustomModelChatMask(document.body));
    safeBootStep('colorizeUsageCircles', colorizeUsageCircles);
    safeBootStep('setupCompletionSoundMonitor', setupCompletionSoundMonitor);
    safeBootStep('setupObserver', setupObserver);
    void hydrateFromDiskStore();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
