import 'package:material_ui/material_ui.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';

/// Opens the full 3-level PaperOne Pass sheet matching the Student Web (#pass).
void showPaperOnePassSheet(BuildContext context) {
  final app = AppStateScope.of(context);
  app.triggerHaptic('select');
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    constraints: const BoxConstraints(maxWidth: 640),
    backgroundColor: Colors.transparent,
    builder: (_) => _PaperOnePassSheet(app: app),
  );
}

class _PaperOnePassSheet extends StatefulWidget {
  const _PaperOnePassSheet({required this.app});
  final AppState app;

  @override
  State<_PaperOnePassSheet> createState() => _PaperOnePassSheetState();
}

class _PaperOnePassSheetState extends State<_PaperOnePassSheet> {
  final _couponCtrl = TextEditingController();
  bool _yearly = true;
  bool _discount = false;

  @override
  void dispose() {
    _couponCtrl.dispose();
    super.dispose();
  }

  String _formatInr(int amount) {
    if (amount >= 1000) {
      final str = amount.toString();
      return '₹${str.substring(0, str.length - 3)},${str.substring(str.length - 3)}';
    }
    return '₹$amount';
  }

  void _selectPlan(BuildContext context, String tier, String label) {
    final app = widget.app;
    final hi = app.isHindi;
    final messenger = ScaffoldMessenger.of(context);
    if (app.passTier == tier) {
      Navigator.pop(context);
      return;
    }
    if (tier == 'free') {
      app.setPassTier('free');
      Navigator.pop(context);
      messenger.showSnackBar(
        SnackBar(
          content: Text(hi ? 'Free प्लान चुना गया' : 'Switched to Free plan'),
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }
    app.activatePassPro(tier: tier);
    Navigator.pop(context);
    messenger.showSnackBar(
      SnackBar(
        content: Text(
          hi
              ? '$label प्रीव्यू सक्रिय किया गया!'
              : '$label activated (preview)!',
        ),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = widget.app;
    final hi = app.isHindi;
    final text = Theme.of(context).textTheme;

    int applyDiscount(int base) => _discount ? (base * 0.5).round() : base;

    final proPrice = applyDiscount(_yearly ? 999 : 199);
    final maxPrice = applyDiscount(_yearly ? 1999 : 399);

    return ListenableBuilder(
      listenable: app,
      builder: (context, _) {
        final current = app.passTier;
        return ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.sizeOf(context).height * 0.92,
          ),
          child: Material(
            color: p.background,
            clipBehavior: Clip.antiAlias,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(30)),
            child: SafeArea(
              top: false,
              child: Column(
                children: [
                  const SizedBox(height: 10),
                  Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                      color: p.divider,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(20, 12, 12, 10),
                    child: Row(
                      children: [
                        SoftRecessed(
                          width: 40,
                          height: 40,
                          isCircle: true,
                          depth: 0.6,
                          child: Icon(
                            Icons.workspace_premium_rounded,
                            size: 21,
                            color: p.accent,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                hi ? 'PAPERONE PASS · 3 स्तर' : 'PAPERONE PASS · 3 LEVELS',
                                style: text.labelSmall?.copyWith(
                                  letterSpacing: 1.0,
                                  fontWeight: FontWeight.w800,
                                  color: p.accent,
                                ),
                              ),
                              Text(
                                hi ? 'PaperOne Pass प्लान्स' : 'PaperOne Pass',
                                style: text.titleLarge,
                              ),
                            ],
                          ),
                        ),
                        IconButton(
                          tooltip: hi ? 'बंद करें' : 'Close',
                          onPressed: () => Navigator.pop(context),
                          icon: SoftSurface(
                            isCircle: true,
                            width: 36,
                            height: 36,
                            elevation: 0.5,
                            child: Icon(
                              Icons.close_rounded,
                              size: 18,
                              color: p.textPrimary,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Divider(height: 1, color: p.divider),
                  Expanded(
                    child: ListView(
                      padding: EdgeInsets.fromLTRB(
                        18,
                        16,
                        18,
                        20 + MediaQuery.viewInsetsOf(context).bottom,
                      ),
                      children: [
                        Text(
                          hi
                              ? 'मुफ़्त मॉक और OneAI से शुरू करें। ज़रूरत हो तब Pass Pro या OneAI Unlimited लें।'
                              : 'Start free with mocks and OneAI. Upgrade whenever you want full Pro test series and OneAI Unlimited.',
                          style: text.bodySmall?.copyWith(height: 1.45),
                        ),
                        const SizedBox(height: 14),
                        SoftSegmentedControl(
                          labels: hi
                              ? const ['मासिक', 'वार्षिक (-58%)']
                              : const ['Monthly', 'Yearly (-58%)'],
                          selectedIndex: _yearly ? 1 : 0,
                          onChanged: (i) {
                            app.triggerHaptic('select');
                            setState(() => _yearly = i == 1);
                          },
                        ),
                        const SizedBox(height: 12),
                        SoftPillInput(
                          label: hi ? 'कूपन कोड (SOFT50 आज़माएँ)' : 'Coupon Code (Try: SOFT50)',
                          icon: Icons.confirmation_number_outlined,
                          controller: _couponCtrl,
                          onChanged: (v) => setState(
                            () => _discount = v.trim().toUpperCase() == 'SOFT50',
                          ),
                        ),
                        if (_discount) ...[
                          const SizedBox(height: 8),
                          Text(
                            hi ? 'SOFT50 लागू · 50% की छूट!' : 'SOFT50 applied · 50% off!',
                            style: TextStyle(
                              color: p.success,
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                        const SizedBox(height: 18),
                        _PlanCard(
                          overline: hi ? 'स्तर 01 · मुफ़्त' : 'LEVEL 01 · FREE',
                          badge: hi ? 'शुरुआती' : 'STARTER',
                          title: 'Free',
                          price: '₹0',
                          period: '',
                          note: hi ? 'हमेशा मुफ़्त' : 'Forever free access',
                          features: hi
                              ? const [
                                  'चुनिंदा मुफ़्त मॉक टेस्ट',
                                  'रिवीज़न स्प्रिंट और नोट्स',
                                  'OneAI · 5 डाउट / दिन',
                                  'बेसिक स्कोर विश्लेषण',
                                ]
                              : const [
                                  'Selected free mock tests',
                                  'Revision sprints & notes',
                                  'OneAI · 5 doubts / day',
                                  'Basic score breakdown',
                                ],
                          isCurrent: current == 'free',
                          ctaLabel: current == 'free'
                              ? (hi ? 'वर्तमान प्लान ✓' : 'Current plan ✓')
                              : (hi ? 'Free चुनें' : 'Switch to Free'),
                          onTap: () => _selectPlan(context, 'free', 'Free'),
                        ),
                        const SizedBox(height: 14),
                        _PlanCard(
                          overline: hi ? 'स्तर 02 · PASS PRO' : 'LEVEL 02 · PASS PRO',
                          badge: hi ? 'लोकप्रिय' : 'POPULAR',
                          title: 'Pass Pro',
                          price: _formatInr(proPrice),
                          period: _yearly
                              ? (hi ? '/वर्ष' : '/year')
                              : (hi ? '/माह' : '/month'),
                          note: _yearly
                              ? (hi
                                  ? 'सिर्फ ${_formatInr((proPrice / 12).round())}/माह वार्षिक'
                                  : 'Just ${_formatInr((proPrice / 12).round())}/month billed yearly')
                              : (hi ? 'मासिक बिलिंग' : 'Billed monthly'),
                          features: hi
                              ? const [
                                  'सभी कोहोर्ट Pro टेस्ट',
                                  'पूरा PYQ और ड्रिल बैंक',
                                  'लाइव रैंक और पर्सेंटाइल',
                                  'OneAI · 50 डाउट / दिन',
                                ]
                              : const [
                                  'All cohort Pro mock tests',
                                  'Full PYQ & drill bank',
                                  'Live leaderboard & percentile',
                                  'OneAI · 50 doubts / day',
                                ],
                          featured: true,
                          isCurrent: current == 'pro',
                          ctaLabel: current == 'pro'
                              ? (hi ? 'Pass Pro सक्रिय ✓' : 'Pass Pro Active ✓')
                              : (hi ? 'Pass Pro लें →' : 'Get Pass Pro →'),
                          onTap: () => _selectPlan(context, 'pro', 'PaperOne Pass Pro'),
                        ),
                        const SizedBox(height: 14),
                        _PlanCard(
                          overline: hi ? 'स्तर 03 · MAX' : 'LEVEL 03 · MAX',
                          badge: 'ONEAI UNLIMITED',
                          title: 'Pro Max',
                          price: _formatInr(maxPrice),
                          period: _yearly
                              ? (hi ? '/वर्ष' : '/year')
                              : (hi ? '/माह' : '/month'),
                          note: _yearly
                              ? (hi
                                  ? 'सिर्फ ${_formatInr((maxPrice / 12).round())}/माह · सभी 7 परीक्षाएँ'
                                  : 'Just ${_formatInr((maxPrice / 12).round())}/month · all 7 exams')
                              : (hi
                                  ? 'मासिक बिलिंग · सभी 7 परीक्षाएँ'
                                  : 'Billed monthly · all 7 exams'),
                          features: hi
                              ? const [
                                  'OneAI अनलिमिटेड · कोई सीमा नहीं',
                                  'सभी 7 परीक्षाओं में Pass Pro',
                                  'फ़ोटो व स्टेप-बाय-स्टेप समाधान',
                                  'स्मार्ट मिस्टेक ड्रिल व सपोर्ट',
                                ]
                              : const [
                                  'OneAI Unlimited · no daily cap',
                                  'Everything in Pass Pro (all 7 exams)',
                                  'Photo & step-by-step AI solutions',
                                  'Smart mistake drills & support',
                                ],
                          dark: true,
                          isCurrent: current == 'max',
                          ctaLabel: current == 'max'
                              ? (hi ? 'Pro Max सक्रिय ✓' : 'Pro Max Active ✓')
                              : (hi ? 'Pro Max लें →' : 'Get Pro Max →'),
                          onTap: () => _selectPlan(context, 'max', 'PaperOne Pro Max'),
                        ),
                        const SizedBox(height: 14),
                        Text(
                          hi
                              ? 'नोट: अभी Pass अपग्रेड लोकल प्रीव्यू मोड में है ताकि आप सभी Pro टेस्ट आज़मा सकें। ऑनलाइन बिलिंग के लिए पेपरवन वेब/बैच चेकआउट से जुड़ें।'
                              : 'Note: Pass upgrades currently run in local preview mode so you can unlock and test Pro/Max access immediately. Use Batch checkout for live Razorpay payments.',
                          textAlign: TextAlign.center,
                          style: text.bodySmall?.copyWith(fontSize: 11, height: 1.4),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _PlanCard extends StatelessWidget {
  const _PlanCard({
    required this.overline,
    required this.badge,
    required this.title,
    required this.price,
    required this.period,
    required this.note,
    required this.features,
    required this.ctaLabel,
    required this.onTap,
    this.featured = false,
    this.dark = false,
    this.isCurrent = false,
  });

  final String overline, badge, title, price, period, note, ctaLabel;
  final List<String> features;
  final VoidCallback onTap;
  final bool featured, dark, isCurrent;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final bgColor = dark ? const Color(0xFF14161B) : null;
    final fgPrimary = dark ? Colors.white : p.textPrimary;
    final fgSecondary = dark ? const Color(0xFFB5BBC7) : p.textSecondary;
    final accent = dark ? const Color(0xFFF5B942) : p.accent;
    final ctaBg = isCurrent
        ? p.success
        : (dark ? Colors.white : (featured ? p.accent : p.recessed));
    final ctaFg = isCurrent
        ? Colors.white
        : (dark ? const Color(0xFF111317) : (featured ? p.onAccent : p.textPrimary));

    return SoftSurface(
      borderRadius: 26,
      elevation: featured || dark ? 0.92 : 0.62,
      color: bgColor,
      border: featured
          ? Border.all(color: p.accent.withValues(alpha: 0.72), width: 1.4)
          : (dark ? Border.all(color: const Color(0x33FFFFFF), width: 1) : null),
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  overline,
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.9,
                    color: fgSecondary,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3.5),
                decoration: BoxDecoration(
                  color: dark
                      ? const Color(0x28F5B942)
                      : (featured ? p.accent.withValues(alpha: 0.14) : p.recessed),
                  borderRadius: BorderRadius.circular(99),
                ),
                child: Text(
                  badge,
                  style: TextStyle(
                    fontSize: 9.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.4,
                    color: dark ? accent : (featured ? p.accent : p.textSecondary),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                price,
                style: TextStyle(
                  fontSize: 30,
                  height: 1.0,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.9,
                  color: fgPrimary,
                ),
              ),
              if (period.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(left: 4, bottom: 4),
                  child: Text(
                    period,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: fgSecondary,
                    ),
                  ),
                ),
              const Spacer(),
              Text(
                title,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: fgSecondary,
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(note, style: TextStyle(fontSize: 12, color: fgSecondary)),
          const SizedBox(height: 13),
          for (final item in features)
            Padding(
              padding: const EdgeInsets.only(bottom: 7),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.check_rounded, size: 16, color: accent),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      item,
                      style: TextStyle(
                        fontSize: 12.8,
                        height: 1.35,
                        color: fgPrimary,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          const SizedBox(height: 10),
          GestureDetector(
            onTap: onTap,
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(vertical: 13),
              decoration: BoxDecoration(
                color: ctaBg,
                borderRadius: BorderRadius.circular(99),
              ),
              child: Center(
                child: Text(
                  ctaLabel,
                  style: TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w800,
                    color: ctaFg,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
