import 'services/student_session.dart';
import 'services/paper_media.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'screens/auth_screen.dart';
import 'screens/cohort_onboarding_screen.dart';
import 'screens/main_shell.dart';
import 'state/app_state.dart';
import 'theme/soft_theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
  try {
    await PaperMedia.init();
  } catch (_) {
    /* Downloads can retry on demand. */
  }
  runApp(PaperOneApp(session: await StudentSession.restore()));
}

class PaperOneApp extends StatefulWidget {
  const PaperOneApp({super.key, this.session});
  final StudentSession? session;

  @override
  State<PaperOneApp> createState() => _PaperOneAppState();
}

class _PaperOneAppState extends State<PaperOneApp> with WidgetsBindingObserver {
  late AppState _state;
  void _switchAccount(StudentSession? next) {
    if (!mounted) return;
    final previous = _state;
    setState(
      () => _state = AppState(
        session: next,
        onSession: _switchAccount,
        preferences: previous,
      ),
    );
    WidgetsBinding.instance.addPostFrameCallback((_) {
      previous.dispose();
    });
  }

  @override
  void initState() {
    super.initState();
    _state = AppState(session: widget.session, onSession: _switchAccount);
    WidgetsBinding.instance.addObserver(this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_state.isAuthenticated) {
        _state.requestLiveNotificationPermissionOnce();
      }
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _state.resumeLiveWatch();
      if (_state.isAuthenticated) {
        _state.syncProgress();
        if (!_state.pdfs.loading) _state.pdfs.refresh();
      }
    } else if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.detached) {
      _state.pauseLiveWatch();
    }
  }

  @override
  void didChangePlatformBrightness() {
    if (_state.themeMode == ThemeMode.system && mounted) {
      setState(() {});
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _state.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AppStateScope(
      key: ObjectKey(_state),
      state: _state,
      child: ListenableBuilder(
        listenable: _state,
        builder: (context, _) {
          if (_state.isAuthenticated && !_state.askedNotificationPermission) {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (mounted && _state.isAuthenticated) {
                _state.requestLiveNotificationPermissionOnce();
              }
            });
          }
          final isDark = _state.isDark;
          final palette = isDark ? SoftPalette.dark : SoftPalette.light;
          return AnnotatedRegion<SystemUiOverlayStyle>(
            value: SystemUiOverlayStyle(
              statusBarColor: Colors.transparent,
              statusBarIconBrightness: isDark
                  ? Brightness.light
                  : Brightness.dark,
              statusBarBrightness: isDark ? Brightness.dark : Brightness.light,
              systemNavigationBarColor: Colors.transparent,
              systemNavigationBarDividerColor: Colors.transparent,
              systemNavigationBarContrastEnforced: false,
              systemNavigationBarIconBrightness: isDark
                  ? Brightness.light
                  : Brightness.dark,
            ),
            child: SoftPaletteScope(
              palette: palette,
              child: MaterialApp(
                title: 'PaperOne',
                debugShowCheckedModeBanner: false,
                scrollBehavior: const NativeScrollBehavior(),
                theme: buildSoftTheme(SoftPalette.light),
                darkTheme: buildSoftTheme(SoftPalette.dark),
                themeMode: _state.themeMode,
                builder: (context, child) {
                  final keyboardOpen =
                      MediaQuery.viewInsetsOf(context).bottom > 0;
                  final body = child ?? const SizedBox.shrink();
                  if (!keyboardOpen) return body;
                  return GestureDetector(
                    behavior: HitTestBehavior.translucent,
                    onTap: () => FocusManager.instance.primaryFocus?.unfocus(),
                    child: body,
                  );
                },
                home: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 360),
                  switchInCurve: Curves.easeOutCubic,
                  switchOutCurve: Curves.easeInCubic,
                  child: !_state.hasChosenCohort
                      ? const CohortOnboardingScreen(key: ValueKey('cohort'))
                      : (_state.isAuthenticated
                            ? const MainShell(key: ValueKey('main'))
                            : const AuthScreen(key: ValueKey('auth'))),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}
