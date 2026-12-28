import 'dart:io';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/timezone.dart' as tz;
import '../models/edtech_models.dart';

class RevisionReminders {
  static final _plugin = FlutterLocalNotificationsPlugin();
  static Future<void>? _init;
  static Future<void> _queue = Future.value();
  static const _start = 42000;
  static const _limit = 48;

  static Future<void> _initialize() async {
    await _plugin.initialize(
      settings: const InitializationSettings(
        android: AndroidInitializationSettings('@mipmap/ic_launcher'),
        iOS: DarwinInitializationSettings(
          requestAlertPermission: false,
          requestBadgePermission: false,
          requestSoundPermission: false,
        ),
      ),
    );
  }

  static Future<bool> enable() async {
    try {
      await (_init ??= _initialize());
      if (Platform.isIOS) {
        return await _plugin
                .resolvePlatformSpecificImplementation<
                  IOSFlutterLocalNotificationsPlugin
                >()
                ?.requestPermissions(alert: true, sound: true, badge: false) ??
            false;
      }
      if (Platform.isAndroid) {
        return await _plugin
                .resolvePlatformSpecificImplementation<
                  AndroidFlutterLocalNotificationsPlugin
                >()
                ?.requestNotificationsPermission() ??
            false;
      }
    } catch (_) {
      _init = null;
    }
    return false;
  }

  static Future<bool> refresh(
    Iterable<MistakeEntry> mistakes,
    bool hindi,
  ) async {
    if (!Platform.isAndroid && !Platform.isIOS) return false;
    final now = DateTime.now();
    final counts = <DateTime, int>{};
    for (final m in mistakes) {
      final due = m.due.toLocal().isAfter(now) ? m.due.toLocal() : now;
      var at = DateTime(due.year, due.month, due.day, 19);
      if (!at.isAfter(due)) at = DateTime(due.year, due.month, due.day + 1, 19);
      counts[at] = (counts[at] ?? 0) + 1;
    }
    final days = counts.keys.toList()..sort();
    var ok = true;
    _queue = _queue.then((_) async {
      try {
        await (_init ??= _initialize());
        for (final n in await _plugin.pendingNotificationRequests()) {
          if (n.id >= _start && n.id < _start + _limit) {
            await _plugin.cancel(id: n.id);
          }
        }
        for (final (i, date) in days.take(_limit).indexed) {
          final n = counts[date]!;
          await _plugin.zonedSchedule(
            id: _start + i,
            title: hindi ? 'आज की रिविज़न' : 'Time to revise',
            body: hindi
                ? 'गलतियों की नोटबुक में $n प्रश्न दोहराएँ।'
                : 'Review $n ${n == 1 ? "question" : "questions"} in Practice → Mistakes.',
            scheduledDate: tz.TZDateTime.from(date, tz.UTC),
            notificationDetails: const NotificationDetails(
              android: AndroidNotificationDetails(
                'revision',
                'Revision reminders',
                channelDescription: 'Questions due for spaced revision',
              ),
              iOS: DarwinNotificationDetails(),
            ),
            androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
          );
        }
      } catch (_) {
        ok = false;
        _init = null;
      }
    });
    await _queue;
    return ok;
  }
}
