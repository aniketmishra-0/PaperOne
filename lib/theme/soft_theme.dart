import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';

/// Pure Monochrome Black & White Soft Neumorphic + Liquid Glass palette.
/// Light Mode: crisp alabaster stone with Obsidian Black accent.
/// Dark Mode: deep matte obsidian with Pure White accent.
@immutable
class SoftPalette {
  const SoftPalette({
    required this.isDark,
    required this.background,
    required this.surface,
    required this.surfaceTop,
    required this.surfaceBottom,
    required this.surfaceElevated,
    required this.recessed,
    required this.highlight,
    required this.shadow,
    required this.innerHighlight,
    required this.innerShadow,
    required this.glassTint,
    required this.glassBorder,
    required this.textPrimary,
    required this.textSecondary,
    required this.textMuted,
    required this.accent,
    required this.onAccent,
    required this.accentSoft,
    required this.success,
    required this.warning,
    required this.divider,
    required this.cardBorder,
  });

  final bool isDark;
  final Color background;
  final Color surface;
  final Color surfaceTop;
  final Color surfaceBottom;
  final Color surfaceElevated;
  final Color recessed;
  final Color highlight;
  final Color shadow;
  final Color innerHighlight;
  final Color innerShadow;
  final Color glassTint;
  final Color glassBorder;
  final Color textPrimary;
  final Color textSecondary;
  final Color textMuted;
  final Color accent;
  final Color onAccent;
  final Color accentSoft;
  final Color success;
  final Color warning;
  final Color divider;
  final Color cardBorder;

  static const SoftPalette light = SoftPalette(
    isDark: false,
    background: Color(0xFFECEDEF),
    surface: Color(0xFFEFF0F2),
    surfaceTop: Color(0xFFF9FAFB),
    surfaceBottom: Color(0xFFE5E7EA),
    surfaceElevated: Color(0xFFF4F5F7),
    recessed: Color(0xFFE2E4E7),
    highlight: Color(0xFFFFFFFF),
    shadow: Color(0xFFB9BEC5),
    innerHighlight: Color(0xFAFFFFFF),
    innerShadow: Color(0xFFAEB4BC),
    glassTint: Color(0xA8F4F5F7),
    glassBorder: Color(0xD8FFFFFF),
    textPrimary: Color(0xFF101113),
    textSecondary: Color(0xFF56585E),
    textMuted: Color(0xFF5E646D),
    accent: Color(0xFF111214),
    onAccent: Color(0xFFFFFFFF),
    accentSoft: Color(0x16111214),
    success: Color(0xFF202226),
    warning: Color(0xFF4D5057),
    divider: Color(0xFFCDD1D6),
    cardBorder: Color(0x88FFFFFF),
  );

  static const SoftPalette dark = SoftPalette(
    isDark: true,
    background: Color(0xFF101113),
    surface: Color(0xFF191B1E),
    surfaceTop: Color(0xFF212327),
    surfaceBottom: Color(0xFF151619),
    surfaceElevated: Color(0xFF1E2126),
    recessed: Color(0xFF0A0B0D),
    highlight: Color(0xFF2A2D34),
    shadow: Color(0xFF040405),
    innerHighlight: Color(0xFF2C3038),
    innerShadow: Color(0xFF030304),
    glassTint: Color(0xA016181C),
    glassBorder: Color(0x2EFFFFFF),
    textPrimary: Color(0xFFF8F9FB),
    textSecondary: Color(0xFFB5B9C2),
    textMuted: Color(0xFFA6ABB3),
    accent: Color(0xFFFAFAFB),
    onAccent: Color(0xFF101113),
    accentSoft: Color(0x22FFFFFF),
    success: Color(0xFFE0E2E7),
    warning: Color(0xFFA2A7B2),
    divider: Color(0xFF262930),
    cardBorder: Color(0x1AFFFFFF),
  );

  static SoftPalette lerp(SoftPalette a, SoftPalette b, double t) {
    return SoftPalette(
      isDark: t > 0.5 ? b.isDark : a.isDark,
      background: Color.lerp(a.background, b.background, t)!,
      surface: Color.lerp(a.surface, b.surface, t)!,
      surfaceTop: Color.lerp(a.surfaceTop, b.surfaceTop, t)!,
      surfaceBottom: Color.lerp(a.surfaceBottom, b.surfaceBottom, t)!,
      surfaceElevated: Color.lerp(a.surfaceElevated, b.surfaceElevated, t)!,
      recessed: Color.lerp(a.recessed, b.recessed, t)!,
      highlight: Color.lerp(a.highlight, b.highlight, t)!,
      shadow: Color.lerp(a.shadow, b.shadow, t)!,
      innerHighlight: Color.lerp(a.innerHighlight, b.innerHighlight, t)!,
      innerShadow: Color.lerp(a.innerShadow, b.innerShadow, t)!,
      glassTint: Color.lerp(a.glassTint, b.glassTint, t)!,
      glassBorder: Color.lerp(a.glassBorder, b.glassBorder, t)!,
      textPrimary: Color.lerp(a.textPrimary, b.textPrimary, t)!,
      textSecondary: Color.lerp(a.textSecondary, b.textSecondary, t)!,
      textMuted: Color.lerp(a.textMuted, b.textMuted, t)!,
      accent: Color.lerp(a.accent, b.accent, t)!,
      onAccent: Color.lerp(a.onAccent, b.onAccent, t)!,
      accentSoft: Color.lerp(a.accentSoft, b.accentSoft, t)!,
      success: Color.lerp(a.success, b.success, t)!,
      warning: Color.lerp(a.warning, b.warning, t)!,
      divider: Color.lerp(a.divider, b.divider, t)!,
      cardBorder: Color.lerp(a.cardBorder, b.cardBorder, t)!,
    );
  }

  static SoftPalette of(BuildContext context) {
    final provider =
        context.dependOnInheritedWidgetOfExactType<SoftPaletteScope>();
    return provider?.palette ??
        (Theme.of(context).brightness == Brightness.dark ? dark : light);
  }
}

class SoftPaletteScope extends InheritedWidget {
  const SoftPaletteScope({
    super.key,
    required this.palette,
    required super.child,
  });

  final SoftPalette palette;

  @override
  bool updateShouldNotify(SoftPaletteScope oldWidget) =>
      palette.isDark != oldWidget.palette.isDark ||
      palette.background != oldWidget.palette.background;
}

class NativeScrollBehavior extends ScrollBehavior {
  const NativeScrollBehavior();

  @override
  ScrollPhysics getScrollPhysics(BuildContext context) {
    final platform = getPlatform(context);
    if (platform == TargetPlatform.iOS || platform == TargetPlatform.macOS) {
      return const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics());
    }
    return const ClampingScrollPhysics(parent: AlwaysScrollableScrollPhysics());
  }

  @override
  Widget buildOverscrollIndicator(
    BuildContext context,
    Widget child,
    ScrollableDetails details,
  ) {
    if (defaultTargetPlatform == TargetPlatform.android) {
      return StretchingOverscrollIndicator(
        axisDirection: details.direction,
        child: child,
      );
    }
    return child;
  }
}

ThemeData buildSoftTheme(SoftPalette p) {
  final brightness = p.isDark ? Brightness.dark : Brightness.light;
  final base = ThemeData(
    useMaterial3: true,
    brightness: brightness,
    scaffoldBackgroundColor: p.background,
    colorScheme: ColorScheme(
      brightness: brightness,
      primary: p.accent,
      onPrimary: p.onAccent,
      secondary: p.textPrimary,
      onSecondary: p.surface,
      error: p.textPrimary,
      onError: p.surface,
      surface: p.surface,
      onSurface: p.textPrimary,
    ),
    splashFactory: NoSplash.splashFactory,
    highlightColor: Colors.transparent,
    hoverColor: Colors.transparent,
  );

  return base.copyWith(
    textTheme: base.textTheme.copyWith(
      headlineLarge: TextStyle(
        fontSize: 30,
        fontWeight: FontWeight.w800,
        letterSpacing: -0.9,
        height: 1.14,
        color: p.textPrimary,
      ),
      headlineMedium: TextStyle(
        fontSize: 25,
        fontWeight: FontWeight.w800,
        letterSpacing: -0.7,
        height: 1.18,
        color: p.textPrimary,
      ),
      titleLarge: TextStyle(
        fontSize: 19,
        fontWeight: FontWeight.w800,
        letterSpacing: -0.45,
        height: 1.22,
        color: p.textPrimary,
      ),
      titleMedium: TextStyle(
        fontSize: 15,
        fontWeight: FontWeight.w700,
        letterSpacing: -0.2,
        height: 1.26,
        color: p.textPrimary,
      ),
      bodyMedium: TextStyle(
        fontSize: 14,
        fontWeight: FontWeight.w500,
        height: 1.44,
        letterSpacing: -0.1,
        color: p.textPrimary,
      ),
      bodySmall: TextStyle(
        fontSize: 13,
        fontWeight: FontWeight.w500,
        height: 1.38,
        color: p.textSecondary,
      ),
      labelSmall: TextStyle(
        fontSize: 11.5,
        fontWeight: FontWeight.w600,
        letterSpacing: 0.2,
        color: p.textMuted,
      ),
    ),
    dividerColor: p.divider,
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      // MainShell draws its navigation dock inside the body, so keep feedback
      // above that dock instead of letting it intercept bottom-tab taps.
      insetPadding: const EdgeInsets.fromLTRB(16, 0, 16, 82),
      backgroundColor: p.accent,
      contentTextStyle: TextStyle(
        color: p.onAccent,
        fontSize: 13,
        fontWeight: FontWeight.w700,
      ),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      elevation: 6,
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: p.surfaceElevated,
      surfaceTintColor: Colors.transparent,
      elevation: 10,
      shadowColor: Colors.black.withValues(alpha: p.isDark ? 0.55 : 0.16),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(28),
        side: BorderSide(
          color: p.cardBorder,
          width: p.isDark ? 0.8 : 1.0,
        ),
      ),
      titleTextStyle: TextStyle(
        fontSize: 19,
        fontWeight: FontWeight.w800,
        letterSpacing: -0.45,
        height: 1.22,
        color: p.textPrimary,
      ),
      contentTextStyle: TextStyle(
        fontSize: 14,
        fontWeight: FontWeight.w500,
        height: 1.44,
        letterSpacing: -0.1,
        color: p.textSecondary,
      ),
    ),
    datePickerTheme: DatePickerThemeData(
      backgroundColor: p.surfaceElevated,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(28),
        side: BorderSide(
          color: p.cardBorder,
          width: p.isDark ? 0.8 : 1.0,
        ),
      ),
    ),
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: p.surface,
      surfaceTintColor: Colors.transparent,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
    ),
    popupMenuTheme: PopupMenuThemeData(
      color: p.surfaceElevated,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(
          color: p.cardBorder,
          width: p.isDark ? 0.8 : 1.0,
        ),
      ),
    ),
  );
}
