import 'package:material_ui/material_ui.dart';

enum StudioPattern { orbits, arcs, dots, waves }

class StudioVibe {
  const StudioVibe({
    required this.id,
    required this.name,
    required this.nameHi,
    required this.accentLight,
    required this.accentDark,
    required this.defaultPattern,
    required this.tagline,
    required this.taglineHi,
    required this.deskSuffix,
  });

  final String id;
  final String name;
  final String nameHi;
  final Color accentLight;
  final Color accentDark;
  final StudioPattern defaultPattern;
  final String tagline;
  final String taglineHi;
  final String deskSuffix;

  Color accentFor(bool isDark) => isDark ? accentDark : accentLight;

  static const List<StudioVibe> presets = [
    StudioVibe(
      id: 'obsidian',
      name: 'Obsidian',
      nameHi: 'ऑब्सिडियन',
      accentLight: Color(0xFF17191E),
      accentDark: Color(0xFFE5E7EB),
      defaultPattern: StudioPattern.orbits,
      tagline: 'Quiet focus mode',
      taglineHi: 'शांत फ़ोकस मोड',
      deskSuffix: 'DESK',
    ),
    StudioVibe(
      id: 'cobalt',
      name: 'Cobalt',
      nameHi: 'कोबाल्ट',
      accentLight: Color(0xFF2563EB),
      accentDark: Color(0xFF60A5FA),
      defaultPattern: StudioPattern.arcs,
      tagline: 'Deep work sprint',
      taglineHi: 'डीप वर्क स्प्रिंट',
      deskSuffix: 'STUDIO',
    ),
    StudioVibe(
      id: 'emerald',
      name: 'Emerald',
      nameHi: 'एमरल्ड',
      accentLight: Color(0xFF059669),
      accentDark: Color(0xFF34D399),
      defaultPattern: StudioPattern.waves,
      tagline: 'Steady daily momentum',
      taglineHi: 'लगातार प्रगति',
      deskSuffix: 'SPACE',
    ),
    StudioVibe(
      id: 'amber',
      name: 'Amber',
      nameHi: 'अंबर',
      accentLight: Color(0xFFD97706),
      accentDark: Color(0xFFFBBF24),
      defaultPattern: StudioPattern.orbits,
      tagline: 'Sharp exam instincts',
      taglineHi: 'तेज़ परीक्षा तैयारी',
      deskSuffix: 'HUB',
    ),
    StudioVibe(
      id: 'indigo',
      name: 'Indigo',
      nameHi: 'इंडिगो',
      accentLight: Color(0xFF4F46E5),
      accentDark: Color(0xFF818CF8),
      defaultPattern: StudioPattern.dots,
      tagline: 'Ranker workspace',
      taglineHi: 'रैंकर वर्कस्पेस',
      deskSuffix: 'LAB',
    ),
    StudioVibe(
      id: 'rose',
      name: 'Rose',
      nameHi: 'रोज़',
      accentLight: Color(0xFFE11D48),
      accentDark: Color(0xFFFB7185),
      defaultPattern: StudioPattern.waves,
      tagline: 'Built for consistency',
      taglineHi: 'निरंतरता के लिए',
      deskSuffix: 'CORNER',
    ),
  ];

  static int hashSeed(String seed) {
    var h = 2166136261;
    for (final unit in seed.toLowerCase().trim().codeUnits) {
      h ^= unit;
      h = (h * 16777619) & 0x7fffffff;
    }
    return h;
  }

  static StudioVibe resolve({required String seed, String chosenId = 'auto'}) {
    if (chosenId != 'auto') {
      for (final v in presets) {
        if (v.id == chosenId) return v;
      }
    }
    return presets[hashSeed(seed) % presets.length];
  }

  static StudioPattern resolvePattern({
    required StudioVibe vibe,
    String chosenPattern = 'auto',
  }) {
    return switch (chosenPattern) {
      'orbits' => StudioPattern.orbits,
      'arcs' => StudioPattern.arcs,
      'dots' => StudioPattern.dots,
      'waves' => StudioPattern.waves,
      _ => vibe.defaultPattern,
    };
  }

  static String timeGreeting(bool hi, DateTime now) {
    final hour = now.hour;
    if (hour < 5) return hi ? 'देर रात पढ़ाई' : 'LATE NIGHT GRIND';
    if (hour < 12) return hi ? 'सुप्रभात' : 'GOOD MORNING';
    if (hour < 17) return hi ? 'शुभ दोपहर' : 'GOOD AFTERNOON';
    if (hour < 21) return hi ? 'शुभ संध्या' : 'GOOD EVENING';
    return hi ? 'नाइट रिवीज़न' : 'NIGHT REVISION';
  }

  static String shortWorkspaceLabel(String fullName, StudioVibe vibe, bool hi) {
    final first = fullName.trim().split(RegExp(r'\s+')).first;
    if (first.isEmpty) return hi ? 'मेरा डैशबोर्ड' : 'PERSONAL DESK';
    if (first.length <= 10) {
      return hi
          ? '$first का स्पेस'
          : "${first.toUpperCase()}'S ${vibe.deskSuffix}";
    }
    return hi ? 'मेरा स्टडी स्पेस' : 'PERSONAL ${vibe.deskSuffix}';
  }

  /// Displays short names crisp and large, and long names cleanly wrapped
  /// across up to 2 lines without awkward mid-word ellipsis truncation.
  static String cleanDisplayName(String raw) {
    final normalized = raw.trim().replaceAll(RegExp(r'\s+'), ' ');
    if (normalized.isEmpty) return 'Student';
    final parts = normalized.split(' ');
    if (parts.length == 1) return parts.first;
    // Prefer first name when full name is very long so header stays balanced.
    if (normalized.length > 20) return parts.first;
    return normalized;
  }
}
