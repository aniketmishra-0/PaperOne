import 'dart:async';
import '../services/student_session.dart';
import '../models/student_layout.dart';
import '../services/batch_pdfs.dart';
import 'package:crypto/crypto.dart' show sha256;
import '../services/live_notifications.dart';
import '../services/revision_reminders.dart';
import '../services/paper_media.dart';
import '../services/ranking_account.dart';
import 'dart:convert';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../data/mock_data.dart';
import '../data/milestone_test_02.dart';
import '../models/edtech_models.dart';
import '../services/api_service.dart';

class AppState extends ChangeNotifier {
  AppState({this.session, this.onSession, AppState? preferences}) {
    if (preferences != null) {
      _themeMode = preferences.themeMode;
      _selectedExamId = preferences.selectedExamId;
      _isHindi = preferences.isHindi;
      _hasChosenCohort = true;
    }
    if (session != null) {
      _completedLectureIds.clear();
      _solvedDppIds.clear();
      _bookmarkedNoteIds.clear();
      _api.baseUrl = session!.server;
      _hasChosenCohort = true;
      _isAuthenticated = true;
      _userEmail = session!.email;
      _userName = session!.name;
    }
    RevisionReminders.setTapHandler(_handleNotificationPayload);
    ready = _restoreLocalState().then((_) async {
      if (_disposed) return;
      await syncFromServer();
    });
  }

  final StudentSession? session;
  final void Function(StudentSession?)? onSession;
  late final Future<void> ready;
  String get _prefsKey => session?.prefsKey ?? 'softprep_state_v1';
  SharedPreferences? _prefs;
  bool _restoring = false;

  Future<void> _restoreLocalState() async {
    _restoring = true;
    try {
      final prefs = await SharedPreferences.getInstance();
      _prefs = prefs;
      final raw = prefs.getString(_prefsKey);
      if (raw != null && raw.isNotEmpty) {
        final m = jsonDecode(raw) as Map<String, dynamic>;
        _hasChosenCohort = m['hasChosenCohort'] == true;
        if (session != null) {
          if (m['pendingSync'] is Map) {
            _pendingSync.addAll(Map<String, dynamic>.from(m['pendingSync']));
          }
          _hasChosenCohort = true;
        }
        if (session == null &&
            m['userName'] is String &&
            (m['userName'] as String).isNotEmpty) {
          _userName = m['userName'] as String;
        }
        if (session == null &&
            m['userEmail'] is String &&
            (m['userEmail'] as String).isNotEmpty) {
          _userEmail = m['userEmail'] as String;
        }
        if (m['selectedExamId'] is String) {
          _selectedExamId = m['selectedExamId'] as String;
        }
        if (m['themeMode'] is String) {
          _themeMode = switch (m['themeMode']) {
            'light' => ThemeMode.light,
            'dark' => ThemeMode.dark,
            _ => ThemeMode.system,
          };
        }
        if (m['hapticsEnabled'] is bool) {
          _hapticsEnabled = m['hapticsEnabled'] as bool;
        }
        if (m['revisionReminders'] is bool) {
          _remindersEnabled = m['revisionReminders'] as bool;
        }
        if (m['showFloatingAi'] is bool) {
          _showFloatingAi = m['showFloatingAi'] as bool;
        }
        if (m['isHindi'] is bool) _isHindi = m['isHindi'] as bool;
        if (m['hasPassPro'] is bool) _hasPassPro = m['hasPassPro'] as bool;
        if (m['passTier'] is String) {
          final t = m['passTier'] as String;
          _passTier = (t == 'pro' || t == 'max') ? t : 'free';
          if (_passTier != 'free') _hasPassPro = true;
        } else if (_hasPassPro) {
          _passTier = 'pro';
        }
        if (m['streakFreezes'] is int) {
          _streakFreezes = m['streakFreezes'] as int;
        }
        if (m['dailyGoalMinutes'] is int) {
          _dailyGoalMinutes = m['dailyGoalMinutes'] as int;
        }
        final savedServer = m['serverUrl'];
        if (session == null &&
            savedServer is String &&
            savedServer.isNotEmpty &&
            (savedServer != _legacyServerUrl || m['customServer'] == true)) {
          _api.baseUrl = savedServer;
        }
        if (savedServer == _api.baseUrl) {
          _layout =
              StudentLayout.parse(m['presentation']) ?? StudentLayout.fallback;
          final published = m['publishedPaperIds'];
          if (published is List) {
            _publishedPaperIds = published.whereType<String>().toSet();
          }
          _lastCatalogSync = DateTime.tryParse(
            m['lastCatalogSync']?.toString() ?? '',
          );
        }
        if (m['lecturePositions'] is Map) {
          (m['lecturePositions'] as Map).forEach((key, value) {
            if (value is num) {
              _lecturePositions[key.toString()] = value.toDouble().clamp(
                0.0,
                1.0,
              );
            }
          });
        }
        if (m['lastLectures'] is Map) {
          (m['lastLectures'] as Map).forEach((key, value) {
            if (value is String) _lastLectures[key.toString()] = value;
          });
        }
        if (m['studyDay'] == _today) {
          _studySeconds = (m['studySeconds'] as num?)?.toInt() ?? 0;
        }
        if (m['activityDays'] is List) {
          _activityDays
            ..clear()
            ..addAll((m['activityDays'] as List).whereType<String>());
        }
        if (m['dppHistory'] is Map) {
          _dppHistory.clear();
          (m['dppHistory'] as Map).forEach((day, ids) {
            if (ids is List) {
              _dppHistory[day.toString()] = ids.whereType<String>().toSet();
            }
          });
        }
        if (m['completedLectureIds'] is List) {
          _completedLectureIds
            ..clear()
            ..addAll(
              (m['completedLectureIds'] as List).map((e) => e.toString()),
            );
        }
        if (m['bookmarkedNoteIds'] is List) {
          _bookmarkedNoteIds
            ..clear()
            ..addAll((m['bookmarkedNoteIds'] as List).map((e) => e.toString()));
        }
        if (m['solvedDppIds'] is List) {
          _solvedDppIds
            ..clear()
            ..addAll((m['solvedDppIds'] as List).map((e) => e.toString()));
        }
        if (m['enrolledBatchIds'] is List) {
          _enrolledBatchIds
            ..clear()
            ..addAll((m['enrolledBatchIds'] as List).map((e) => e.toString()));
        }
        if (m['pinnedSeriesIds'] is List) {
          _pinnedSeriesIds
            ..clear()
            ..addAll((m['pinnedSeriesIds'] as List).map((e) => e.toString()));
        }
        if (m['upvotedDoubtIds'] is List) {
          _upvotedDoubtIds
            ..clear()
            ..addAll((m['upvotedDoubtIds'] as List).map((e) => e.toString()));
        }
        if (m['readNotificationIds'] is List) {
          final readSet = (m['readNotificationIds'] as List)
              .map((e) => e.toString())
              .toSet();
          for (var i = 0; i < _notifications.length; i++) {
            if (readSet.contains(_notifications[i].id)) {
              _notifications[i] = _notifications[i].copyWith(isRead: true);
            }
          }
        }
        if (m['dismissedNotificationIds'] is List) {
          final dismissed = (m['dismissedNotificationIds'] as List)
              .map((e) => e.toString())
              .toSet();
          _dismissedNotificationIds
            ..clear()
            ..addAll(dismissed);
          _notifications.removeWhere((n) => dismissed.contains(n.id));
        }
        if (m['askedNotificationPermission'] is bool) {
          _askedNotificationPermission = m['askedNotificationPermission'] as bool;
        }
        if (m['seenBatchAnnIds'] is List) {
          _seenBatchAnnIds
            ..clear()
            ..addAll((m['seenBatchAnnIds'] as List).whereType<String>());
        }
        if (m['seenRemoteTestIds'] is List) {
          _seenRemoteTestIds
            ..clear()
            ..addAll((m['seenRemoteTestIds'] as List).whereType<String>());
        }
        if (m['seenRemoteBatchIds'] is List) {
          _seenRemoteBatchIds
            ..clear()
            ..addAll((m['seenRemoteBatchIds'] as List).whereType<String>());
        }
        if (m['lastNotifiedAnnouncement'] is String) {
          _lastNotifiedAnnouncement = m['lastNotifiedAnnouncement'] as String;
        }
        if (m['lastServerVersion'] is num) {
          _lastServerVersion = (m['lastServerVersion'] as num).toInt();
        }
        if (m['homeCardOrder'] is List) {
          final parsed = (m['homeCardOrder'] as List)
              .whereType<String>()
              .where((id) => defaultHomeCards.contains(id))
              .toList();
          if (parsed.isNotEmpty) {
            _homeCardOrder = [
              ...parsed,
              ...defaultHomeCards.where((id) => !parsed.contains(id)),
            ];
          }
        }
        if (m['hiddenHomeCards'] is List) {
          _hiddenHomeCards
            ..clear()
            ..addAll(
              (m['hiddenHomeCards'] as List)
                  .whereType<String>()
                  .where((id) => defaultHomeCards.contains(id) && id != 'welcome'),
            );
        }
        if (m['customExamDates'] is Map) {
          _customExamDates.clear();
          (m['customExamDates'] as Map).forEach((k, v) {
            if (v is String && v.isNotEmpty) {
              _customExamDates[k.toString()] = v;
            }
          });
        }
        if (m['downloads'] is List) {
          _downloads.addAll(
            (m['downloads'] as List)
                .map(_parseRemoteTest)
                .whereType<MockTest>(),
          );
        }
        if (m['customTests'] is List) {
          final parsedCustom = (m['customTests'] as List)
              .map(_parseRemoteTest)
              .whereType<MockTest>()
              .toList();
          if (parsedCustom.isNotEmpty) {
            _customTests
              ..clear()
              ..addAll(parsedCustom);
          }
        }
        if (m['mistakes'] is List) {
          final loadedMistakes = <MistakeEntry>[];
          for (final item in m['mistakes'] as List) {
            if (item is! Map || item['question'] is! Map) continue;
            final qm = item['question'] as Map;
            final opts = (qm['options'] is List)
                ? (qm['options'] as List).map((e) => e.toString()).toList()
                : <String>[];
            final type = QuestionType.values.firstWhere(
              (value) => value.name == qm['type'],
              orElse: () => QuestionType.mcq,
            );
            if (type != QuestionType.numeric && opts.length < 2) continue;
            loadedMistakes.add(
              MistakeEntry(
                question: Question(
                  id: qm['id']?.toString() ?? 'mq-${loadedMistakes.length}',
                  subject: qm['subject']?.toString() ?? 'General',
                  text: qm['text']?.toString() ?? '',
                  textHi: qm['textHi'] as String?,
                  optionsHi: (qm['optionsHi'] as List?)?.cast<String>(),
                  chapter: qm['chapter'] as String? ?? '',
                  difficulty: qm['difficulty'] as String? ?? '',
                  imageUrl: qm['imageUrl'] as String?,
                  optionImageUrls: (qm['optionImageUrls'] as List?)
                      ?.cast<String?>(),
                  explanationImageUrl: qm['explanationImageUrl'] as String?,
                  imageBytes: qm['bytes'] == null
                      ? null
                      : base64Decode(qm['bytes']),
                  explanationImageBytes: qm['solutionBytes'] == null
                      ? null
                      : base64Decode(qm['solutionBytes']),
                  optionImages: (qm['optionBytes'] as List?)
                      ?.map((b) => b == null ? null : base64Decode(b as String))
                      .toList(),
                  options: opts,
                  type: type,
                  numericAnswer: (qm['numericAnswer'] as num?)?.toDouble(),
                  correctIndices: (qm['correctIndices'] as List?)
                      ?.whereType<int>()
                      .toList(),
                  correctIndex: opts.isEmpty
                      ? 0
                      : ((qm['correctIndex'] as num?)?.toInt() ?? 0).clamp(
                          0,
                          opts.length - 1,
                        ),
                  explanation: qm['explanation']?.toString() ?? '',
                  marks: (qm['marks'] as num?)?.toDouble() ?? 4,
                  negativeMarks: (qm['negativeMarks'] as num?)?.toDouble() ?? 1,
                ),
                testTitle: item['testTitle']?.toString() ?? 'Mock Test',
                stage: (item['stage'] as int? ?? 0).clamp(0, 4),
                examId: item['examId'] as String? ?? '',
                reviewAt: DateTime.tryParse(item['reviewAt']?.toString() ?? ''),
                tag: item['tag']?.toString() ?? 'Concept Gap',
                userAnswerLabel:
                    item['userAnswerLabel']?.toString() ?? 'Skipped',
                loggedAt:
                    DateTime.tryParse(item['loggedAt']?.toString() ?? '') ??
                    DateTime.now(),
              ),
            );
          }
          _mistakes
            ..clear()
            ..addAll(loadedMistakes);
        }
        if (m['customFlashcards'] is List) {
          final loadedCards = <Flashcard>[];
          for (final item in m['customFlashcards'] as List) {
            if (item is! Map || item['front'] is! String) continue;
            loadedCards.add(
              Flashcard(
                id: item['id']?.toString() ?? 'fc-${loadedCards.length}',
                subject: item['subject']?.toString() ?? 'General',
                topic: item['topic']?.toString() ?? 'Concept',
                front: item['front'].toString(),
                formula: item['formula']?.toString() ?? 'Key Rule',
                back: item['back']?.toString() ?? '',
              ),
            );
          }
          _customFlashcards
            ..clear()
            ..addAll(loadedCards);
        }
        if (m['savedTestSession'] is Map) {
          _sessionPaper = _parseRemoteTest(m['sessionPaper']);
          _savedTestSession = Map<String, dynamic>.from(
            m['savedTestSession'] as Map,
          );
        }
        if (m['planDate'] == _today && m['planChecks'] is Map) {
          (m['planChecks'] as Map).forEach((exam, checks) {
            if (checks is List) {
              _planChecks[exam.toString()] = checks.whereType<int>().toSet();
            }
          });
        } else if (m['dailyMissions'] is List) {
          final legacy = m['dailyMissions'] as List;
          _planChecks[selectedExamId] = {
            for (final (i, task) in legacy.indexed)
              if (task is Map && task['done'] == true) i,
          };
        }
        // OneAI chats are intentionally ephemeral per app launch (kept in memory while minimized).
        if (m['attempts'] is List) {
          final loaded = <TestAttempt>[];
          for (final item in m['attempts'] as List) {
            if (item is! Map) continue;
            loaded.add(_decodeAttempt(item));
          }
          if (loaded.isNotEmpty) {
            _attempts
              ..clear()
              ..addAll(loaded);
            for (final attempt in loaded) {
              _recordActivity(attempt.completedAt);
            }
          }
        }
      }
    } catch (_) {
      // Ignore corrupt or unavailable local prefs (e.g. headless widget tests).
    } finally {
      _restoring = false;
      if (!_disposed) {
        _syncReminders();
        notifyListeners();
      }
    }
  }

  Map<String, dynamic> _paperMap(MockTest t) => {
    'id': t.id,
    'title': t.title,
    'examId': t.examId,
    'subExam': t.subExam,
    'tier': t.tier,
    'seriesTitle': t.seriesTitle,
    if (t.description.isNotEmpty) 'description': t.description,
    'yearTag': t.yearTag,
    'shiftTag': t.shiftTag,
    'isPro': t.isPro,
    if (t.unlockAt != null) 'unlockAt': t.unlockAt!.toIso8601String(),
    if (t.sectionalMinutes != null) 'sectionalMinutes': t.sectionalMinutes,
    if (t.subjectCutoffs != null) 'subjectCutoffs': t.subjectCutoffs,
    'category': t.category.name,
    'durationMinutes': t.durationMinutes,
    'totalMarks': t.totalMarks,
    'difficulty': t.difficulty,
    'attemptsLabel': t.attemptsLabel,
    'syllabusTag': t.syllabusTag,
    'questions': t.questions
        .map(
          (q) => {
            'id': q.id,
            'subject': q.subject,
            'type': q.type.name,
            'chapter': q.chapter,
            'difficulty': q.difficulty,
            'text': q.text,
            if (q.textHi != null) 'textHi': q.textHi,
            'options': q.options,
            if (q.optionsHi != null) 'optionsHi': q.optionsHi,
            'correctIndex': q.correctIndex,
            if (q.correctIndices != null) 'correctIndices': q.correctIndices,
            if (q.numericAnswer != null) 'numericAnswer': q.numericAnswer,
            if (q.imageBytes != null) 'imageBytes': base64Encode(q.imageBytes!),
            if (q.explanationImageBytes != null)
              'explanationImageBytes': base64Encode(q.explanationImageBytes!),
            if (q.optionImages != null)
              'optionImages': [
                for (final img in q.optionImages!)
                  img == null ? null : base64Encode(img),
              ],
            if (q.imageUrl != null) 'imageUrl': q.imageUrl,
            if (q.optionImageUrls != null) 'optionImageUrls': q.optionImageUrls,
            if (q.explanationImageUrl != null)
              'explanationImageUrl': q.explanationImageUrl,
            'topperSeconds': q.topperSeconds,
            'explanation': q.explanation,
            'marks': q.marks,
            'negativeMarks': q.negativeMarks,
          },
        )
        .toList(),
  };

  void _persistSoon() {
    if (_restoring || _disposed) return;
    final snapshot = {
      'hasChosenCohort': _hasChosenCohort,
      if (session != null) 'pendingSync': _pendingSync,
      'userName': _userName,
      'userEmail': _userEmail,
      'selectedExamId': _selectedExamId,
      'themeMode': switch (_themeMode) {
        ThemeMode.light => 'light',
        ThemeMode.dark => 'dark',
        ThemeMode.system => 'system',
      },
      'hapticsEnabled': _hapticsEnabled,
      'revisionReminders': _remindersEnabled,
      'showFloatingAi': _showFloatingAi,
      'isHindi': _isHindi,
      'hasPassPro': _hasPassPro,
      'passTier': _passTier,
      'streakFreezes': _streakFreezes,
      'dailyGoalMinutes': _dailyGoalMinutes,
      'serverUrl': _api.baseUrl,
      'presentation': _layout.json,
      'lastCatalogSync': _lastCatalogSync?.toIso8601String(),
      if (_publishedPaperIds != null)
        'publishedPaperIds': _publishedPaperIds!.toList(),
      'customServer': _api.baseUrl != _defaultServerUrl,
      'lecturePositions': _lecturePositions,
      'lastLectures': _lastLectures,
      'studyDay': _studyDay,
      'studySeconds': _studySeconds,
      'activityDays': _activityDays.toList(),
      'dppHistory': _dppHistory.map((day, ids) => MapEntry(day, ids.toList())),
      'completedLectureIds': _completedLectureIds.toList(),
      'bookmarkedNoteIds': _bookmarkedNoteIds.toList(),
      'solvedDppIds': _solvedDppIds.toList(),
      'enrolledBatchIds': _enrolledBatchIds.toList(),
      'pinnedSeriesIds': _pinnedSeriesIds.toList(),
      'upvotedDoubtIds': _upvotedDoubtIds.toList(),
      'readNotificationIds': _notifications
          .where((n) => n.isRead)
          .map((n) => n.id)
          .toList(),
      'dismissedNotificationIds': _dismissedNotificationIds.toList(),
      'askedNotificationPermission': _askedNotificationPermission,
      'seenBatchAnnIds': _seenBatchAnnIds.take(200).toList(),
      'seenRemoteTestIds': _seenRemoteTestIds.take(200).toList(),
      'seenRemoteBatchIds': _seenRemoteBatchIds.take(100).toList(),
      'lastNotifiedAnnouncement': _lastNotifiedAnnouncement,
      'lastServerVersion': _lastServerVersion,
      'homeCardOrder': _homeCardOrder,
      'hiddenHomeCards': _hiddenHomeCards.toList(),
      'customExamDates': _customExamDates,
      'planDate': _planDate,
      'planChecks': _planChecks.map(
        (exam, checks) => MapEntry(exam, checks.toList()),
      ),
      // OneAI chat history is never persisted to disk across app closes.
      'downloads': _downloads.map(_paperMap).toList(),
      'customTests': _customTests.take(25).map(_paperMap).toList(),
      if (_sessionPaper != null) 'sessionPaper': _paperMap(_sessionPaper!),
      'mistakes': _mistakes
          .map(
            (me) => {
              'testTitle': me.testTitle,
              'tag': me.tag,
              'stage': me.stage,
              'examId': me.examId,
              'reviewAt': me.due.toIso8601String(),
              'userAnswerLabel': me.userAnswerLabel,
              'loggedAt': me.loggedAt.toIso8601String(),
              'question': {
                'id': me.question.id,
                'subject': me.question.subject,
                'text': me.question.text,
                'textHi': me.question.textHi,
                'optionsHi': me.question.optionsHi,
                'imageUrl': me.question.imageUrl,
                'optionImageUrls': me.question.optionImageUrls,
                'chapter': me.question.chapter,
                'difficulty': me.question.difficulty,
                'explanationImageUrl': me.question.explanationImageUrl,
                if (me.question.imageBytes != null)
                  'bytes': base64Encode(me.question.imageBytes!),
                if (me.question.explanationImageBytes != null)
                  'solutionBytes': base64Encode(
                    me.question.explanationImageBytes!,
                  ),
                'optionBytes': me.question.optionImages
                    ?.map((b) => b == null ? null : base64Encode(b))
                    .toList(),
                'options': me.question.options,
                'correctIndex': me.question.correctIndex,
                'type': me.question.type.name,
                'numericAnswer': me.question.numericAnswer,
                'correctIndices': me.question.correctIndices,
                'explanation': me.question.explanation,
                'marks': me.question.marks,
                'negativeMarks': me.question.negativeMarks,
              },
            },
          )
          .toList(),
      'customFlashcards': _customFlashcards
          .take(30)
          .map(
            (c) => {
              'id': c.id,
              'subject': c.subject,
              'topic': c.topic,
              'front': c.front,
              'formula': c.formula,
              'back': c.back,
            },
          )
          .toList(),
      'savedTestSession': _savedTestSession,
      'attempts': _attempts.take(50).map(_encodeAttempt).toList(),
    };
    final encoded = jsonEncode(snapshot);
    final p = _prefs;
    if (p != null) {
      p.setString(_prefsKey, encoded);
    } else {
      SharedPreferences.getInstance()
          .then((prefs) {
            _prefs = prefs;
            prefs.setString(_prefsKey, encoded);
          })
          .catchError((_) {});
    }
  }

  @override
  void notifyListeners() {
    if (_disposed) return;
    _persistSoon();
    super.notifyListeners();
  }

  static const String _legacyServerUrl = 'http://192.168.1.51:3000';
  static const String _defaultServerUrl = String.fromEnvironment(
    'SOFTPREP_API_URL',
    defaultValue: 'https://punepcmc-vp.hf.space',
  );
  late final ApiService _api = ApiService(baseUrl: _defaultServerUrl);
  late final pdfs = BatchPdfs(
    _api,
    () => localProfile,
    () => userEmail,
    () => isAuthenticated,
  )..addListener(_updatePaidBatches);
  String _verifiedBatches = '';
  void _updatePaidBatches() {
    final current = MockData.batches
        .where((b) => !b.isFree && pdfs.allowed(b.id))
        .map((b) => b.id)
        .join(',');
    if (current != _verifiedBatches) {
      _verifiedBatches = current;
      super.notifyListeners();
    }
  }

  @override
  void dispose() {
    _disposed = true;
    _syncTimer?.cancel();
    _liveReconnectTimer?.cancel();
    _liveVersionTimer?.cancel();
    _liveSub?.cancel();
    _aiStreamTick?.cancel();
    oneAiRevision.dispose();
    pdfs.dispose();
    super.dispose();
  }

  bool _disposed = false;
  bool _isSyncing = false;
  bool get isSyncing => _isSyncing;
  bool _liveConnected = false;
  bool get liveConnected => _liveConnected;
  bool _askedNotificationPermission = false;
  bool get askedNotificationPermission => _askedNotificationPermission;
  final Set<String> _seenBatchAnnIds = {};
  final Set<String> _seenRemoteTestIds = {};
  final Set<String> _seenRemoteBatchIds = {};
  String _lastNotifiedAnnouncement = '';
  int _lastServerVersion = 0;
  StreamSubscription<Map<String, dynamic>>? _liveSub;
  Timer? _liveReconnectTimer;
  Timer? _liveVersionTimer;
  String? _liveAnnouncementBanner;
  String? get liveAnnouncementBanner => _liveAnnouncementBanner;
  void dismissLiveAnnouncementBanner() {
    if (_liveAnnouncementBanner == null) return;
    _liveAnnouncementBanner = null;
    notifyListeners();
  }

  void _handleNotificationPayload(String? payload) {
    if (_disposed || payload == null) return;
    final match = RegExp(r'^tab:([0-4])$').firstMatch(payload.trim());
    if (match != null) {
      setTab(int.parse(match.group(1)!));
    }
  }

  Future<void> requestLiveNotificationPermissionOnce() async {
    if (_disposed || _askedNotificationPermission) return;
    _askedNotificationPermission = true;
    _persistSoon();
    await LiveNotifications.requestPermission();
  }

  void resumeLiveWatch() {
    if (_disposed) return;
    unawaited(syncFromServer());
    ensureLiveStream();
    _startLiveVersionWatcher();
  }

  void pauseLiveWatch() {
    _liveVersionTimer?.cancel();
    _liveVersionTimer = null;
  }

  void _startLiveVersionWatcher() {
    if (_disposed || _liveVersionTimer != null || !_serverOnline) return;
    _liveVersionTimer = Timer.periodic(const Duration(seconds: 25), (_) {
      if (_disposed || !_serverOnline) return;
      unawaited(_checkLiveVersion());
    });
  }

  Future<void> _checkLiveVersion() async {
    final origin = serverUrl;
    final res = await _api.getJson('/api/version');
    if (_disposed || origin != serverUrl || res == null) return;
    final ver = (res['version'] as num?)?.toInt() ?? 0;
    if (ver > 0 && _lastServerVersion > 0 && ver != _lastServerVersion) {
      await syncFromServer();
    } else if (ver > 0 && _lastServerVersion == 0) {
      _lastServerVersion = ver;
    }
  }

  final List<BatchCourse> _remoteBatches = [];
  StudentLayout _layout = StudentLayout.fallback;
  StudentLayout get layout => _layout;
  List<BatchCourse> get catalogBatches {
    final seen = <String>{};
    final merged = <BatchCourse>[];
    for (final b in [..._remoteBatches, ...MockData.batches]) {
      if (seen.add(b.id)) merged.add(b);
    }
    return layout.catalog(merged, isEnrolled);
  }
  List<MockTest> get catalogTests =>
      layout.tests(allTests, savedTestSession?['testId']?.toString());

  Iterable<MockTest> batchPapers(String examId) {
    // Keep the most recent publication list across offline restarts. A null
    // list means an older install has not yet received a catalog snapshot.
    final publishedIds = _publishedPaperIds;
    final personalIds = _customTests.map((test) => test.id).toSet();
    final generated = RegExp(r'^(gen|ai-test|mistakes)-[0-9]+$');
    final published = [
      ..._remoteTests,
      for (final test in [?_sessionPaper, ..._downloads])
        if (publishedIds?.contains(test.id) ??
            (!personalIds.contains(test.id) && !generated.hasMatch(test.id)))
          test,
      MilestoneTest02.test,
      ...MockData.mockTests,
    ];
    final seen = <String>{};
    final papers = published.where((test) => seen.add(test.id) && test.examId == examId);
    return layout.tests(papers.toList(), null);
  }

  Future<void> refreshLayout() async {
    final origin = serverUrl;
    final next = StudentLayout.parse(await _api.getJson('/api/layout'));
    if (_disposed ||
        origin != serverUrl ||
        next == null ||
        next.revision <= layout.revision) {
      return;
    }
    _layout = next;
    notifyListeners();
  }

  String get serverUrl => _api.baseUrl;
  DateTime? _lastCatalogSync;
  DateTime? get lastCatalogSync => _lastCatalogSync;
  bool _serverOnline = false;
  bool get serverOnline => _serverOnline;

  final List<MockTest> _downloads = [];
  bool downloaded(MockTest test) =>
      _downloads.any(
        (t) =>
            t.id == test.id &&
            jsonEncode(_paperMap(t)) == jsonEncode(_paperMap(test)),
      ) &&
      PaperMedia.urls(test).every((url) => PaperMedia.local(url) != null);
  void keepOffline(MockTest test) {
    _downloads.removeWhere((t) => t.id == test.id);
    _downloads.add(test);
    notifyListeners();
  }

  Set<String>? _publishedPaperIds;
  final List<MockTest> _remoteTests = [];
  int get remoteTestsCount => _remoteTests.length;

  void setServerUrl(String url) {
    final trimmed = url.trim();
    if (trimmed.isEmpty) return;
    final target = trimmed.startsWith('http') ? trimmed : 'https://$trimmed';
    if (target != _api.baseUrl) {
      if (session != null) {
        signOut();
        return;
      }
      _layout = StudentLayout.fallback;
      _lastCatalogSync = null;
      _remoteTests.clear();
      _publishedPaperIds = <String>{};
      _serverOnline = false;
    }
    _api.baseUrl = target;
    notifyListeners();
    syncFromServer();
  }

  String _resolveMediaUrl(dynamic raw) {
    final s = raw?.toString().trim() ?? '';
    if (s.isEmpty) return '';
    if (s.startsWith('asset://')) return s;
    if (s.startsWith('http://') || s.startsWith('https://')) return s;
    if (s.startsWith('/')) return '${_api.baseUrl}$s';
    return s;
  }

  Uint8List? _inlineMedia(dynamic value) {
    if (value is! String || value.isEmpty || value.length > 17 * 1024 * 1024) {
      return null;
    }
    try {
      if (value.startsWith('data:image/')) {
        return UriData.parse(value).contentAsBytes();
      }
      return base64Decode(value);
    } on FormatException {
      return null;
    }
  }

  MockTest? _parseRemoteTest(dynamic raw) {
    if (raw is! Map) return null;
    final rawQs = raw['questions'] ?? raw['qs'];
    if (rawQs is! List || rawQs.isEmpty) return null;
    final questions = <Question>[];
    for (var i = 0; i < rawQs.length; i++) {
      final q = rawQs[i];
      if (q is! Map) continue;
      final rawOpts = q['options'] ?? q['opts'];
      final opts = (rawOpts is List)
          ? rawOpts.map((e) => e.toString()).toList()
          : <String>[];
      final rawType = (q['type'] ?? 'mcq').toString().toLowerCase();
      final qType = switch (rawType) {
        'numeric' || 'numerical' || 'integer' => QuestionType.numeric,
        'multicorrect' ||
        'multi_correct' ||
        'multi' => QuestionType.multiCorrect,
        _ => QuestionType.mcq,
      };
      if (qType != QuestionType.numeric && opts.length < 2) continue;
      final safeOpts = opts.isNotEmpty || qType == QuestionType.numeric
          ? opts
          : const ['Numeric'];
      List<int>? correctIndices;
      if (q['correctIndices'] is List) {
        correctIndices = (q['correctIndices'] as List)
            .map((e) => int.tryParse(e.toString()))
            .whereType<int>()
            .where((idx) => idx >= 0 && idx < safeOpts.length)
            .toList();
      }
      List<String>? optionsHi;
      if (q['optionsHi'] is List) {
        optionsHi = (q['optionsHi'] as List).map((e) => e.toString()).toList();
      }
      final qImg = _resolveMediaUrl(q['imageUrl'] ?? q['img']);
      List<String?>? optImgs;
      final rawOptImgs = q['optionImageUrls'] ?? q['optImgs'];
      if (rawOptImgs is List) {
        optImgs = rawOptImgs.map((e) {
          final u = _resolveMediaUrl(e);
          return u.isEmpty ? null : u;
        }).toList();
      }
      final embedded = q['optionImages'];
      final optBytes = embedded is List
          ? embedded.map(_inlineMedia).toList()
          : optImgs
                ?.map(
                  (v) => v != null && v.startsWith('data:')
                      ? _inlineMedia(v)
                      : null,
                )
                .toList();
      optImgs = optImgs
          ?.map((v) => v != null && v.startsWith('data:') ? null : v)
          .toList();
      final expImg = _resolveMediaUrl(q['explanationImageUrl'] ?? q['expImg']);
      final correctRaw = (q['correctIndex'] ?? q['ans']) as num?;
      questions.add(
        Question(
          id: q['id']?.toString() ?? '${raw['id']}-q-$i',
          chapter: (q['chapter'] ?? q['topic'] ?? '').toString(),
          difficulty: (q['difficulty'] ?? '').toString(),
          subject: (q['subject'] ?? q['subj'] ?? 'General').toString(),
          text: (q['text'] ?? q['q'] ?? 'Question ${i + 1}').toString(),
          textHi: q['textHi']?.toString(),
          options: safeOpts,
          optionsHi: optionsHi,
          correctIndex: (correctRaw?.toInt() ?? 0).clamp(
            0,
            safeOpts.isEmpty ? 0 : safeOpts.length - 1,
          ),
          correctIndices: correctIndices,
          numericAnswer: (q['numericAnswer'] as num?)?.toDouble(),
          type: qType,
          explanation:
              (q['explanation'] ?? q['exp'] ?? 'Synced from PaperOne server.')
                  .toString(),
          marks: (q['marks'] as num?)?.toDouble() ?? 4,
          negativeMarks: (q['negativeMarks'] as num?)?.toDouble() ?? 1,
          topperSeconds: (q['topperSeconds'] as num?)?.toInt() ?? 24,
          imageBytes: _inlineMedia(
            q['imageBytes'] ?? (qImg.startsWith('data:') ? qImg : null),
          ),
          explanationImageBytes: _inlineMedia(
            q['explanationImageBytes'] ??
                (expImg.startsWith('data:') ? expImg : null),
          ),
          optionImages: optBytes?.any((e) => e != null) == true
              ? optBytes
              : null,
          imageUrl: qImg.isEmpty || qImg.startsWith('data:') ? null : qImg,
          optionImageUrls: optImgs,
          explanationImageUrl: expImg.isEmpty || expImg.startsWith('data:')
              ? null
              : expImg,
          sourceImageUrl: (() {
            final u = _resolveMediaUrl(q['sourceImage'] ?? q['originalImage']);
            return u.isEmpty ? null : u;
          })(),
          passageText: q['passageText']?.toString(),
          passageImageUrl: (() {
            final u = _resolveMediaUrl(q['passageImage']);
            return u.isEmpty ? null : u;
          })(),
          contentBlocks: q['contentBlocks'] is List
              ? (q['contentBlocks'] as List)
                    .whereType<Map>()
                    .map((m) => Map<String, dynamic>.from(m))
                    .toList()
              : null,
          optionBlocks: q['optionBlocks'] is List
              ? (q['optionBlocks'] as List)
                    .map(
                      (ob) => ob is Map && ob['content'] is List
                          ? (ob['content'] as List)
                                .whereType<Map>()
                                .map((m) => Map<String, dynamic>.from(m))
                                .toList()
                          : <Map<String, dynamic>>[],
                    )
                    .toList()
              : null,
          solutionBlocks: q['solutionBlocks'] is List
              ? (q['solutionBlocks'] as List)
                    .whereType<Map>()
                    .map((m) => Map<String, dynamic>.from(m))
                    .toList()
              : null,
          verificationStatus: q['verificationStatus']?.toString(),
        ),
      );
    }
    if (questions.isEmpty) return null;
    final catStr = (raw['category'] ?? raw['cat'] ?? 'full')
        .toString()
        .toLowerCase();
    final cat = switch (catStr) {
      'live' => TestCategory.live,
      'pyq' => TestCategory.pyq,
      'sectional' || 'drill' => TestCategory.sectional,
      _ => TestCategory.fullMock,
    };
    Map<String, int>? sectionalMinutes;
    if (raw['sectionalMinutes'] is Map) {
      final map = <String, int>{};
      (raw['sectionalMinutes'] as Map).forEach((k, v) {
        final mins = int.tryParse(v.toString());
        if (mins != null && mins > 0) map[k.toString()] = mins;
      });
      if (map.isNotEmpty) sectionalMinutes = map;
    }
    Map<String, double>? subjectCutoffs;
    if (raw['subjectCutoffs'] is Map) {
      final map = <String, double>{};
      (raw['subjectCutoffs'] as Map).forEach((k, v) {
        final val = double.tryParse(v.toString());
        if (val != null) map[k.toString()] = val;
      });
      if (map.isNotEmpty) subjectCutoffs = map;
    }
    final unlockStr = (raw['unlockAt'] ?? raw['schedule'] ?? '')
        .toString()
        .trim();
    final unlockAt = unlockStr.isEmpty ? null : DateTime.tryParse(unlockStr);
    return MockTest(
      id:
          raw['id']?.toString() ??
          'rem-${DateTime.now().millisecondsSinceEpoch}',
      title: raw['title']?.toString() ?? 'Synced Mock Test',
      description: (raw['description'] ?? raw['desc'] ?? '').toString().trim(),
      examId: (raw['examId'] ?? raw['exam'] ?? 'jee').toString().toLowerCase(),
      subExam: (raw['subExam'] ?? raw['sub_exam'] ?? '').toString().trim(),
      tier: (raw['tier'] ?? raw['stage'] ?? '').toString().trim(),
      seriesTitle: (raw['seriesTitle'] ?? raw['series_title'] ?? '')
          .toString()
          .trim(),
      yearTag: (raw['yearTag'] ?? raw['year_tag'] ?? '').toString().trim(),
      shiftTag: (raw['shiftTag'] ?? raw['shift_tag'] ?? '').toString().trim(),
      isPro: raw['isPro'] == true || raw['is_pro'] == 1,
      unlockAt: unlockAt,
      sectionalMinutes: sectionalMinutes,
      subjectCutoffs: subjectCutoffs,
      categorySection: (raw['categorySection'] ?? '').toString().trim(),
      template: (raw['template'] ?? '').toString().trim(),
      mode: (raw['mode'] ?? '').toString().trim(),
      language: (raw['language'] ?? '').toString().trim(),
      syllabus: (raw['syllabus'] ?? '').toString().trim(),
      displayOrder: (raw['displayOrder'] is num)
          ? (raw['displayOrder'] as num).toInt()
          : int.tryParse((raw['displayOrder'] ?? '0').toString()) ?? 0,
      optionalSections: (raw['optionalSections'] is List)
          ? (raw['optionalSections'] as List).map((e) => e.toString()).toList()
          : const [],
      category: cat,
      durationMinutes:
          (raw['durationMinutes'] as num?)?.toInt() ??
          (raw['mins'] as num?)?.toInt() ??
          (questions.length * 2),
      totalMarks:
          (raw['totalMarks'] as num?)?.toInt() ??
          (raw['marks'] as num?)?.toInt() ??
          questions.fold<double>(0, (sum, q) => sum + q.marks).round(),
      difficulty: (raw['difficulty'] ?? raw['level'] ?? 'Admin Set').toString(),
      attemptsLabel: raw['attemptsLabel']?.toString() ?? 'Live synced',
      syllabusTag: raw['syllabusTag']?.toString() ?? 'Admin Sync',
      questions: questions,
      isCustom: true,
    );
  }

  final List<ExamTarget> _taxonomy = [];
  List<ExamTarget> get availableExams =>
      _taxonomy.isNotEmpty ? List.unmodifiable(_taxonomy) : MockData.exams;

  ExamTarget examById(String id) => availableExams.firstWhere(
    (e) => e.id == id,
    orElse: () => availableExams.first,
  );

  List<String> subExamsFor(String examId) {
    final target = examById(examId);
    final merged = <String>{...target.subExams};
    for (final t in allTests) {
      if (t.examId == examId && t.subExam.trim().isNotEmpty) {
        merged.add(t.subExam.trim());
      }
    }
    return merged.toList();
  }

  List<String> stagesFor(String examId) {
    final target = examById(examId);
    final merged = <String>{...target.stages};
    for (final t in allTests) {
      if (t.examId == examId && t.tier.trim().isNotEmpty) {
        merged.add(t.tier.trim());
      }
    }
    return merged.toList();
  }

  final Set<String> _pinnedSeriesIds = {};
  Set<String> get pinnedSeriesIds => _pinnedSeriesIds;
  bool isSeriesPinned(String key) => _pinnedSeriesIds.contains(key);
  void togglePinSeries(String key) {
    triggerHaptic('select');
    if (_pinnedSeriesIds.contains(key)) {
      _pinnedSeriesIds.remove(key);
    } else {
      _pinnedSeriesIds.add(key);
    }
    notifyListeners();
  }

  Future<bool> saveTaxonomyExam({
    required String id,
    required String shortName,
    required String name,
    required String subtitle,
    required List<String> subExams,
    required List<String> stages,
    int daysLeft = 90,
    required String adminPin,
  }) async {
    final cleanId = id.toLowerCase().trim().replaceAll(
      RegExp(r'[^a-z0-9_-]+'),
      '-',
    );
    if (cleanId.isEmpty) return false;
    final next = ExamTarget(
      id: cleanId,
      shortName: shortName.trim().isEmpty
          ? cleanId.toUpperCase()
          : shortName.trim(),
      name: name.trim().isEmpty ? shortName.trim() : name.trim(),
      subtitle: subtitle.trim().isEmpty ? 'Competitive Exam' : subtitle.trim(),
      subExams: subExams.where((e) => e.trim().isNotEmpty).toList(),
      stages: stages.where((e) => e.trim().isNotEmpty).toList(),
      daysLeft: daysLeft,
    );
    final list = List<ExamTarget>.from(
      _taxonomy.isNotEmpty ? _taxonomy : MockData.exams,
    );
    final idx = list.indexWhere((e) => e.id == cleanId);
    if (idx >= 0) {
      list[idx] = next;
    } else {
      list.add(next);
    }
    _taxonomy
      ..clear()
      ..addAll(list);
    notifyListeners();
    final res = await _api.postJson(
      '/api/taxonomy',
      {
        'id': next.id,
        'short': next.shortName,
        'name': next.name,
        'subtitle': next.subtitle,
        'subExams': next.subExams,
        'stages': next.stages,
        'daysLeft': next.daysLeft,
      },
      headers: {'x-admin-pin': adminPin},
    );
    return res.status >= 200 && res.status < 300;
  }

  BatchCourse? _parseRemoteBatch(dynamic raw) {
    if (raw is! Map) return null;
    final id = raw['id']?.toString().trim() ?? '';
    final title = raw['title']?.toString().trim() ?? '';
    if (id.isEmpty || title.isEmpty || raw['isActive'] == false) return null;
    final examId = raw['examId']?.toString().trim().toLowerCase() ?? 'general';
    final faculty = raw['faculty']?.toString().trim() ?? 'PaperOne Faculty';
    final initials = faculty
        .split(RegExp(r'\s+'))
        .where((w) => w.isNotEmpty)
        .take(2)
        .map((w) => w[0].toUpperCase())
        .join();
    final subjects = (raw['subjects'] is List)
        ? (raw['subjects'] as List).map((e) => e.toString()).where((s) => s.trim().isNotEmpty).toList()
        : <String>['General'];
    final plans = (raw['plans'] is List)
        ? (raw['plans'] as List).whereType<Map>().map((p) => Map<String, dynamic>.from(p)).toList()
        : <Map<String, dynamic>>[];
    final hw = (raw['homework'] is List)
        ? (raw['homework'] as List).whereType<Map>().map((h) => Map<String, dynamic>.from(h)).toList()
        : <Map<String, dynamic>>[];
    final anns = (raw['announcements'] is List)
        ? (raw['announcements'] as List).whereType<Map>().map((a) => Map<String, dynamic>.from(a)).toList()
        : <Map<String, dynamic>>[];
    final faqs = (raw['faqs'] is List)
        ? (raw['faqs'] as List).whereType<Map>().map((f) => Map<String, dynamic>.from(f)).toList()
        : <Map<String, dynamic>>[];
    final highlights = (raw['highlights'] is List)
        ? (raw['highlights'] as List).map((e) => e.toString()).where((s) => s.trim().isNotEmpty).toList()
        : <String>[];
    final attachedTestIds = (raw['attachedTestIds'] is List)
        ? (raw['attachedTestIds'] as List).map((e) => e.toString()).where((s) => s.trim().isNotEmpty).toList()
        : <String>[];
    final price = (raw['price'] as num?)?.round() ?? 0;
    final originalPrice = plans.isNotEmpty
        ? plans
            .map((p) => (p['price'] as num?)?.round() ?? 0)
            .fold<int>(price, (a, b) => b > a ? b : a)
        : price;
    final fallback = MockData.batches.where((b) => b.id == id).firstOrNull;
    final rawLectures = raw['lectures'] is List ? raw['lectures'] as List : const [];
    final parsedLectures = <Lecture>[
      for (var i = 0; i < rawLectures.length; i++)
        if (rawLectures[i] is Map && (rawLectures[i]['title']?.toString().trim().isNotEmpty ?? false))
          Lecture(
            id: rawLectures[i]['id']?.toString() ?? '$id-lec-$i',
            title: rawLectures[i]['title'].toString(),
            duration: rawLectures[i]['duration']?.toString() ?? '',
            subject: rawLectures[i]['subject']?.toString() ?? subjects.first,
            chapter: rawLectures[i]['chapter']?.toString() ?? '',
            faculty: faculty,
            hasDpp: hw.any((h) => h['subject'] == rawLectures[i]['subject']),
            hasNotes: true,
            summary: '',
          ),
    ];
    final lectures = parsedLectures.isNotEmpty
        ? parsedLectures
        : (fallback?.lectures ?? const <Lecture>[]);
    final resolvedDppCount = hw.isNotEmpty
        ? hw.length
        : (fallback?.dppCount ?? 0);
    return BatchCourse(
      id: id,
      title: title,
      subtitle: (raw['subName']?.toString().trim().isNotEmpty ?? false)
          ? raw['subName'].toString().trim()
          : (raw['subtitle']?.toString() ?? ''),
      examId: examId,
      subjects: subjects.isEmpty ? const ['General'] : subjects,
      facultyName: faculty,
      facultyInitials: initials.isEmpty ? 'PO' : initials,
      price: price,
      originalPrice: originalPrice < price ? price : originalPrice,
      isFree: price == 0,
      rating: 4.8,
      studentsLabel: raw['batchMode']?.toString() ?? 'ONLINE',
      dppCount: resolvedDppCount,
      testCount: attachedTestIds.length,
      language: raw['language']?.toString() ?? 'Bilingual',
      startDate: raw['startDate']?.toString() ?? '',
      lectures: lectures,
      batchCode: raw['batchCode']?.toString() ?? '',
      batchType: raw['batchType']?.toString() ?? 'REGULAR',
      batchMode: raw['batchMode']?.toString() ?? 'ONLINE',
      thumbnailUrl: raw['thumbnailUrl']?.toString() ?? '',
      highlights: highlights,
      attachedTestIds: attachedTestIds,
      plans: plans,
      homework: hw,
      announcements: anns,
      faqs: faqs,
    );
  }

  void _pushInAppAndSystemAlert({
    required String id,
    required String title,
    required String body,
    required String category,
    required int targetTab,
    required bool notifySystem,
  }) {
    if (!_dismissedNotificationIds.contains(id) &&
        !_notifications.any((n) => n.id == id)) {
      _notifications.insert(
        0,
        AppNotification(
          id: id,
          title: title,
          body: body,
          category: category,
          timeAgo: isHindi ? 'अभी' : 'Just now',
          targetTab: targetTab,
          isRead: false,
        ),
      );
    }
    if (notifySystem) {
      unawaited(
        LiveNotifications.show(
          key: id,
          title: title,
          body: body,
          payload: 'tab:$targetTab',
        ),
      );
    }
  }

  void _applyLiveAnnouncement(String text, {bool pushBanner = true}) {
    final cleaned = text.trim();
    if (cleaned.isEmpty) return;
    final changed = cleaned != _announcement || cleaned != _lastNotifiedAnnouncement;
    _announcement = cleaned;
    if (changed && pushBanner) {
      _lastNotifiedAnnouncement = cleaned;
      _liveAnnouncementBanner = cleaned;
      final nid = 'ann-${sha256.convert(utf8.encode(cleaned)).toString().substring(0, 10)}';
      _pushInAppAndSystemAlert(
        id: nid,
        title: isHindi ? 'PaperOne घोषणा' : 'PaperOne Announcement',
        body: cleaned,
        category: 'Announcement',
        targetTab: 0,
        notifySystem: true,
      );
    } else if (_lastNotifiedAnnouncement.isEmpty) {
      _lastNotifiedAnnouncement = cleaned;
    }
  }

  void ensureLiveStream() {
    if (_disposed || _liveSub != null || !_serverOnline) return;
    final origin = serverUrl;
    _liveSub = _api.streamEvents().listen(
      (evt) {
        if (_disposed || origin != serverUrl) return;
        final type = evt['type']?.toString() ?? '';
        if (type == 'hello') {
          if (!_liveConnected) {
            _liveConnected = true;
            notifyListeners();
          }
          return;
        }
        if (type == 'announcement' && evt['text'] is String) {
          _applyLiveAnnouncement(evt['text'] as String, pushBanner: true);
          notifyListeners();
          return;
        }
        if (const {'batches', 'tests', 'taxonomy', 'policy', 'layout', 'doubts'}.contains(type)) {
          unawaited(syncFromServer());
        }
      },
      onDone: () {
        _liveSub = null;
        if (_liveConnected) {
          _liveConnected = false;
          notifyListeners();
        }
        _scheduleLiveReconnect();
      },
      onError: (_) {
        _liveSub = null;
        if (_liveConnected) {
          _liveConnected = false;
          notifyListeners();
        }
        _scheduleLiveReconnect();
      },
      cancelOnError: true,
    );
  }

  void _scheduleLiveReconnect() {
    if (_disposed || _liveReconnectTimer != null || !_serverOnline) return;
    _liveReconnectTimer = Timer(const Duration(seconds: 6), () {
      _liveReconnectTimer = null;
      ensureLiveStream();
    });
  }

  Future<bool> syncFromServer() async {
    if (_disposed) return false;
    _isSyncing = true;
    notifyListeners();
    try {
      unawaited(syncProgress());
      pdfs.refresh();
      final origin = serverUrl;
      final boot = await _api.getJson('/api/bootstrap');
      if (_disposed || origin != serverUrl) return false;
      if (boot == null || boot['tests'] is! List || boot['taxonomy'] is! List) {
        if (_serverOnline) _serverOnline = false;
        return false;
      }
      _serverOnline = true;
      final nextLayout = StudentLayout.parse(boot['presentation']);
      if (nextLayout != null && nextLayout.revision >= layout.revision) {
        _layout = nextLayout;
      }
      final rawTax = boot['taxonomy'];
      if (rawTax is List && rawTax.isNotEmpty) {
        final parsedTax = <ExamTarget>[];
        for (final item in rawTax) {
          if (item is! Map) continue;
          final id = item['id']?.toString().trim() ?? '';
          if (id.isEmpty) continue;
          parsedTax.add(
            ExamTarget(
              id: id,
              shortName: item['short']?.toString() ?? id.toUpperCase(),
              name: item['name']?.toString() ?? id.toUpperCase(),
              subtitle: item['subtitle']?.toString() ?? 'Competitive Exam',
              daysLeft: (item['daysLeft'] as num?)?.toInt() ?? 90,
              learners: item['learners']?.toString() ?? '',
              subExams: (item['subExams'] is List)
                  ? (item['subExams'] as List).map((e) => e.toString()).toList()
                  : const [],
              stages: (item['stages'] is List)
                  ? (item['stages'] as List).map((e) => e.toString()).toList()
                  : const [],
            ),
          );
        }
        if (parsedTax.isNotEmpty) {
          _taxonomy
            ..clear()
            ..addAll(parsedTax);
        }
      }
      final rawVersion = (boot['version'] as num?)?.toInt() ?? 0;
      if (rawVersion > 0) _lastServerVersion = rawVersion;
      final isFirstSnapshot =
          _seenRemoteBatchIds.isEmpty &&
          _seenRemoteTestIds.isEmpty &&
          _seenBatchAnnIds.isEmpty;
      final rawBatches = boot['batches'];
      if (rawBatches is List) {
        final parsedBatches = rawBatches.map(_parseRemoteBatch).whereType<BatchCourse>().toList();
        if (isFirstSnapshot) {
          for (final b in parsedBatches) {
            _seenRemoteBatchIds.add(b.id);
            for (final a in b.announcements) {
              final aid = '${b.id}:${a['id'] ?? a['title'] ?? ''}';
              if (aid.isNotEmpty) _seenBatchAnnIds.add(aid);
            }
          }
        } else {
          for (final b in parsedBatches) {
            if (_seenRemoteBatchIds.add(b.id)) {
              _pushInAppAndSystemAlert(
                id: 'batch-new-${b.id}',
                title: isHindi ? 'नया बैच शुरू!' : 'New Batch Launched',
                body: '${b.title} · ${b.isFree ? (isHindi ? "मुफ़्त" : "Free") : "₹${b.price}"}',
                category: 'Batch',
                targetTab: 1,
                notifySystem: true,
              );
            }
            for (final a in b.announcements) {
              final aid = '${b.id}:${a['id'] ?? a['title'] ?? ''}';
              if (aid.isEmpty || !_seenBatchAnnIds.add(aid)) continue;
              final aTitle = a['title']?.toString().trim() ?? '';
              final aBody = a['body']?.toString().trim() ?? '';
              final combined = aTitle.isNotEmpty && aBody.isNotEmpty
                  ? '$aTitle — $aBody'
                  : (aTitle.isNotEmpty ? aTitle : aBody);
              if (combined.isNotEmpty) {
                _pushInAppAndSystemAlert(
                  id: 'bann-${sha256.convert(utf8.encode(aid)).toString().substring(0, 10)}',
                  title: b.title,
                  body: combined,
                  category: 'Batch',
                  targetTab: 1,
                  notifySystem: true,
                );
              }
            }
          }
        }
        _remoteBatches
          ..clear()
          ..addAll(parsedBatches);
      }
      final ann = boot['announcement'];
      if (ann is String && ann.trim().isNotEmpty) {
        _applyLiveAnnouncement(ann, pushBanner: !isFirstSnapshot || _lastCatalogSync != null);
      }
      final rawTests = boot['tests'];
      if (rawTests is List) {
        final parsedTests = rawTests
            .map(_parseRemoteTest)
            .whereType<MockTest>()
            .toList();
        if (isFirstSnapshot) {
          for (final t in parsedTests) {
            _seenRemoteTestIds.add(t.id);
          }
        } else {
          for (final t in parsedTests) {
            if (_seenRemoteTestIds.add(t.id)) {
              _pushInAppAndSystemAlert(
                id: 'test-new-${t.id}',
                title: isHindi ? 'नया मॉक टेस्ट लाइव!' : 'New Mock Test Live',
                body: '${t.title} · ${t.durationMinutes} min',
                category: 'Tests',
                targetTab: 2,
                notifySystem: true,
              );
            }
          }
        }
        _publishedPaperIds = parsedTests.map((test) => test.id).toSet();
        _remoteTests
          ..clear()
          ..addAll(parsedTests);
      }
      _lastCatalogSync = DateTime.now();
      ensureLiveStream();
      _startLiveVersionWatcher();
      notifyListeners();
      final doubtsRes = await _api.getJson('/api/doubts');
      if (_disposed || origin != serverUrl) return false;
      final remoteDoubts = doubtsRes?['doubts'];
      if (remoteDoubts is List && remoteDoubts.isNotEmpty) {
        final parsed = <DoubtItem>[];
        for (final item in remoteDoubts) {
          if (item is! Map) continue;
          final author = item['author']?.toString() ?? 'Student';
          final initials = author
              .trim()
              .split(RegExp(r'\s+'))
              .where((w) => w.isNotEmpty)
              .take(2)
              .map((w) => w[0].toUpperCase())
              .join();
          parsed.add(
            DoubtItem(
              id: item['id']?.toString() ?? 'd-${parsed.length}',
              author: author,
              authorInitials: initials.isEmpty ? 'ST' : initials,
              subject: item['subject']?.toString() ?? 'General',
              question: item['question']?.toString() ?? '',
              answer: item['answer']?.toString() ?? 'Pending mentor reply.',
              answeredBy: 'PaperOne Faculty',
              timeAgo: 'Synced',
              upvotes: 1,
              isResolved: true,
            ),
          );
        }
        if (parsed.isNotEmpty) {
          _doubts
            ..clear()
            ..addAll(parsed)
            ..addAll(MockData.initialDoubts);
        }
      }
      return true;
    } finally {
      _isSyncing = false;
      if (!_disposed) notifyListeners();
    }
  }

  Future<({MockTest? test, String? error})> generateAiMockTest({
    String? focus,
    required String topic,
    int count = 4,
    String difficulty = 'Moderate',
  }) async {
    final res = await _api.postJson('/api/ai/generate-test', {
      'focus': ?focus,
      'topic': topic,
      'exam': selectedExamId,
      'count': count,
      'difficulty': difficulty,
    }, timeout: const Duration(seconds: 40));
    final raw = res.data?['test'];
    final test = _parseRemoteTest(raw);
    if (test != null) {
      _serverOnline = true;
      _customTests.insert(0, test);
      notifyListeners();
      return (test: test, error: null);
    }
    return (
      test: null,
      error: res.error ?? 'Could not generate OneAI mock test.',
    );
  }

  final List<({String role, String content})> _aiMessages = [];
  List<({String role, String content})> get aiMessages =>
      List.unmodifiable(_aiMessages);

  bool _oneAiBusy = false;
  bool get oneAiBusy => _oneAiBusy;
  String? _oneAiError;
  String? get oneAiError => _oneAiError;

  final ValueNotifier<int> oneAiRevision = ValueNotifier<int>(0);
  Timer? _aiStreamTick;
  void _bumpAiUi() {
    if (!_disposed) oneAiRevision.value++;
  }

  void clearAiChat() {
    if (_oneAiBusy) return;
    _oneAiError = null;
    triggerHaptic('light');
    _aiMessages.clear();
    _bumpAiUi();
    notifyListeners();
  }

  final List<Flashcard> _customFlashcards = [];
  List<Flashcard> get customFlashcards => List.unmodifiable(_customFlashcards);
  List<Flashcard> get allFlashcards => [
    ..._customFlashcards,
    ...MockData.flashcards,
  ];

  Future<({int added, String? error})> generateAiFlashcards({
    required String topic,
    int count = 4,
  }) async {
    final res = await _api.postJson('/api/ai/generate-flashcards', {
      'topic': topic,
      'exam': selectedExam.shortName,
      'count': count,
    }, timeout: const Duration(seconds: 25));
    final raw = res.data?['cards'];
    if (raw is List && raw.isNotEmpty) {
      final created = <Flashcard>[];
      for (final item in raw) {
        if (item is! Map || item['front'] is! String) continue;
        created.add(
          Flashcard(
            id:
                item['id']?.toString() ??
                'ai-fc-${DateTime.now().millisecondsSinceEpoch}-${created.length}',
            subject: item['subject']?.toString() ?? topic,
            topic: item['topic']?.toString() ?? topic,
            front: item['front'].toString(),
            formula: item['formula']?.toString() ?? 'Key Concept',
            back: item['back']?.toString() ?? '',
          ),
        );
      }
      if (created.isNotEmpty) {
        _serverOnline = true;
        _customFlashcards.insertAll(0, created);
        notifyListeners();
        return (added: created.length, error: null);
      }
    }
    return (added: 0, error: res.error ?? 'Could not generate flashcards.');
  }

  MockTest? _sessionPaper;
  Map<String, dynamic>? _savedTestSession;
  Map<String, dynamic>? get savedTestSession => _savedTestSession;

  void saveTestProgress({
    required String testId,
    required int index,
    required int remainingSeconds,
    required Map<int, int> answers,
    required Set<int> marked,
    Set<int> visited = const {},
    Map<String, dynamic> settings = const {},
    required Map<int, String> numericAnswers,
    Map<int, Set<int>>? multiAnswers,
    Map<int, int> questionSeconds = const {},
    Map<String, int> sectionSeconds = const {},
    int violations = 0,
    bool refresh = false,
  }) {
    if (_sessionPaper?.id != testId) {
      _sessionPaper = _remoteTests.where((t) => t.id == testId).firstOrNull;
    }
    _savedTestSession = {
      'testId': testId,
      'index': index,
      'remainingSeconds': remainingSeconds,
      'questionSeconds': questionSeconds.map((k, v) => MapEntry('$k', v)),
      'sectionSeconds': Map.of(sectionSeconds),
      'violations': violations,
      'answers': answers.map((k, v) => MapEntry('$k', v)),
      'marked': marked.toList(),
      'visited': visited.toList(),
      'settings': settings,
      'numericAnswers': numericAnswers.map((k, v) => MapEntry('$k', v)),
      if (multiAnswers != null && multiAnswers.isNotEmpty)
        'multiAnswers': multiAnswers.map((k, v) => MapEntry('$k', v.toList())),
      'savedAt': DateTime.now().toIso8601String(),
    };
    if (refresh) {
      notifyListeners();
    } else {
      _persistSoon();
    }
  }

  void clearSavedTestProgress() {
    if (_savedTestSession == null) return;
    _savedTestSession = null;
    _sessionPaper = null;
    notifyListeners();
  }

  Future<String?> sendAiMessage(
    String text, {
    bool retryExisting = false,
  }) async {
    if (_oneAiBusy || text.trim().isEmpty) return null;
    _oneAiBusy = true;
    _oneAiError = null;
    try {
      _oneAiError = await _requestAiReply(text.trim(), retryExisting);
    } catch (_) {
      if (_aiMessages.isNotEmpty &&
          _aiMessages.last.role == 'assistant' &&
          _aiMessages.last.content.isEmpty) {
        _aiMessages.removeLast();
      }
      _oneAiError = 'OneAI is unavailable. Please try again.';
    } finally {
      _aiStreamTick?.cancel();
      _aiStreamTick = null;
      _oneAiBusy = false;
      _bumpAiUi();
      notifyListeners();
    }
    return _oneAiError;
  }

  Future<String?> _requestAiReply(String clean, bool retryExisting) async {
    final alreadyQueued =
        retryExisting &&
        _aiMessages.isNotEmpty &&
        _aiMessages.last.role == 'user' &&
        _aiMessages.last.content == clean;
    if (!alreadyQueued) _aiMessages.add((role: 'user', content: clean));
    // Send only the last 6 messages for faster Time-To-First-Token.
    final recentStart = _aiMessages.length > 6 ? _aiMessages.length - 6 : 0;
    final historyPayload = {
      'exam': selectedExam.shortName,
      'messages': _aiMessages
          .skip(recentStart)
          .map((m) => {'role': m.role, 'content': m.content})
          .toList(),
    };
    final assistantIdx = _aiMessages.length;
    _aiMessages.add((role: 'assistant', content: ''));
    _bumpAiUi();

    var streamedAny = false;
    final buffer = StringBuffer();
    void flushChunk() {
      if (buffer.isEmpty ||
          assistantIdx >= _aiMessages.length ||
          _aiMessages[assistantIdx].role != 'assistant') {
        return;
      }
      final cur = _aiMessages[assistantIdx].content;
      _aiMessages[assistantIdx] = (
        role: 'assistant',
        content: cur + buffer.toString(),
      );
      buffer.clear();
      _bumpAiUi();
    }

    try {
      await for (final delta in _api.streamPostChat(historyPayload)) {
        if (assistantIdx >= _aiMessages.length ||
            _aiMessages[assistantIdx].role != 'assistant') {
          _aiStreamTick?.cancel();
          _aiStreamTick = null;
          return null;
        }
        streamedAny = true;
        _serverOnline = true;
        buffer.write(delta);
        if (_aiStreamTick == null) {
          flushChunk();
          _aiStreamTick = Timer(const Duration(milliseconds: 36), () {
            _aiStreamTick = null;
            flushChunk();
          });
        }
      }
    } catch (_) {
      // Fallback below
    } finally {
      _aiStreamTick?.cancel();
      _aiStreamTick = null;
      flushChunk();
    }

    if (assistantIdx >= _aiMessages.length ||
        _aiMessages[assistantIdx].role != 'assistant') {
      return null;
    }

    if (streamedAny && _aiMessages[assistantIdx].content.trim().isNotEmpty) {
      return null;
    }

    // Fallback to standard JSON endpoint if SSE stream is unavailable
    _aiMessages.removeAt(assistantIdx);
    final res = await _api.postJson(
      '/api/ai/chat',
      historyPayload,
      timeout: const Duration(seconds: 12),
    );
    if (res.data?['reply'] is String) {
      _serverOnline = true;
      _aiMessages.add((
        role: 'assistant',
        content: res.data!['reply'] as String,
      ));
      _bumpAiUi();
      return null;
    }
    _bumpAiUi();
    return res.error ?? 'Could not get OneAI response.';
  }

  ThemeMode _themeMode = ThemeMode.system;
  ThemeMode get themeMode => _themeMode;
  bool get isDark {
    if (_themeMode == ThemeMode.dark) return true;
    if (_themeMode == ThemeMode.light) return false;
    return WidgetsBinding.instance.platformDispatcher.platformBrightness ==
        Brightness.dark;
  }

  bool _hapticsEnabled = true;
  bool get hapticsEnabled => _hapticsEnabled;

  bool _remindersEnabled = false;
  bool get remindersEnabled => _remindersEnabled;

  bool _showFloatingAi = true;
  bool get showFloatingAi => _showFloatingAi;

  bool _hasChosenCohort = false;
  bool get hasChosenCohort => _hasChosenCohort;

  void triggerHaptic([String kind = 'select']) {
    if (!_hapticsEnabled) return;
    switch (kind) {
      case 'light':
        HapticFeedback.lightImpact();
      case 'medium':
        HapticFeedback.mediumImpact();
      case 'heavy':
        HapticFeedback.heavyImpact();
      default:
        HapticFeedback.selectionClick();
    }
  }

  void toggleHaptics([bool? on]) {
    _hapticsEnabled = on ?? !_hapticsEnabled;
    if (_hapticsEnabled) HapticFeedback.mediumImpact();
    notifyListeners();
  }

  String? reminderIssue;
  Future<void> toggleReminders([bool? on]) async {
    triggerHaptic('select');
    final wanted = on ?? !_remindersEnabled;
    _remindersEnabled = wanted && await RevisionReminders.enable();
    reminderIssue = wanted && !_remindersEnabled
        ? 'Allow notifications for PaperOne in phone settings.'
        : null;
    if (!await RevisionReminders.refresh(
      _remindersEnabled ? _mistakes : const [],
      isHindi,
    )) {
      reminderIssue = 'Could not update reminders. Try again.';
      _remindersEnabled = false;
    }
    notifyListeners();
  }

  void _syncReminders() {
    if (_remindersEnabled && _isAuthenticated) {
      RevisionReminders.refresh(_mistakes, isHindi);
    }
  }

  void toggleFloatingAi([bool? on]) {
    triggerHaptic('select');
    _showFloatingAi = on ?? !_showFloatingAi;
    notifyListeners();
  }

  void confirmCohort([String? examId]) {
    triggerHaptic('medium');
    if (examId != null) _selectedExamId = examId;
    _hasChosenCohort = true;
    _change('exam', _selectedExamId);
    notifyListeners();
  }

  void resetCohortOnboarding() {
    triggerHaptic('medium');
    _hasChosenCohort = false;
    notifyListeners();
  }

  void setThemeMode(ThemeMode mode) {
    if (_themeMode == mode) return;
    triggerHaptic('light');
    _themeMode = mode;
    notifyListeners();
  }

  static const _planTitles = [
    'Watch a lecture',
    'Solve today’s DPP',
    'Revise one topic',
  ];
  String _planDate = _today;
  final Map<String, Set<int>> _planChecks = {};
  List<({String title, bool done})> get dailyMissions => [
    for (final (i, title) in _planTitles.indexed)
      (
        title: title,
        done:
            _planDate == _today &&
            (_planChecks[selectedExamId]?.contains(i) ?? false),
      ),
  ];

  void toggleDailyMission(int idx) {
    if (idx < 0 || idx >= _planTitles.length) return;
    if (_planDate != _today) {
      _planDate = _today;
      _planChecks.clear();
    }
    final checks = _planChecks.putIfAbsent(selectedExamId, () => <int>{});
    if (!checks.add(idx)) checks.remove(idx);
    _change('task:$_today:$selectedExamId:$idx', checks.contains(idx));
    _recordActivity(DateTime.now());
    triggerHaptic(checks.contains(idx) ? 'medium' : 'light');
    notifyListeners();
  }

  final Map<String, String> _customExamDates = {};

  DateTime? get customExamDate {
    final raw = _customExamDates[_selectedExamId];
    return raw == null ? null : DateTime.tryParse(raw);
  }

  void setCustomExamDate(DateTime? date) {
    triggerHaptic('select');
    if (date == null) {
      _customExamDates.remove(_selectedExamId);
    } else {
      final clean = DateTime(date.year, date.month, date.day);
      _customExamDates[_selectedExamId] = clean.toIso8601String();
    }
    notifyListeners();
  }

  int get examDaysLeft {
    final custom = customExamDate;
    if (custom == null) return selectedExam.daysLeft;
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final target = DateTime(custom.year, custom.month, custom.day);
    final diff = target.difference(today).inDays;
    return diff < 0 ? 0 : diff;
  }

  bool _isAuthenticated = false;
  bool get isAuthenticated => _isAuthenticated;

  String _userName = 'Aarav Sharma';
  String get userName => _userName;

  String _userEmail = 'aarav.prep@gmail.com';
  String get userEmail => _userEmail;
  String get localProfile =>
      sha256.convert(utf8.encode(userEmail.trim().toLowerCase())).toString();

  String _selectedExamId = 'jee';
  String get selectedExamId => _selectedExamId;
  ExamTarget get selectedExam => examById(_selectedExamId);

  int _practiceTab = 0;
  int get practiceTab => _practiceTab;

  void openPractice(int tab) {
    _practiceTab = tab;
    _tabIndex = 3;
    triggerHaptic('select');
    notifyListeners();
  }

  int _tabIndex = 0;
  int get tabIndex => _tabIndex;

  final Set<String> _enrolledBatchIds = {'sprint-free'};
  Set<String> get enrolledBatchIds => {
    for (final b in MockData.batches)
      if (isEnrolled(b.id)) b.id,
  };

  final Set<String> _completedLectureIds = {'lec-2', 'lec-3'};
  Set<String> get completedLectureIds => _completedLectureIds;

  final Set<String> _bookmarkedNoteIds = {'n-1'};
  Set<String> get bookmarkedNoteIds => _bookmarkedNoteIds;

  final List<TestAttempt> _attempts = [];
  List<TestAttempt> get attempts => List.unmodifiable(_attempts);

  final List<MockTest> _customTests = [];
  List<MockTest> get customTests => List.unmodifiable(_customTests);
  List<MockTest> get allTests {
    final seen = <String>{};
    final out = <MockTest>[];
    for (final t in [
      ?_sessionPaper,
      ..._customTests,
      ..._remoteTests,
      ..._downloads,
      MilestoneTest02.test,
      ...MockData.mockTests,
    ]) {
      if (seen.add(t.id)) out.add(t);
    }
    return out;
  }

  final List<DoubtItem> _doubts = List<DoubtItem>.from(MockData.initialDoubts);
  List<DoubtItem> get doubts => List.unmodifiable(_doubts);

  final Set<String> _upvotedDoubtIds = {};
  Set<String> get upvotedDoubtIds => _upvotedDoubtIds;

  bool _isHindi = false;
  bool get isHindi => _isHindi;

  bool _hasPassPro = false;
  bool get hasPassPro => _hasPassPro;

  String _passTier = 'free'; // 'free' | 'pro' | 'max'
  String get passTier => _passTier;
  bool get hasPassMax => _passTier == 'max';
  String get passTierLabel => switch (_passTier) {
    'max' => 'Pro Max',
    'pro' => 'Pass Pro',
    _ => 'Free',
  };

  int _streakFreezes = 2;
  int get streakFreezes => _streakFreezes;

  static const List<String> defaultHomeCards = [
    'welcome',
    'program',
    'test',
    'progress',
    'tasks',
  ];
  List<String> _homeCardOrder = List.of(defaultHomeCards);
  List<String> get homeCardOrder => List.unmodifiable([
    'welcome',
    ..._homeCardOrder.where((id) => id != 'welcome'),
  ]);
  final Set<String> _hiddenHomeCards = {};
  Set<String> get hiddenHomeCards => Set.unmodifiable(_hiddenHomeCards);

  List<String> get visibleHomeCards {
    final extras = _homeCardOrder
        .where((id) => id != 'welcome' && !_hiddenHomeCards.contains(id))
        .toList();
    return ['welcome', ...extras];
  }

  void toggleHomeCardVisibility(String cardId) {
    // 'welcome' stays permanently pinned as Card #1.
    if (cardId == 'welcome' || !defaultHomeCards.contains(cardId)) return;
    triggerHaptic('select');
    if (_hiddenHomeCards.contains(cardId)) {
      _hiddenHomeCards.remove(cardId);
    } else {
      _hiddenHomeCards.add(cardId);
    }
    notifyListeners();
  }

  void moveHomeCard(String cardId, int delta) {
    if (cardId == 'welcome') return;
    final ordered = homeCardOrder;
    final idx = ordered.indexOf(cardId);
    final next = idx + delta;
    // Slot 0 is reserved for the pinned 'welcome' card.
    if (idx <= 0 || next < 1 || next >= ordered.length) return;
    triggerHaptic('select');
    final mutable = List.of(ordered);
    final item = mutable.removeAt(idx);
    mutable.insert(next, item);
    _homeCardOrder = mutable;
    notifyListeners();
  }

  void resetHomeCards() {
    triggerHaptic('select');
    _homeCardOrder = List.of(defaultHomeCards);
    _hiddenHomeCards.clear();
    notifyListeners();
  }

  String _announcement =
      'Sunday 10 AM · All India Live Test #09 is open for registration!';
  String get announcement => _announcement;

  final List<MistakeEntry> _mistakes = [];
  List<MistakeEntry> get mistakes => List.unmodifiable(_mistakes);

  int get totalViolations =>
      _attempts.fold<int>(0, (sum, a) => sum + a.violations);

  int get totalLecturesCount {
    final ids = <String>{};
    for (final b in MockData.batches) {
      for (final l in b.lectures) {
        ids.add(l.id);
      }
    }
    return ids.length;
  }

  int get completedLecturesCount => _completedLectureIds.length;

  int get totalChaptersCount {
    final chapters = <String>{};
    for (final b in MockData.batches) {
      for (final l in b.lectures) {
        chapters.add(l.chapter);
      }
    }
    return chapters.length;
  }

  int get completedChaptersCount {
    final chapters = <String>{};
    for (final b in MockData.batches) {
      for (final l in b.lectures) {
        if (_completedLectureIds.contains(l.id)) {
          chapters.add(l.chapter);
        }
      }
    }
    return chapters.length;
  }

  int get totalWatchMinutes {
    var total = 0;
    final seen = <String>{};
    for (final b in MockData.batches) {
      for (final l in b.lectures) {
        if (!_completedLectureIds.contains(l.id) || !seen.add(l.id)) continue;
        final raw = l.duration.toLowerCase();
        final h =
            int.tryParse(
              RegExp(r'(\d+)\s*h').firstMatch(raw)?.group(1) ?? '',
            ) ??
            0;
        final m =
            int.tryParse(
              RegExp(r'(\d+)\s*m').firstMatch(raw)?.group(1) ?? '',
            ) ??
            0;
        total += h * 60 + m;
      }
    }
    total += _attempts.fold<int>(
      0,
      (sum, a) => sum + (a.timeTakenSeconds ~/ 60),
    );
    return total + studiedMinutesToday;
  }

  String get totalWatchTimeLabel {
    final mins = totalWatchMinutes;
    final h = mins ~/ 60;
    final m = mins % 60;
    if (h == 0) return '${m}m';
    return '${h}h ${m}m';
  }

  int get attendancePercent {
    return (activeStudyDaysThisWeek / 7 * 100).round();
  }

  int get totalStudyDays => _activityDays.length;
  int get presentDays => activeStudyDaysThisWeek;
  int get activeStudyDaysThisWeek => List.generate(7, (i) {
    final day = DateTime.now().subtract(Duration(days: 6 - i));
    return hasStudyActivity(day);
  }).where((active) => active).length;

  String _dayKey(DateTime date) =>
      '${date.year.toString().padLeft(4, '0')}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';

  void _recordActivity(DateTime at) {
    if (_activityDays.add(_dayKey(at)) && !_restoring) {
      _change('day:${_dayKey(at)}', true);
    }
    final cutoff = DateTime.now().subtract(const Duration(days: 365));
    _activityDays.removeWhere((day) {
      final date = DateTime.tryParse(day);
      return date == null || date.isBefore(cutoff);
    });
  }

  bool hasStudyActivity(DateTime date) => _activityDays.contains(_dayKey(date));

  int dppsSolvedOn(DateTime date) => _dppHistory[_dayKey(date)]?.length ?? 0;

  void toggleLanguage() {
    triggerHaptic('select');
    _isHindi = !_isHindi;
    notifyListeners();
  }

  void activatePassPro({String tier = 'pro'}) {
    triggerHaptic('medium');
    _passTier = tier == 'max' ? 'max' : 'pro';
    _hasPassPro = true;
    notifyListeners();
  }

  void setPassTier(String tier) {
    triggerHaptic('select');
    if (tier == 'free') {
      _passTier = 'free';
      _hasPassPro = false;
    } else {
      _passTier = tier == 'max' ? 'max' : 'pro';
      _hasPassPro = true;
    }
    notifyListeners();
  }

  void setAnnouncement(String msg) {
    _announcement = msg.trim();
    notifyListeners();
  }

  bool useStreakFreeze() {
    if (_streakFreezes <= 0) return false;
    triggerHaptic('medium');
    _streakFreezes--;
    notifyListeners();
    return true;
  }

  void recordMistakes(
    MockTest test,
    TestAttempt attempt,
    Map<int, int> qSeconds,
  ) {
    for (var i = 0; i < test.questions.length; i++) {
      final q = test.questions[i];
      final grade = attempt.gradeAt(q, i);
      final prior = _mistakes.indexWhere((m) => m.question.id == q.id);
      if (grade.status == AnswerStatus.correct &&
          prior >= 0 &&
          _mistakes[prior].ready) {
        final old = _mistakes[prior];
        if (old.stage >= MistakeEntry.intervals.length - 1) {
          _mistakes.removeAt(prior);
        } else {
          _mistakes[prior] = old.update(level: old.stage + 1);
        }
      }
      if (grade.status == AnswerStatus.correct ||
          grade.status == AnswerStatus.unavailable) {
        continue;
      }
      final tag = switch (grade.status) {
        AnswerStatus.skipped => 'Skipped',
        AnswerStatus.partial => 'Partial credit',
        _ => prior >= 0 ? _mistakes[prior].tag : 'Choose reason',
      };
      _mistakes.removeWhere((m) => m.question.id == q.id);
      _mistakes.insert(
        0,
        MistakeEntry(
          question: q,
          examId: test.examId,
          testTitle: test.title,
          tag: tag,
          userAnswerLabel: grade.response,
          loggedAt: DateTime.now(),
        ),
      );
    }
    _syncReminders();
    notifyListeners();
  }

  void tagMistake(String id, String reason) {
    final i = _mistakes.indexWhere((m) => m.question.id == id);
    if (i < 0) return;
    _mistakes[i] = _mistakes[i].update(reason: reason);
    notifyListeners();
  }

  Future<String> studyHelp(String prompt, {Question? imageQuestion}) async {
    final images = <String>[];
    if (imageQuestion != null) {
      final q = imageQuestion;
      try {
        if (q.imageBytes != null || q.imageUrl?.isNotEmpty == true) {
          images.add(await PaperMedia.dataUri(q.imageBytes, q.imageUrl));
        }
        for (var i = 0; i < q.options.length; i++) {
          final bytes = i < (q.optionImages?.length ?? 0)
              ? q.optionImages![i]
              : null;
          final url = i < (q.optionImageUrls?.length ?? 0)
              ? q.optionImageUrls![i]
              : null;
          if (bytes != null || url?.isNotEmpty == true) {
            images.add(await PaperMedia.dataUri(bytes, url));
          }
        }
      } catch (_) {
        return 'Could not read the question image. Download the paper and try again.';
      }
    }
    final res = await _api.postJson('/api/ai/chat', {
      if (images.isNotEmpty) 'images': images,
      'exam': selectedExam.shortName,
      'messages': [
        {'role': 'user', 'content': prompt},
      ],
    });
    return res.data?['reply']?.toString() ??
        'OneAI unavailable. Check your server connection and try again.';
  }

  void clearMistake(String questionId) {
    _mistakes.removeWhere((m) => m.question.id == questionId);
    _syncReminders();
    notifyListeners();
  }

  void addCustomTest(MockTest test) {
    _customTests.removeWhere((t) => t.id == test.id);
    _customTests.insert(0, test);
    notifyListeners();
  }

  Future<bool> publishAdminTest(
    MockTest test, {
    required String adminPin,
    required Future<bool> Function(int, Question) confirmQuestion,
  }) async {
    final questions = test.questions
        .map(
          (q) => {
            'id': q.id,
            'subject': q.subject,
            'type': q.type.name,
            'text': q.text,
            if (q.textHi != null) 'textHi': q.textHi,
            'options': q.options,
            if (q.optionsHi != null) 'optionsHi': q.optionsHi,
            'correctIndex': q.correctIndex,
            if (q.correctIndices != null)
              'correctIndices': q.correctIndices,
            if (q.numericAnswer != null) 'numericAnswer': q.numericAnswer,
            if (q.imageUrl != null) 'imageUrl': q.imageUrl,
            if (q.optionImageUrls != null)
              'optionImageUrls': q.optionImageUrls,
            if (q.explanationImageUrl != null)
              'explanationImageUrl': q.explanationImageUrl,
            'topperSeconds': q.topperSeconds,
            'explanation': q.explanation,
            'marks': q.marks,
            'negativeMarks': q.negativeMarks,
          },
        )
        .toList();
    final receipts = <String>[];
    for (var i = 0; i < questions.length; i++) {
      if (!await confirmQuestion(i, test.questions[i])) return false;
      final approval = await _api.postJson(
        '/api/admin/approve-question',
        {'question': questions[i], 'confirmed': true},
        headers: {'x-admin-pin': adminPin},
      );
      final receipt = approval.data?['receipt'];
      if (approval.status != 200 || receipt is! String) return false;
      receipts.add(receipt);
    }
    final catToken = switch (test.category) {
      TestCategory.live => 'live',
      TestCategory.pyq => 'pyq',
      TestCategory.sectional => 'sectional',
      TestCategory.fullMock => 'full',
    };
    final res = await _api.postJson(
      '/api/tests',
      {
        'id': test.id,
        'exam': test.examId,
        'subExam': test.subExam,
        'tier': test.tier,
        'level': test.difficulty,
        'seriesTitle': test.seriesTitle,
        'description': test.description,
        'yearTag': test.yearTag,
        'shiftTag': test.shiftTag,
        'isPro': test.isPro,
        if (test.unlockAt != null) 'unlockAt': test.unlockAt!.toIso8601String(),
        if (test.sectionalMinutes != null)
          'sectionalMinutes': test.sectionalMinutes,
        if (test.subjectCutoffs != null) 'subjectCutoffs': test.subjectCutoffs,
        'cat': catToken,
        'title': test.title,
        'durationMinutes': test.durationMinutes,
        'totalMarks': test.totalMarks,
        'difficulty': test.difficulty,
        'attemptsLabel': 'Published via Admin',
        'syllabusTag': test.syllabusTag,
        'questions': questions,
        '_approvals': receipts,
      },
      headers: {'x-admin-pin': adminPin},
    );
    if (res.status >= 200 && res.status < 300) {
      _customTests.insert(0, test);
      _serverOnline = true;
      notifyListeners();
      return true;
    }
    return false;
  }

  void deleteCustomTest(String testId, {required String adminPin}) {
    _customTests.removeWhere((t) => t.id == testId);
    _remoteTests.removeWhere((t) => t.id == testId);
    _publishedPaperIds?.remove(testId);
    _downloads.removeWhere((t) => t.id == testId);
    notifyListeners();
    _api.deleteJson('/api/tests/$testId', headers: {'x-admin-pin': adminPin});
  }

  int _dailyGoalMinutes = 120;
  int get dailyGoalMinutes => _dailyGoalMinutes;
  static String get _today => DateTime.now().toIso8601String().split('T').first;
  final Set<String> _activityDays = {};
  final Map<String, Set<String>> _dppHistory = {};
  String _studyDay = _today;
  int _studySeconds = 0;
  int get studiedMinutesToday => _studyDay == _today ? _studySeconds ~/ 60 : 0;

  void logStudyTime(int seconds) {
    if (seconds <= 0) return;
    final firstStudyEventToday = _studyDay != _today || _studySeconds == 0;
    if (_studyDay != _today) {
      _studyDay = _today;
      _studySeconds = 0;
    }
    _studySeconds += seconds;
    _recordActivity(DateTime.now());
    if (firstStudyEventToday || _studySeconds % 60 == 0) notifyListeners();
  }

  final Map<String, double> _lecturePositions = {};
  final Map<String, String> _lastLectures = {};
  String? get lastLectureId => _lastLectures[selectedExamId];
  double lecturePosition(String id) => _lecturePositions[id] ?? 0;

  void saveLecturePosition(String examId, String id, double position) {
    _lastLectures[examId] = id;
    _lecturePositions[id] = position;
    _change('last:$examId', id);
    _change('position:$id', position.clamp(0, 1));
    notifyListeners();
  }

  void setDailyGoal(int minutes) {
    final clamped = minutes.clamp(30, 360);
    if (_dailyGoalMinutes == clamped) return;
    triggerHaptic('select');
    _dailyGoalMinutes = clamped;
    notifyListeners();
  }

  int get totalXp =>
      (_completedLectureIds.length * 120) +
      (_attempts.length * 180) +
      (dailyMissions.where((m) => m.done).length * 40) +
      (_solvedDppIds.length * 35) +
      (_bookmarkedNoteIds.length * 20);

  String get studentLevelTitle {
    final xp = totalXp;
    if (xp >= 1200) return 'AIR Contender';
    if (xp >= 700) return 'Consistent Pro';
    if (xp >= 350) return 'Rising Scholar';
    return 'Starter';
  }

  final Set<String> _solvedDppIds = {'dpp-1', 'dpp-3'};
  Set<String> get solvedDppIds => _solvedDppIds;

  bool isDppSolved(String dppId) => _solvedDppIds.contains(dppId);

  void toggleDppSolved(String dppId) {
    triggerHaptic(_solvedDppIds.contains(dppId) ? 'light' : 'medium');
    if (_solvedDppIds.contains(dppId)) {
      _solvedDppIds.remove(dppId);
    } else {
      _solvedDppIds.add(dppId);
      final now = DateTime.now();
      _dppHistory.putIfAbsent(_dayKey(now), () => <String>{}).add(dppId);
      _recordActivity(now);
    }
    _change('dpp:$dppId', isDppSolved(dppId));
    notifyListeners();
  }

  final Set<String> _dismissedNotificationIds = {};

  final List<AppNotification> _notifications = [
    AppNotification(
      id: 'notif-1',
      title: 'Live Classes · Coming Soon',
      body:
          'Interactive live classes with polls & chat are launching soon. Recorded lectures are ready now!',
      category: 'Upcoming',
      timeAgo: 'New',
      targetTab: 1,
    ),
    AppNotification(
      id: 'notif-2',
      title: 'All India Live Test #09 Open',
      body: 'Register & attempt Sunday 10 AM mock to get your predicted AIR.',
      category: 'Tests',
      timeAgo: '1h ago',
      targetTab: 2,
    ),
    AppNotification(
      id: 'notif-3',
      title: 'New DPP #14 Uploaded',
      body: '10 curated JEE Main numericals with video hints are ready.',
      category: 'DPP',
      timeAgo: '3h ago',
      targetTab: 3,
    ),
    AppNotification(
      id: 'notif-4',
      title: 'PYQ Analysis Ready',
      body:
          'Your last score (11/16 · 75% accuracy) is now compared with toppers.',
      category: 'Tests',
      timeAgo: '1d ago',
      targetTab: 2,
      isRead: true,
    ),
    AppNotification(
      id: 'notif-5',
      title: '14-Day Streak Milestone 🔥',
      body: 'Keep studying today to protect your 2-week consistency streak!',
      category: 'Batch',
      timeAgo: '2d ago',
      targetTab: 4,
      isRead: true,
    ),
  ];
  List<AppNotification> get notifications => List.unmodifiable(_notifications);
  int get unreadNotificationCount =>
      _notifications.where((n) => !n.isRead).length;

  void markNotificationRead(String id) {
    final idx = _notifications.indexWhere((n) => n.id == id);
    if (idx == -1 || _notifications[idx].isRead) return;
    triggerHaptic('light');
    _notifications[idx] = _notifications[idx].copyWith(isRead: true);
    notifyListeners();
  }

  void markAllNotificationsRead() {
    if (unreadNotificationCount == 0) return;
    triggerHaptic('medium');
    for (var i = 0; i < _notifications.length; i++) {
      if (!_notifications[i].isRead) {
        _notifications[i] = _notifications[i].copyWith(isRead: true);
      }
    }
    notifyListeners();
  }

  void clearNotification(String id) {
    triggerHaptic('light');
    _dismissedNotificationIds.add(id);
    _notifications.removeWhere((n) => n.id == id);
    notifyListeners();
  }

  int get streakDays {
    var day = DateTime.now();
    if (!hasStudyActivity(day)) day = day.subtract(const Duration(days: 1));
    var streak = 0;
    while (streak < 366 && hasStudyActivity(day)) {
      streak++;
      day = day.subtract(const Duration(days: 1));
    }
    return streak;
  }

  String get userInitials {
    final parts = _userName
        .trim()
        .split(RegExp(r'\s+'))
        .where((s) => s.isNotEmpty)
        .toList();
    if (parts.isEmpty) return 'P1';
    if (parts.length == 1) return parts[0].substring(0, 1).toUpperCase();
    return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
  }

  void toggleTheme([bool? dark]) {
    final targetDark = dark ?? !isDark;
    setThemeMode(targetDark ? ThemeMode.dark : ThemeMode.light);
  }

  TestAttempt _decodeAttempt(Map item) {
    final ansMap = <int, int>{};
    if (item['answers'] is Map) {
      (item['answers'] as Map).forEach((k, v) {
        final ki = int.tryParse(k.toString());
        final vi = int.tryParse(v.toString());
        if (ki != null && vi != null) ansMap[ki] = vi;
      });
    }
    final numeric = <int, String>{};
    final multiple = <int, Set<int>>{};
    if (item['numericAnswers'] is Map) {
      (item['numericAnswers'] as Map).forEach((key, value) {
        final i = int.tryParse(key.toString());
        if (i != null && value != null) numeric[i] = value.toString();
      });
    }
    if (item['multiAnswers'] is Map) {
      (item['multiAnswers'] as Map).forEach((key, value) {
        final i = int.tryParse(key.toString());
        if (i != null && value is List) {
          multiple[i] = value.whereType<int>().toSet();
        }
      });
    }
    return TestAttempt(
      timed: item['timed'] != false,
      sectionTimers: item['sectionTimers'] != false,
      accountId: item['accountId'] as String?,
      mode: item['mode']?.toString() ?? 'legacy',
      negative: item['negative'] != false,
      questionSeconds: {
        if (item['questionSeconds'] is Map)
          for (final entry in (item['questionSeconds'] as Map).entries)
            if (int.tryParse(entry.key.toString()) != null &&
                entry.value is int)
              int.parse(entry.key.toString()): entry.value as int,
      },
      marked: (item['marked'] as List?)?.whereType<int>().toSet() ?? {},
      numericAnswers: numeric,
      multiAnswers: multiple,
      testId: item['testId']?.toString() ?? 'unknown',
      testTitle: item['testTitle']?.toString() ?? 'Mock Test',
      completedAt:
          DateTime.tryParse(item['completedAt']?.toString() ?? '')?.toLocal() ??
          DateTime.now(),
      score: (item['score'] as num?)?.toDouble() ?? 0,
      totalMarks: (item['totalMarks'] as num?)?.toDouble() ?? 0,
      correct: (item['correct'] as num?)?.toInt() ?? 0,
      incorrect: (item['incorrect'] as num?)?.toInt() ?? 0,
      unanswered: (item['unanswered'] as num?)?.toInt() ?? 0,
      timeTakenSeconds: (item['timeTakenSeconds'] as num?)?.toInt() ?? 0,
      answers: ansMap,
      violations: (item['violations'] as num?)?.toInt() ?? 0,
    );
  }

  Map<String, dynamic> _encodeAttempt(TestAttempt a) => {
    'testId': a.testId,
    'timed': a.timed,
    'sectionTimers': a.sectionTimers,
    'accountId': a.accountId,
    'mode': a.mode,
    'negative': a.negative,
    'testTitle': a.testTitle,
    'completedAt': a.completedAt.toUtc().toIso8601String(),
    'score': a.score,
    'totalMarks': a.totalMarks,
    'correct': a.correct,
    'incorrect': a.incorrect,
    'unanswered': a.unanswered,
    'timeTakenSeconds': a.timeTakenSeconds,
    'violations': a.violations,
    'questionSeconds': a.questionSeconds.map((k, v) => MapEntry('$k', v)),
    'marked': a.marked.toList(),
    'numericAnswers': a.numericAnswers.map((k, v) => MapEntry('$k', v)),
    'multiAnswers': a.multiAnswers.map((k, v) => MapEntry('$k', v.toList())),
    'answers': a.answers.map((k, v) => MapEntry('$k', v)),
  };

  final Map<String, dynamic> _pendingSync = {};
  Timer? _syncTimer;
  Future<void>? _inFlight;
  int? _revision;
  bool _ending = false;
  String syncStatus = 'Connecting…';

  void _change(String key, Object value) {
    if (session == null || _ending || _disposed) return;
    _pendingSync[key] = value;
    syncStatus = 'Changes pending';
    _syncTimer ??= Timer(const Duration(milliseconds: 700), () {
      _syncTimer = null;
      unawaited(syncProgress());
    });
  }

  Future<void> syncProgress() {
    if (session == null || _disposed || _ending) return Future.value();
    return _inFlight ??= _exchange().whenComplete(() {
      _inFlight = null;
      if (_pendingSync.isNotEmpty &&
          !_disposed &&
          !_ending &&
          syncStatus == 'Changes pending') {
        _syncTimer ??= Timer(const Duration(seconds: 1), () {
          _syncTimer = null;
          unawaited(syncProgress());
        });
      }
    });
  }

  Future<void> _exchange() async {
    final sent = Map.of(_pendingSync);
    final reply = await session!.request('sync', {
      'changes': sent,
      'revision': _revision,
    });
    if (_disposed || _ending) return;
    if (reply.status == 401) {
      await _endSession();
      return;
    }
    final data = reply.data;
    if (reply.status != 200 || data?['user']?['id'] != session!.id) {
      syncStatus = 'Sync pending · Tap to retry';
      super.notifyListeners();
      return;
    }
    for (final e in sent.entries) {
      if (_pendingSync[e.key] == e.value) _pendingSync.remove(e.key);
    }
    _revision = data!['revision'] as int;
    if (data['progress'] is Map) {
      final values = {
        ...Map<String, dynamic>.from(data['progress']),
        ..._pendingSync,
      };
      final history = <int, TestAttempt>{
        for (final a in _attempts) a.completedAt.microsecondsSinceEpoch: a,
      };
      for (final e in values.entries) {
        final fields = e.key.split(':');
        final id = fields.last;
        final value = e.value;
        void update(Set<String> ids) {
          if (value == true) {
            ids.add(id);
          } else {
            ids.remove(id);
          }
        }

        switch (fields.first) {
          case 'exam':
            _selectedExamId = value as String;
          case 'done':
            update(_completedLectureIds);
          case 'note':
            update(_bookmarkedNoteIds);
          case 'dpp':
            update(_solvedDppIds);
          case 'day':
            _activityDays.add(id);
          case 'position':
            _lecturePositions[id] = (value as num).toDouble();
          case 'last':
            _lastLectures[id] = value as String;
          case 'task':
            if (fields[1] != _today) continue;
            if (_planDate != _today) {
              _planChecks.clear();
              _planDate = _today;
            }
            final checks = _planChecks.putIfAbsent(fields[2], () => {});
            if (value == true) {
              checks.add(int.parse(id));
            } else {
              checks.remove(int.parse(id));
            }
          case 'attempt':
            final a = _decodeAttempt(value as Map);
            history.putIfAbsent(a.completedAt.microsecondsSinceEpoch, () => a);
        }
      }
      final sorted = history.values.toList()
        ..sort((a, b) => b.completedAt.compareTo(a.completedAt));
      _attempts
        ..clear()
        ..addAll(sorted.take(50));
    }
    syncStatus = _pendingSync.isEmpty
        ? 'Progress synced · Tap to refresh'
        : 'Changes pending';
    notifyListeners();
  }

  Future<void> enter(StudentSession authenticated) async {
    await authenticated.save();
    if (!_disposed) onSession?.call(authenticated);
  }

  Future<void> _endSession() async {
    if (_ending) return;
    _ending = true;
    _syncTimer?.cancel();
    pdfs.clearSession();
    if (_remindersEnabled) RevisionReminders.refresh(const [], isHindi);
    _isAuthenticated = false;
    if (session != null) {
      await session!.forget();
      unawaited(session!.request('logout', {}));
    }
    if (!_disposed) {
      notifyListeners();
      onSession?.call(null);
    }
  }

  Future<void> signOut() async {
    if (_pendingSync.isNotEmpty) {
      await syncProgress().timeout(
        const Duration(seconds: 3),
        onTimeout: () {},
      );
    }
    await _endSession();
  }

  void setTab(int index) {
    if (_tabIndex == index) return;
    triggerHaptic('select');
    _tabIndex = index;
    notifyListeners();
  }

  void selectExam(String examId) {
    if (_selectedExamId == examId) return;
    triggerHaptic('select');
    _selectedExamId = examId;
    _change('exam', examId);
    notifyListeners();
  }

  bool isEnrolled(String batchId) => batchId == 'sprint-free'
      ? _enrolledBatchIds.contains(batchId)
      : pdfs.allowed(batchId);

  void toggleEnroll(String batchId) {
    if (batchId != 'sprint-free' || _enrolledBatchIds.contains(batchId)) {
      return;
    }
    triggerHaptic('medium');
    _enrolledBatchIds.add(batchId);
    notifyListeners();
  }

  bool isLectureCompleted(String lectureId) =>
      _completedLectureIds.contains(lectureId);

  void toggleLectureCompleted(String lectureId) {
    triggerHaptic('light');
    if (_completedLectureIds.contains(lectureId)) {
      _completedLectureIds.remove(lectureId);
    } else {
      _completedLectureIds.add(lectureId);
      _recordActivity(DateTime.now());
    }
    _change('done:$lectureId', _completedLectureIds.contains(lectureId));
    notifyListeners();
  }

  double batchProgress(BatchCourse batch) {
    if (batch.lectures.isEmpty) return 0;
    final done = batch.lectures
        .where((l) => _completedLectureIds.contains(l.id))
        .length;
    return done / batch.lectures.length;
  }

  Future<Map<String, dynamic>> standings(MockTest test, TestAttempt a) async {
    if (a.accountId == null || a.accountId != localProfile) {
      return {
        'error':
            'Ranking is available for new Real Exam attempts on this profile.',
      };
    }
    if (a.mode != 'exam' ||
        test.id.startsWith('mistakes-') ||
        test.id.startsWith('ai-test-') ||
        test.id.startsWith('gen-')) {
      return {'error': 'Only Real Exam attempts on shared papers are ranked.'};
    }
    try {
      final envelope = await rankingAccount.signed({
        'testId': test.id,
        'responses': [
          for (final (i, q) in test.questions.indexed)
            switch (q.type) {
              QuestionType.numeric => double.tryParse(
                a.numericAnswers[i] ?? '',
              ),
              QuestionType.multiCorrect => a.multiAnswers[i]?.toList(),
              QuestionType.mcq => a.answers[i],
            },
        ],
      });
      final res = await _api.postJson(
        '/api/standings',
        envelope,
        timeout: const Duration(seconds: 8),
      );

      return res.data ??
          {
            'error':
                'Could not reach the leaderboard. Your result is saved on this device.',
          };
    } catch (_) {
      return {
        'error':
            'Could not access your ranking account. Unlock the device and retry.',
      };
    }
  }

  RankingAccount get rankingAccount => RankingAccount(userEmail);

  void addAttempt(TestAttempt attempt) {
    _attempts.insert(0, attempt);
    final row = _encodeAttempt(attempt)..remove('accountId');
    _change('attempt:${attempt.completedAt.microsecondsSinceEpoch}', row);
    _recordActivity(attempt.completedAt);
    if (attempt.violations > 0) {
      _api.postJson('/api/flags', {
        'name': _userName,
        'email': _userEmail,
        'test': attempt.testTitle,
        'reason': '${attempt.violations} Proctoring Warning(s)',
      });
    }
    notifyListeners();
  }

  TestAttempt? latestAttemptFor(String testId) {
    for (final a in _attempts) {
      if (a.testId == testId) return a;
    }
    return null;
  }

  void toggleUpvote(String doubtId) {
    final idx = _doubts.indexWhere((d) => d.id == doubtId);
    if (idx == -1) return;
    triggerHaptic('light');
    final already = _upvotedDoubtIds.contains(doubtId);
    if (already) {
      _upvotedDoubtIds.remove(doubtId);
      _doubts[idx] = _doubts[idx].copyWith(upvotes: _doubts[idx].upvotes - 1);
    } else {
      _upvotedDoubtIds.add(doubtId);
      _doubts[idx] = _doubts[idx].copyWith(upvotes: _doubts[idx].upvotes + 1);
    }
    notifyListeners();
  }

  void postDoubt({required String subject, required String question}) {
    final q = question.trim();
    if (q.isEmpty) return;
    triggerHaptic('medium');
    _doubts.insert(
      0,
      DoubtItem(
        id: 'd-${DateTime.now().millisecondsSinceEpoch}',
        author: _userName,
        authorInitials: userInitials,
        subject: subject,
        question: q,
        answer:
            'Posted to $subject mentors! Expected detailed video & step-by-step solution within 15 minutes.',
        answeredBy: 'PaperOne Doubt Engine',
        timeAgo: 'Just now',
        upvotes: 1,
        isResolved: false,
      ),
    );
    notifyListeners();
    _api.postJson('/api/doubts', {
      'author': _userName,
      'subject': subject,
      'question': q,
    });
  }

  bool isNoteSaved(String noteId) => _bookmarkedNoteIds.contains(noteId);

  void toggleNoteSaved(String noteId) {
    triggerHaptic('light');
    if (_bookmarkedNoteIds.contains(noteId)) {
      _bookmarkedNoteIds.remove(noteId);
    } else {
      _bookmarkedNoteIds.add(noteId);
    }
    _change('note:$noteId', isNoteSaved(noteId));
    notifyListeners();
  }
}

class AppStateScope extends InheritedNotifier<AppState> {
  const AppStateScope({
    super.key,
    required AppState state,
    required super.child,
  }) : super(notifier: state);

  static AppState of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<AppStateScope>();
    assert(scope != null, 'AppStateScope not found in context');
    return scope!.notifier!;
  }
}
