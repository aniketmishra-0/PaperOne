import 'dart:io';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'revision_reminders.dart';

/// Displays immediate heads-up OS notifications in the Android/iOS notification
/// bar whenever live announcements, batch updates, or new tests arrive.
class LiveNotifications {
  static const _channelId = 'paperone_live_updates';
  static const _channelName = 'PaperOne Live Updates';
  static const _channelDesc =
      'Instant announcements, batch notices, new classes and mock tests';

  static int _idFor(String key) {
    var hash = 0;
    for (final code in key.codeUnits) {
      hash = ((hash * 31) + code) & 0x7fffffff;
    }
    // Keep IDs cleanly below RevisionReminders' range (42000..42047).
    return 1000 + (hash % 40000);
  }

  static Future<bool> requestPermission() async {
    if (!Platform.isAndroid && !Platform.isIOS) return false;
    return RevisionReminders.enable();
  }

  static Future<bool> show({
    required String key,
    required String title,
    required String body,
    String payload = 'tab:0',
  }) async {
    if (!Platform.isAndroid && !Platform.isIOS) return false;
    try {
      await RevisionReminders.ensureInitialized();
      await RevisionReminders.plugin.show(
        id: _idFor(key),
        title: title,
        body: body,
        notificationDetails: NotificationDetails(
          android: AndroidNotificationDetails(
            _channelId,
            _channelName,
            channelDescription: _channelDesc,
            importance: Importance.max,
            priority: Priority.high,
            playSound: true,
            enableVibration: true,
            icon: '@drawable/ic_launcher_monochrome',
            category: AndroidNotificationCategory.message,
            visibility: NotificationVisibility.public,
            styleInformation: BigTextStyleInformation(body),
          ),
          iOS: const DarwinNotificationDetails(
            presentAlert: true,
            presentBanner: true,
            presentList: true,
            presentSound: true,
            presentBadge: true,
          ),
        ),
        payload: payload,
      );
      return true;
    } catch (_) {
      return false;
    }
  }
}
