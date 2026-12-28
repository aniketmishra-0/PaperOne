import 'package:flutter/services.dart' show Clipboard, ClipboardData;
import 'package:material_ui/material_ui.dart';
import '../models/edtech_models.dart';
import '../services/api_service.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';

class AdminPurchaseScreen extends StatefulWidget {
  const AdminPurchaseScreen({
    super.key,
    required this.batch,
    required this.api,
    required this.pin,
  });
  final BatchCourse batch;
  final ApiService api;
  final String pin;
  @override
  State<AdminPurchaseScreen> createState() => _AdminPurchaseScreenState();
}

class _AdminPurchaseScreenState extends State<AdminPurchaseScreen> {
  final email = TextEditingController(), reference = TextEditingController();
  bool busy = false, confirmed = false;
  String? error;
  List purchases = [];
  String gateway = 'Checking Razorpay…';
  Map<String, String> get headers => {'x-admin-pin': widget.pin};
  static const url = '/api/materials/purchases';
  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    email.dispose();
    reference.dispose();
    super.dispose();
  }

  Future<void> load() async {
    setState(() {
      busy = true;
      error = null;
    });
    final config = await widget.api.getJson('/api/payments/config');
    gateway = config?['enabled'] == true
        ? 'Razorpay · ${config!['mode']} keys configured'
        : 'Razorpay · Setup required';
    final result = await widget.api.getJson(
      '$url?batchId=${widget.batch.id}',
      headers: headers,
    );
    if (!mounted) return;
    setState(() {
      busy = false;
      if (result?['purchases'] is List) {
        purchases = result!['purchases'];
      } else {
        error = 'Could not load purchases. Check your connection and PIN.';
      }
    });
  }

  Future<void> updatePurchase({Map? buyer, bool revoke = false}) async {
    final address = buyer?['email'] ?? email.text.trim();
    if (buyer != null) {
      final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: Text(revoke ? 'Revoke access?' : 'Replace code?'),
          content: Text(
            'The current code for $address will stop working. Offline access may last up to 24 hours.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: Text(revoke ? 'Revoke' : 'Replace'),
            ),
          ],
        ),
      );
      if (!mounted || ok != true) return;
    }
    setState(() {
      busy = true;
      error = null;
    });
    String? code;
    if (revoke) {
      final ok = await widget.api.deleteJson(
        '$url/${buyer!['id']}',
        headers: headers,
      );
      if (!ok) error = 'Could not revoke access.';
    } else {
      final response = await widget.api.postJson(
        buyer == null ? url : '$url/${buyer['id']}/replace',
        buyer == null
            ? {
                'email': address,
                'reference': reference.text.trim(),
                'batchId': widget.batch.id,
                'confirmed': confirmed,
              }
            : {},
        headers: headers,
      );
      code = response.data?['code'];
      if (code == null) error = response.error ?? 'Could not issue code.';
    }
    if (!mounted) return;
    if (error != null) {
      setState(() => busy = false);
      return;
    }
    if (code != null) {
      if (buyer == null) {
        email.clear();
        reference.clear();
        confirmed = false;
      }
      await showDialog<void>(
        context: context,
        barrierDismissible: false,
        builder: (ctx) => AlertDialog(
          title: const Text('Private batch code'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'Share only with $address. This code is displayed once. The student can reuse it after signing out.',
                ),
                const SizedBox(height: 14),
                SelectableText(code!),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () async {
                await Clipboard.setData(ClipboardData(text: code!));
                if (ctx.mounted) Navigator.pop(ctx);
              },
              child: const Text('Copy and close'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Done'),
            ),
          ],
        ),
      );
    }
    if (mounted) await load();
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return Scaffold(
      backgroundColor: p.background,
      appBar: AppBar(
        backgroundColor: p.background,
        title: const Text('Paid access'),
        actions: [
          IconButton(
            onPressed: busy ? null : load,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 660),
            child: ListView(
              padding: const EdgeInsets.all(18),
              children: [
                Text(
                  widget.batch.title,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 14),
                SoftSurface(
                  padding: const EdgeInsets.all(18),
                  borderRadius: 24,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(
                        gateway,
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'Online purchases unlock automatically. Only approve payments verified separately.',
                      ),
                      TextField(
                        enabled: !busy,
                        controller: email,
                        keyboardType: TextInputType.emailAddress,
                        decoration: const InputDecoration(
                          labelText: 'Buyer email',
                        ),
                      ),
                      TextField(
                        enabled: !busy,
                        controller: reference,
                        decoration: const InputDecoration(
                          labelText: 'Payment or order reference',
                        ),
                      ),
                      CheckboxListTile(
                        contentPadding: EdgeInsets.zero,
                        title: const Text('I verified this payment'),
                        value: confirmed,
                        onChanged: busy
                            ? null
                            : (v) => setState(() => confirmed = v == true),
                      ),
                      FilledButton(
                        onPressed: !confirmed || busy
                            ? null
                            : () => updatePurchase(),
                        child: const Text('Approve purchase'),
                      ),
                      if (error != null) Text(error!),
                    ],
                  ),
                ),
                const SizedBox(height: 20),
                Text(
                  'Approved students · ${purchases.length}',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                for (final buyer in purchases)
                  ListTile(
                    title: Text(buyer['email']),
                    subtitle: Text(
                      buyer['gateway'] == null
                          ? buyer['reference']
                          : "Razorpay · ${buyer['gateway']} · ${buyer['reference']}",
                    ),
                    trailing: PopupMenuButton<String>(
                      enabled: !busy,
                      onSelected: (v) =>
                          updatePurchase(buyer: buyer, revoke: v == 'revoke'),
                      itemBuilder: (_) => [
                        if (buyer['gateway'] == null)
                          const PopupMenuItem(
                            value: 'replace',
                            child: Text('Replace code'),
                          ),
                        const PopupMenuItem(
                          value: 'revoke',
                          child: Text('Revoke access'),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
