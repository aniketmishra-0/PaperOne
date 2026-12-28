import 'dart:async';
import 'dart:io';
import 'package:material_ui/material_ui.dart';
import 'package:razorpay_flutter/razorpay_flutter.dart';
import '../data/mock_data.dart';
import '../models/edtech_models.dart';
import '../services/batch_pdfs.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';

Future<void> openCheckout(BuildContext context, String batchId) async {
  final batch = MockData.batches.firstWhere((b) => b.id == batchId);
  final store = AppStateScope.of(context).pdfs;
  final manual = await showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _Checkout(batch: batch, store: store),
  );
  if (context.mounted && manual == true) await verifyBatch(context, batchId);
}

class _Checkout extends StatefulWidget {
  const _Checkout({required this.batch, required this.store});
  final BatchCourse batch;
  final BatchPdfs store;
  @override
  State<_Checkout> createState() => _CheckoutState();
}

class _CheckoutState extends State<_Checkout> {
  final password = TextEditingController();
  Razorpay? sdk;
  BatchPdfs get store => widget.store;
  BatchCourse get batch => widget.batch;
  bool busy = false, enabled = false, ready = false, testMode = false;
  String? message;
  String? order;
  String get id => batch.id;
  @override
  void initState() {
    super.initState();
    configure();
  }

  @override
  void dispose() {
    sdk?.clear();
    password.dispose();
    super.dispose();
  }

  Future<void> configure() async {
    final config = await store.api.getJson('/api/payments/config');
    if (!mounted) return;
    setState(() {
      ready = true;
      testMode = config?['mode'] == 'test';
      enabled =
          config?['enabled'] == true && (Platform.isIOS || Platform.isAndroid);
      if (enabled && !testMode && store.api.uri('/').scheme != 'https') {
        enabled = false;
        message = 'Use the secure PaperOne server to pay.';
      } else if (!enabled) {
        message = config == null
            ? 'Cannot reach PaperOne. Reopen checkout when online.'
            : 'Online payments are not available yet.';
      }
    });
  }

  void status(String text, {bool waiting = false}) {
    if (mounted) {
      setState(() {
        message = text;
        busy = waiting;
      });
    }
  }

  Future<bool> unlocked() async {
    await store.refresh();
    if (!mounted) return true;
    if (store.allowed(id)) {
      final messenger = ScaffoldMessenger.of(context);
      Navigator.of(context).pop();
      messenger.showSnackBar(
        SnackBar(
          content: Text('${batch.title} unlocked · Open Notes to save PDFs'),
        ),
      );
      return true;
    }
    return false;
  }

  Future<void> start({required bool restore}) async {
    if (busy || !enabled) return;
    if (!store.purchaseLogin && password.text.length < 10) {
      status('Use at least 10 characters for your purchase password.');
      return;
    }
    status('Checking your purchases…', waiting: true);
    try {
      if (!store.purchaseLogin) {
        await store.purchaseSignIn(password.text, create: !restore);
        password.clear();
      }
      if (!mounted || await unlocked()) return;
      final data = await store.payment(restore ? 'status' : 'order', {
        'batchId': id,
      });
      if (!mounted) return;
      if (restore || data['state'] != 'pending') {
        if (await unlocked()) return;
        status(switch (data['state']) {
          'existing' =>
            'A purchase exists. Contact your institute before paying again.',
          'processing' || 'pending' || 'paid' =>
            'Payment pending. Restore again shortly before retrying payment.',
          'refunded' => 'This purchase was refunded.',
          _ => 'No confirmed payment found for this batch.',
        });
        return;
      }
      if (data['amount'] != batch.price * 100 ||
          data['currency'] != 'INR' ||
          data['mode'] != (testMode ? 'test' : 'live')) {
        throw const FormatException(
          'Price or payment settings changed. Refresh the batch before paying.',
        );
      }
      order = data['orderId'];
      sdk?.clear();
      final checkout = Razorpay();
      sdk = checkout;
      checkout.on(
        Razorpay.EVENT_PAYMENT_SUCCESS,
        (PaymentSuccessResponse event) => confirm(event),
      );
      checkout.on(
        Razorpay.EVENT_PAYMENT_ERROR,
        (PaymentFailureResponse event) => confirm(null),
      );
      checkout.on(
        Razorpay.EVENT_EXTERNAL_WALLET,
        (ExternalWalletResponse event) => confirm(null),
      );
      status('Complete checkout securely in Razorpay.', waiting: true);
      checkout.open({
        'key': data['keyId'],
        'order_id': order,
        'amount': data['amount'],
        'currency': 'INR',
        'name': 'PaperOne',
        'description': batch.title,
        'prefill': {'email': store.email()},
        'theme': {'color': '#191919'},
      });
    } on FormatException catch (e) {
      status(e.message);
    } catch (_) {
      status('Could not start checkout. Check your connection.');
    }
  }

  Future<void> confirm(PaymentSuccessResponse? event) async {
    if (!mounted) return;
    status('Confirming payment with PaperOne…', waiting: true);
    try {
      if (event != null) {
        if (event.orderId != order) {
          throw const FormatException('Unexpected order.');
        }
        await store.payment('verify', {
          'orderId': order,
          'paymentId': event.paymentId,
          'signature': event.signature,
        });
      }
      for (var i = 0; i < (event == null ? 1 : 4); i++) {
        if (!mounted || await unlocked()) return;
        if (i == 0 || i == 2) await store.payment('status', {'batchId': id});
        if (event != null) {
          await Future<void>.delayed(const Duration(seconds: 2));
        }
      }
      if (!mounted || await unlocked()) return;
    } catch (_) {
      if (mounted && await unlocked()) return;
    }
    status(
      'Payment not confirmed. If debited, use Restore purchase before paying again.',
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final hi = AppStateScope.of(context).isHindi;
    return Container(
      decoration: BoxDecoration(
        color: p.background,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(30)),
      ),
      child: SafeArea(
        top: false,
        child: SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(
            22,
            18,
            22,
            16 + MediaQuery.viewInsetsOf(context).bottom,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      hi ? 'बैच खरीदें' : 'Batch checkout',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                  ),
                  IconButton(
                    tooltip: 'Close',
                    onPressed: () => Navigator.pop(context),
                    icon: const Icon(Icons.close_rounded),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              SoftSurface(
                borderRadius: 20,
                padding: const EdgeInsets.all(17),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      batch.title,
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 5),
                    Text(
                      batch.subjects.join(' · '),
                      style: TextStyle(color: p.textSecondary),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      '₹${batch.price}  ·  One-time payment',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    Text(
                      'Classes, practice and offline PDFs',
                      style: TextStyle(color: p.textSecondary, fontSize: 13),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              Text(
                store.email(),
                style: Theme.of(context).textTheme.titleSmall,
              ),
              if (testMode) const Text('TEST MODE · No real payment'),
              if (enabled && !store.purchaseLogin) ...[
                const SizedBox(height: 6),
                const Text(
                  'First purchase? Create a password here. Use it again to restore purchases on another device.',
                ),
                TextField(
                  controller: password,
                  obscureText: true,
                  autocorrect: false,
                  enableSuggestions: false,
                  enabled: !busy,
                  maxLength: 128,
                  decoration: const InputDecoration(
                    labelText: 'Purchase password',
                    hintText: '10 or more characters',
                  ),
                ),
              ],
              if (message != null)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  child: Text(message!),
                ),
              const SizedBox(height: 10),
              FilledButton.icon(
                onPressed: busy || !enabled
                    ? null
                    : () => start(restore: false),
                icon: const Icon(Icons.lock_outline_rounded, size: 18),
                label: Text(
                  !ready
                      ? 'Checking checkout…'
                      : hi
                      ? '₹${batch.price} का भुगतान करें'
                      : 'Pay ₹${batch.price} with Razorpay',
                ),
              ),
              TextButton(
                onPressed: busy || !enabled ? null : () => start(restore: true),
                child: Text(hi ? 'खरीद वापस पाएँ' : 'Restore purchase'),
              ),
              TextButton(
                onPressed: busy ? null : () => Navigator.pop(context, true),
                child: Text(
                  hi ? 'संस्थान का कोड है?' : 'Have an institute code?',
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

Future<void> verifyBatch(BuildContext context, String id) async {
  final app = AppStateScope.of(context);
  final hi = app.isHindi;
  String value = '';
  String? error;
  bool checking = false;
  await showDialog<void>(
    context: context,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, update) => AlertDialog(
        title: Text(hi ? 'खरीद की पुष्टि' : 'Verify purchase'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(app.userEmail, style: Theme.of(ctx).textTheme.titleSmall),
              const SizedBox(height: 8),
              Text(
                hi
                    ? 'इस ईमेल से खरीदने पर मिला निजी बैच कोड डालें।'
                    : 'Enter the private batch code provided by your institute after payment. Use your purchase email.',
              ),
              TextField(
                autofocus: true,
                autocorrect: false,
                enableSuggestions: false,
                obscureText: true,
                enabled: !checking,
                onChanged: (v) => value = v.trim(),
                decoration: InputDecoration(
                  labelText: hi ? 'बैच कोड' : 'Batch code',
                ),
              ),
              if (error != null) Text(error!),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: checking ? null : () => Navigator.pop(ctx),
            child: Text(hi ? 'रद्द करें' : 'Cancel'),
          ),
          FilledButton(
            onPressed: checking
                ? null
                : () async {
                    update(() {
                      checking = true;
                      error = null;
                    });
                    try {
                      await app.pdfs.activate(id, value);
                      if (ctx.mounted) Navigator.pop(ctx);
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text(
                              'Purchase verified · Batch PDFs unlocked',
                            ),
                          ),
                        );
                      }
                    } catch (e) {
                      if (ctx.mounted) {
                        update(() {
                          checking = false;
                          error = e is FormatException
                              ? e.message
                              : 'Could not verify access.';
                        });
                      }
                    }
                  },
            child: Text(
              checking
                  ? '…'
                  : hi
                  ? 'पुष्टि करें'
                  : 'Verify',
            ),
          ),
        ],
      ),
    ),
  );
}
