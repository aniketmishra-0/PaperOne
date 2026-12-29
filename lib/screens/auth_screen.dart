import '../services/student_session.dart';
import '../widgets/paperone_mark.dart';
import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';

/// Full-bleed native mobile Sign in / Join screen.
/// Removes the boxed web-card frame on phones and anchors brand header,
/// tactile step emblem, input fields, and primary CTA directly to the screen.
class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> with TickerProviderStateMixin {
  int _modeIndex = 0; // 0 = Sign in, 1 = Join
  int _step = 0;
  bool _isLoading = false;
  StudentSession? _authenticated;
  bool get _isSuccess => _authenticated != null;
  bool _obscurePassword = true;
  String? _errorText;

  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _successMaskCtrl = TextEditingController(text: '••••••••••');

  late final AnimationController _orbitCtrl;
  late final AnimationController _submitCtrl;

  @override
  void initState() {
    super.initState();
    _orbitCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 5200),
    )..repeat();

    _submitCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 950),
    );
  }

  @override
  void dispose() {
    _orbitCtrl.dispose();
    _submitCtrl.dispose();
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    _successMaskCtrl.dispose();
    super.dispose();
  }

  bool get _isJoin => _modeIndex == 1;
  int get _lastInputStep => _isJoin ? 2 : 1;
  int get _activeDotIndex {
    if (_isSuccess) return 2;
    if (_isJoin) return _step.clamp(0, 2);
    return _step.clamp(0, 1);
  }

  double get _emblemProgress {
    if (_isSuccess) return 1.0;
    if (_isLoading) return 0.65 + (_submitCtrl.value * 0.35);
    return _isJoin ? (_step + 1) / 4.0 : (_step + 1) / 3.0;
  }

  void _switchMode(int index) {
    if (_isLoading || index == _modeIndex) return;
    AppStateScope.of(context).triggerHaptic('select');
    _submitCtrl.reset();
    setState(() {
      _modeIndex = index;
      _step = 0;
      _isLoading = false;
      _authenticated = null;
      _errorText = null;
    });
  }

  void _goToStep(int target) {
    if (_isLoading) return;
    if (_isSuccess) {
      _submitCtrl.reset();
      setState(() {
        _authenticated = null;
        _step = target.clamp(0, _lastInputStep);
        _errorText = null;
      });
      return;
    }
    if (target <= _lastInputStep) {
      setState(() {
        _step = target;
        _errorText = null;
      });
    }
  }

  Future<void> _handleNext() async {
    final app = AppStateScope.of(context);
    if (_isLoading) return;
    final email = _emailCtrl.text.trim();
    final password = _passwordCtrl.text;
    if (!_isSuccess) {
      if (_isJoin && _nameCtrl.text.trim().isEmpty) {
        setState(() {
          _step = 0;
          _errorText = 'Enter your full name';
        });
        return;
      }
      if ((!_isJoin || _step > 0) &&
          !RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) {
        setState(() {
          _step = _isJoin ? 1 : 0;
          _errorText = 'Enter a valid email address';
        });
        return;
      }
      if (_step == _lastInputStep &&
          (password.length < 10 || password.length > 128)) {
        setState(() => _errorText = 'Use 10–128 characters for your password');
        return;
      }
    }
    FocusScope.of(context).unfocus();
    app.triggerHaptic('light');
    setState(() => _errorText = null);
    if (_step < _lastInputStep) {
      setState(() => _step++);
      return;
    }
    setState(() => _isLoading = true);
    _submitCtrl.forward(from: 0);
    try {
      if (_authenticated != null) {
        await app.enter(_authenticated!);
        return;
      }
      final session = await StudentSession.authenticate(
        app.serverUrl,
        email: email,
        password: password,
        exam: app.selectedExamId,
        name: _isJoin ? _nameCtrl.text : null,
      );
      if (!mounted) return;
      _passwordCtrl.clear();
      setState(() => _authenticated = session);
    } on FormatException catch (e) {
      if (mounted) setState(() => _errorText = e.message);
    } catch (_) {
      if (mounted) {
        setState(
          () => _errorText = 'Could not open your account. Please retry.',
        );
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Widget _buildActiveInput() {
    if (_isSuccess) {
      return SoftPillInput(
        key: const ValueKey('success-field'),
        label: 'Password',
        icon: Icons.lock_outline_rounded,
        controller: _successMaskCtrl,
        obscureText: true,
      );
    }

    if (_isJoin && _step == 0) {
      return SoftPillInput(
        key: const ValueKey('join-name'),
        label: 'Full name',
        icon: Icons.person_outline_rounded,
        controller: _nameCtrl,
        hintText: 'Aarav Sharma',
        keyboardType: TextInputType.name,
        textInputAction: TextInputAction.next,
        onSubmitted: (_) => _handleNext(),
        onChanged: (_) => setState(() => _errorText = null),
      );
    }

    final isEmailStep = (_isJoin && _step == 1) || (!_isJoin && _step == 0);
    if (isEmailStep) {
      return SoftPillInput(
        key: ValueKey('email-$_modeIndex'),
        label: 'Email',
        icon: Icons.mail_outline_rounded,
        controller: _emailCtrl,
        hintText: 'you@example.com',
        keyboardType: TextInputType.emailAddress,
        textInputAction: TextInputAction.next,
        onSubmitted: (_) => _handleNext(),
        onChanged: (_) => setState(() => _errorText = null),
      );
    }

    return SoftPillInput(
      key: ValueKey('password-$_modeIndex'),
      label: 'Password',
      icon: Icons.lock_outline_rounded,
      controller: _passwordCtrl,
      hintText: '10–128 characters',
      obscureText: _obscurePassword,
      textInputAction: TextInputAction.done,
      onSubmitted: (_) => _handleNext(),
      onChanged: (_) => setState(() => _errorText = null),
      suffix: GestureDetector(
        onTap: () => setState(() => _obscurePassword = !_obscurePassword),
        child: Padding(
          padding: const EdgeInsets.only(left: 8),
          child: Icon(
            _obscurePassword
                ? Icons.visibility_off_outlined
                : Icons.visibility_outlined,
            size: 18,
            color: SoftPalette.of(context).textMuted,
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);

    final title = _isSuccess
        ? "You're in"
        : (_isJoin ? 'Create account' : 'Welcome back');
    final subtitle = _isSuccess
        ? 'Your ${app.selectedExam.shortName} study space is ready'
        : (_isJoin
              ? 'Use one account for the app and website'
              : 'Sign in to continue your ${app.selectedExam.shortName} prep');

    return Scaffold(
      backgroundColor: p.background,
      body: Stack(
        children: [
          // Subtle native ambient glow behind top area
          Positioned(
            top: -90,
            left: -60,
            right: -60,
            child: IgnorePointer(
              child: Container(
                height: 300,
                decoration: BoxDecoration(
                  gradient: RadialGradient(
                    center: const Alignment(0, -0.2),
                    radius: 0.78,
                    colors: [
                      p.accent.withValues(alpha: p.isDark ? 0.14 : 0.08),
                      p.background.withValues(alpha: 0.0),
                    ],
                  ),
                ),
              ),
            ),
          ),

          SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 520),
                child: Column(
                  children: [
                    // Native App Top Bar
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 10, 20, 6),
                      child: Row(
                        children: [
                          SoftTap(
                            width: 40,
                            height: 40,
                            isCircle: true,
                            elevation: 0.55,
                            onTap: app.resetCohortOnboarding,
                            child: Icon(
                              Icons.arrow_back_ios_new_rounded,
                              size: 15,
                              color: p.textPrimary,
                            ),
                          ),
                          const SizedBox(width: 10),
                          const PaperOneMark(size: 28),
                          const SizedBox(width: 8),
                          Text(
                            'PaperOne',
                            style: TextStyle(
                              fontSize: 15.5,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.3,
                              color: p.textPrimary,
                            ),
                          ),
                          const Spacer(),
                          SoftThemeToggle(
                            isDark: app.isDark,
                            onChanged: (dark) => app.toggleTheme(dark),
                            width: 52,
                            height: 28,
                          ),
                        ],
                      ),
                    ),

                    // Scrollable main content (full-width, no floating box)
                    Expanded(
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.fromLTRB(22, 16, 22, 18),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            // Full-width native segmented tab switcher
                            SoftSegmentedControl(
                              labels: const ['Sign in', 'Join'],
                              selectedIndex: _modeIndex,
                              onChanged: _switchMode,
                              height: 44,
                              fontSize: 13.5,
                            ),
                            const SizedBox(height: 30),

                            // Biometric / progress emblem
                            Center(
                              child: AnimatedBuilder(
                                animation: Listenable.merge([
                                  _orbitCtrl,
                                  _submitCtrl,
                                ]),
                                builder: (context, _) {
                                  final baseRot =
                                      _orbitCtrl.value * math.pi * 2;
                                  final stepOffset = _step * (math.pi * 0.55);
                                  return SoftEmblem(
                                    size: 112,
                                    progress: _emblemProgress,
                                    isSuccess: _isSuccess,
                                    isAnimating: _isLoading,
                                    rotation: _isLoading
                                        ? _submitCtrl.value * math.pi * 2.2
                                        : baseRot * 0.12 + stepOffset,
                                  );
                                },
                              ),
                            ),
                            const SizedBox(height: 26),

                            // Heading & Subtitle
                            AnimatedSwitcher(
                              duration: const Duration(milliseconds: 260),
                              transitionBuilder: (child, anim) =>
                                  FadeTransition(
                                    opacity: anim,
                                    child: SlideTransition(
                                      position: Tween<Offset>(
                                        begin: const Offset(0, 0.10),
                                        end: Offset.zero,
                                      ).animate(anim),
                                      child: child,
                                    ),
                                  ),
                              child: Column(
                                key: ValueKey('$title-$subtitle'),
                                children: [
                                  Text(
                                    title,
                                    textAlign: TextAlign.center,
                                    style: TextStyle(
                                      fontSize: 29,
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: -0.9,
                                      color: p.textPrimary,
                                    ),
                                  ),
                                  const SizedBox(height: 6),
                                  Text(
                                    subtitle,
                                    textAlign: TextAlign.center,
                                    style: TextStyle(
                                      fontSize: 13.5,
                                      height: 1.4,
                                      color: p.textSecondary,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 28),

                            // Full-width input field
                            IgnorePointer(
                              ignoring: _isSuccess || _isLoading,
                              child: AnimatedSwitcher(
                                duration: const Duration(milliseconds: 260),
                                transitionBuilder: (child, anim) =>
                                    FadeTransition(
                                      opacity: anim,
                                      child: SlideTransition(
                                        position:
                                            Tween<Offset>(
                                              begin: const Offset(0.06, 0),
                                              end: Offset.zero,
                                            ).animate(
                                              CurvedAnimation(
                                                parent: anim,
                                                curve: Curves.easeOutCubic,
                                              ),
                                            ),
                                        child: child,
                                      ),
                                    ),
                                child: _buildActiveInput(),
                              ),
                            ),

                            if (_errorText != null) ...[
                              const SizedBox(height: 8),
                              Padding(
                                padding: const EdgeInsets.only(left: 4),
                                child: Text(
                                  _errorText!,
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                    color: p.accent,
                                  ),
                                ),
                              ),
                            ],

                            const SizedBox(height: 18),
                            Row(
                              children: [
                                SoftStepDots(
                                  count: 3,
                                  activeIndex: _activeDotIndex,
                                  onTap: _goToStep,
                                ),
                                const Spacer(),
                                if (!_isSuccess && _step > 0)
                                  GestureDetector(
                                    onTap: () => _goToStep(_step - 1),
                                    child: Text(
                                      'Previous step',
                                      style: TextStyle(
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w700,
                                        color: p.textSecondary,
                                      ),
                                    ),
                                  )
                                else if (!_isSuccess)
                                  Text(
                                    'Step ${_step + 1} of ${_lastInputStep + 1}',
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                      color: p.textMuted,
                                    ),
                                  ),
                              ],
                            ),
                            const SizedBox(height: 20),

                            // Quick subtle target exam chip row (native mobile feel)
                            if (!_isSuccess)
                              Wrap(
                                spacing: 8,
                                runSpacing: 8,
                                alignment: WrapAlignment.center,
                                children: const [
                                  _ExamTag(label: 'JEE'),
                                  _ExamTag(label: 'NEET'),
                                  _ExamTag(label: 'SSC'),
                                  _ExamTag(label: 'UPSC'),
                                ],
                              ),
                          ],
                        ),
                      ),
                    ),

                    // Pinned bottom thumb-zone action bar
                    Padding(
                      padding: const EdgeInsets.fromLTRB(22, 10, 22, 14),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          GestureDetector(
                            onTap: _handleNext,
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 220),
                              width: double.infinity,
                              height: 54,
                              decoration: BoxDecoration(
                                color: _isSuccess ? p.success : p.accent,
                                borderRadius: BorderRadius.circular(99),
                                boxShadow: [
                                  BoxShadow(
                                    color: (_isSuccess ? p.success : p.accent)
                                        .withValues(alpha: 0.34),
                                    blurRadius: 18,
                                    offset: const Offset(0, 7),
                                  ),
                                ],
                              ),
                              child: Center(
                                child: _isLoading
                                    ? SizedBox(
                                        width: 22,
                                        height: 22,
                                        child: CircularProgressIndicator(
                                          strokeWidth: 2.5,
                                          color: p.onAccent,
                                        ),
                                      )
                                    : Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Text(
                                            _isSuccess
                                                ? 'Enter PaperOne →'
                                                : (_step < _lastInputStep
                                                      ? 'Continue'
                                                      : (_isJoin
                                                            ? 'Create Account'
                                                            : 'Sign In Securely')),
                                            style: TextStyle(
                                              color: p.onAccent,
                                              fontSize: 15.5,
                                              fontWeight: FontWeight.w800,
                                              letterSpacing: -0.2,
                                            ),
                                          ),
                                          if (!_isSuccess) ...[
                                            const SizedBox(width: 8),
                                            Icon(
                                              Icons.arrow_forward_rounded,
                                              size: 18,
                                              color: p.onAccent,
                                            ),
                                          ],
                                        ],
                                      ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 9),
                          Text(
                            'Protected by PaperOne Anti-Cheat Shield',
                            style: TextStyle(
                              fontSize: 11.5,
                              color: p.textMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ExamTag extends StatelessWidget {
  const _ExamTag({required this.label});
  final String label;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return SoftSurface(
      borderRadius: 99,
      elevation: 0.42,
      color: p.surfaceElevated,
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 6),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w700,
          color: p.textMuted,
          letterSpacing: 0.3,
        ),
      ),
    );
  }
}
