import '../services/student_session.dart';
import '../widgets/paperone_mark.dart';
import 'package:flutter/services.dart' show MethodChannel;
import 'dart:io' show Platform;
import 'dart:math' as math;
import 'package:google_sign_in/google_sign_in.dart';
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
  final _phoneCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();

  Map<String, dynamic> _authConfig = const {
    'phonePassword': true,
    'phoneOtp': false,
    'google': false,
    'googleClientId': null,
    'googleIosClientId': null,
  };
  static String? _initializedGoogleClient;
  bool _showGoogle = false;
  bool get _canReset =>
      _authConfig['backupRecovery'] == true ||
      _authConfig['emailReset'] == true ||
      _authConfig['smsReset'] == true;
  bool _loadingGoogle = false;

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
    WidgetsBinding.instance.addPostFrameCallback((_) => _loadAuthConfig());
  }

  Future<void> _loadAuthConfig() async {
    if (!mounted) return;
    final server = AppStateScope.of(context).serverUrl;
    final cfg = await StudentSession.fetchAuthConfig(server);
    if (!mounted) return;
    var enabled =
        cfg['google'] == true &&
        Platform.isAndroid &&
        cfg['googleAndroid'] == true;
    if (Platform.isIOS &&
        cfg['google'] == true &&
        cfg['googleIosClientId'] is String) {
      final scheme = (cfg['googleIosClientId'] as String)
          .split('.')
          .reversed
          .join('.');
      try {
        enabled =
            await const MethodChannel(
              'paperone/auth',
            ).invokeMethod<bool>('hasCallback', scheme) ==
            true;
      } catch (_) {
        enabled = false;
      }
    }
    if (!mounted) return;
    setState(() {
      _authConfig = cfg;
      _showGoogle = enabled;
    });
  }

  @override
  void dispose() {
    _orbitCtrl.dispose();
    _submitCtrl.dispose();
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();

    super.dispose();
  }

  bool get _isJoin => _modeIndex == 1;
  int get _lastInputStep => _isJoin ? 3 : 1;
  int get _activeDotIndex {
    if (_isSuccess) return _isJoin ? 3 : 2;
    if (_isJoin) return _step.clamp(0, 3);
    return _step.clamp(0, 1);
  }

  double get _emblemProgress {
    if (_isSuccess) return 1.0;
    if (_isLoading) return 0.65 + (_submitCtrl.value * 0.35);
    return _isJoin ? (_step + 1) / 5.0 : (_step + 1) / 3.0;
  }

  static bool _isValidEmail(String s) =>
      RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(s);

  static bool _isValidPhone(String s) {
    final digits = s.trim().replaceAll(RegExp(r'[\s().-]'), '');
    if (digits.startsWith('+91')) {
      return RegExp(r'^\+91[6-9]\d{9}$').hasMatch(digits);
    }
    return RegExp(
      r'^(?:(?:0|91)?[6-9]\d{9}|\+[1-9]\d{6,14})$',
    ).hasMatch(digits);
  }

  Future<void> _signInWithGoogle() async {
    if (_isLoading || _loadingGoogle || _isSuccess) return;
    final app = AppStateScope.of(context);
    final webClientId = _authConfig['googleClientId']?.toString();
    if (!_showGoogle || webClientId == null || webClientId.isEmpty) return;
    final iosClientId = _authConfig['googleIosClientId']?.toString() ?? '';
    setState(() {
      _loadingGoogle = true;
      _errorText = null;
    });
    try {
      if (_initializedGoogleClient != webClientId) {
        await GoogleSignIn.instance.initialize(
          clientId: Platform.isIOS ? iosClientId : null,
          serverClientId: webClientId,
        );
        _initializedGoogleClient = webClientId;
      }
      final account = await GoogleSignIn.instance.authenticate();
      final idToken = account.authentication.idToken;
      if (idToken == null || idToken.isEmpty) {
        throw const FormatException('Google did not return an ID token.');
      }
      final session = await StudentSession.authenticateWithGoogle(
        app.serverUrl,
        idToken: idToken,
        exam: app.selectedExamId,
      );
      if (!mounted) return;
      setState(() => _authenticated = session);
    } on FormatException catch (e) {
      if (mounted) setState(() => _errorText = e.message);
    } catch (e) {
      final msg = e.toString();
      if (mounted && !msg.toLowerCase().contains('cancel')) {
        setState(
          () => _errorText = 'Google Sign-In could not complete. Please retry.',
        );
      }
    } finally {
      if (mounted) setState(() => _loadingGoogle = false);
    }
  }

  Future<void> _openForgotPassword() async {
    if (_isLoading || _loadingGoogle || !_canReset) return;
    final app = AppStateScope.of(context);
    final p = SoftPalette.of(context);
    final email = _authConfig['emailReset'] == true;
    final sms = _authConfig['smsReset'] == true;
    final canSend = email || sms;
    final targetLabel = email && sms
        ? 'Phone or email'
        : email
        ? 'Email address'
        : 'Phone number';
    final input = _emailCtrl.text.trim();
    final idCtrl = TextEditingController(
      text: !canSend || (input.contains('@') ? email : sms) ? input : '',
    );
    final codeCtrl = TextEditingController();
    final newPwCtrl = TextEditingController();
    var step = canSend ? 1 : 3;
    var sending = false;
    String? msg;
    var isErr = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: p.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModal) {
          Future<void> submit() async {
            if (sending) return;
            setModal(() {
              sending = true;
              msg = null;
              isErr = false;
            });
            try {
              if (step == 1) {
                final text = await StudentSession.forgotPassword(
                  app.serverUrl,
                  idCtrl.text.trim(),
                );
                if (!ctx.mounted) return;
                setModal(() {
                  step = 2;
                  msg = text;
                  isErr = false;
                });
              } else {
                final text = await StudentSession.resetPassword(
                  app.serverUrl,
                  identifier: idCtrl.text.trim(),
                  code: codeCtrl.text.trim(),
                  newPassword: newPwCtrl.text,
                );
                if (ctx.mounted) Navigator.of(ctx).pop();
                if (mounted) {
                  setState(() {
                    _emailCtrl.text = idCtrl.text.trim();
                    _passwordCtrl.clear();
                    _errorText = text;
                    _step = 0;
                  });
                }
              }
            } on FormatException catch (e) {
              if (!ctx.mounted) return;
              setModal(() {
                msg = e.message;
                isErr = true;
              });
            } catch (_) {
              if (!ctx.mounted) return;
              setModal(() {
                msg = 'Unable to connect. Please retry.';
                isErr = true;
              });
            } finally {
              if (ctx.mounted) setModal(() => sending = false);
            }
          }

          return SingleChildScrollView(
            padding: EdgeInsets.fromLTRB(
              22,
              20,
              22,
              MediaQuery.of(ctx).viewInsets.bottom + 24,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Reset password',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: p.textPrimary,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  step == 3
                      ? 'Use the private code you saved from Profile. You can create a code while signed in with your password.'
                      : step == 1
                      ? 'Enter your registered ${targetLabel.toLowerCase()} to request a 6-digit code.'
                      : 'Enter the 6-digit code sent to ${idCtrl.text.trim()} and set a new password.',
                  style: TextStyle(fontSize: 13, color: p.textSecondary),
                ),
                const SizedBox(height: 16),
                if (step != 2)
                  SoftPillInput(
                    label: step == 3 ? 'Phone or email' : targetLabel,
                    icon: Icons.alternate_email_rounded,
                    controller: idCtrl,
                    hintText: step == 3
                        ? 'Phone number or email'
                        : email
                        ? 'you@example.com'
                        : '9876543210',
                  ),
                if (step == 3) const SizedBox(height: 12),
                if (step != 1) ...[
                  SoftPillInput(
                    label: step == 3 ? 'Backup code' : '6-digit code',
                    icon: Icons.pin_outlined,
                    controller: codeCtrl,
                    hintText: step == 3 ? 'Paste your saved code' : '123456',
                    keyboardType: step == 3
                        ? TextInputType.text
                        : TextInputType.number,
                  ),
                  const SizedBox(height: 12),
                  SoftPillInput(
                    label: 'New password',
                    icon: Icons.lock_outline_rounded,
                    controller: newPwCtrl,
                    hintText: '10–128 characters',
                    obscureText: true,
                  ),
                ],
                if (msg != null) ...[
                  const SizedBox(height: 10),
                  Text(
                    msg!,
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      color: isErr ? p.accent : p.success,
                    ),
                  ),
                ],
                const SizedBox(height: 18),
                ElevatedButton(
                  onPressed: sending ? null : submit,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: p.accent,
                    foregroundColor: p.onAccent,
                    minimumSize: const Size.fromHeight(50),
                    shape: const StadiumBorder(),
                  ),
                  child: Text(
                    sending
                        ? 'Please wait…'
                        : step == 1
                        ? 'Send reset code'
                        : 'Update password',
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                ),
                if (canSend &&
                    (step != 1 || _authConfig['backupRecovery'] == true))
                  TextButton(
                    onPressed: sending
                        ? null
                        : () => setModal(() {
                            step = step == 1 ? 3 : 1;
                            msg = null;
                            codeCtrl.clear();
                            newPwCtrl.clear();
                          }),
                    child: Text(
                      step == 1 ? 'Use a backup code' : 'Request a reset code',
                    ),
                  ),
              ],
            ),
          );
        },
      ),
    );
    idCtrl.dispose();
    codeCtrl.dispose();
    newPwCtrl.dispose();
  }

  void _switchMode(int index) {
    if (_isLoading || _loadingGoogle || _isSuccess || index == _modeIndex) {
      return;
    }
    _passwordCtrl.clear();
    _obscurePassword = true;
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
    if (_isLoading || _loadingGoogle || _isSuccess || target > _step) return;
    if (target <= _lastInputStep) {
      setState(() {
        _step = target;
        _errorText = null;
      });
    }
  }

  Future<void> _handleNext() async {
    final app = AppStateScope.of(context);
    if (_isLoading || _loadingGoogle) return;
    final identifier = _emailCtrl.text.trim();
    final phone = _phoneCtrl.text.trim();
    final password = _passwordCtrl.text;
    if (!_isSuccess) {
      if (_isJoin && _nameCtrl.text.trim().isEmpty) {
        setState(() {
          _step = 0;
          _errorText = 'Enter your full name';
        });
        return;
      }
      if (_isJoin && _step == 1 && phone.isNotEmpty && !_isValidPhone(phone)) {
        setState(() => _errorText = 'Enter a valid phone number (7–15 digits)');
        return;
      }
      if (_isJoin &&
          _step == 2 &&
          identifier.isNotEmpty &&
          !_isValidEmail(identifier)) {
        setState(() => _errorText = 'Enter a valid email address');
        return;
      }
      if (_isJoin && _step == 2 && identifier.isEmpty && phone.isEmpty) {
        setState(() => _errorText = 'Enter either your phone number or email');
        return;
      }
      if (!_isJoin &&
          !_isValidEmail(identifier) &&
          !_isValidPhone(identifier)) {
        setState(() {
          _step = 0;
          _errorText = 'Enter a valid phone number or email address';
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
    if (!_isSuccess && _step < _lastInputStep) {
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
        email: identifier,
        phone: _isJoin ? phone : null,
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
      return Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Icon(Icons.check_circle_outline_rounded),
          const SizedBox(width: 10),
          Flexible(
            child: Text(_authenticated!.name, overflow: TextOverflow.ellipsis),
          ),
        ],
      );
    }

    if (_isJoin && _step == 0) {
      return SoftPillInput(
        key: const ValueKey('join-name'),
        label: 'Full name',
        icon: Icons.person_outline_rounded,
        controller: _nameCtrl,
        hintText: 'Your full name',
        keyboardType: TextInputType.name,
        textInputAction: TextInputAction.next,
        onSubmitted: (_) => _handleNext(),
        onChanged: (_) => setState(() => _errorText = null),
      );
    }

    if (_isJoin && _step == 1) {
      return SoftPillInput(
        key: const ValueKey('join-phone'),
        label: 'Phone number',
        icon: Icons.phone_android_rounded,
        controller: _phoneCtrl,
        hintText: '9876543210 (optional if email used)',
        keyboardType: TextInputType.phone,
        textInputAction: TextInputAction.next,
        onSubmitted: (_) => _handleNext(),
        onChanged: (_) => setState(() => _errorText = null),
      );
    }

    final isIdentifierStep =
        (_isJoin && _step == 2) || (!_isJoin && _step == 0);
    if (isIdentifierStep) {
      return SoftPillInput(
        key: ValueKey('identifier-$_modeIndex'),
        label: _isJoin ? 'Email (optional if phone entered)' : 'Phone or email',
        icon: _isJoin
            ? Icons.mail_outline_rounded
            : Icons.person_outline_rounded,
        controller: _emailCtrl,
        hintText: _isJoin ? 'you@example.com' : '9876543210 or you@example.com',
        keyboardType: _isJoin ? TextInputType.emailAddress : TextInputType.text,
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
                                  count: _isJoin ? 4 : 3,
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
                                else if (!_isSuccess && !_isJoin && _canReset)
                                  GestureDetector(
                                    onTap: _openForgotPassword,
                                    child: Text(
                                      'Forgot password?',
                                      style: TextStyle(
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w700,
                                        color: p.textSecondary,
                                        decoration: TextDecoration.underline,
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
                            if (!_isSuccess && _showGoogle) ...[
                              const SizedBox(height: 18),
                              GestureDetector(
                                onTap: _signInWithGoogle,
                                child: Container(
                                  height: 48,
                                  decoration: BoxDecoration(
                                    color: p.surface,
                                    borderRadius: BorderRadius.circular(99),
                                    border: Border.all(
                                      color: p.textMuted.withValues(
                                        alpha: 0.28,
                                      ),
                                    ),
                                  ),
                                  child: Row(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      if (_loadingGoogle)
                                        SizedBox(
                                          width: 18,
                                          height: 18,
                                          child: CircularProgressIndicator(
                                            strokeWidth: 2,
                                            color: p.textPrimary,
                                          ),
                                        )
                                      else
                                        Icon(
                                          Icons.g_mobiledata_rounded,
                                          size: 26,
                                          color: p.textPrimary,
                                        ),
                                      const SizedBox(width: 6),
                                      Text(
                                        'Continue with Google',
                                        style: TextStyle(
                                          fontSize: 13.5,
                                          fontWeight: FontWeight.w700,
                                          color: p.textPrimary,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ],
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
