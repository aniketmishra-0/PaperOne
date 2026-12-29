import 'package:softprep/services/student_session.dart';
import 'dart:convert';
import 'dart:io';
import 'package:flutter/services.dart' show MethodChannel;
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:softprep/screens/batch_checkout.dart';
import 'package:softprep/state/app_state.dart';
import 'package:softprep/theme/soft_theme.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets(
    'Buy a paid batch and refresh access after provider verification without a code',
    (tester) async {
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      const id = 'lakshya-jee';
      bool paid = false;
      final checks = <bool>[];
      const token = 'test-session';
      final url = 'http://127.0.0.1:${server.port}';
      server.listen((r) async {
        final authenticated =
            r.headers.value('authorization') == 'Bearer $token';
        final body = await utf8.decoder.bind(r).join();
        final result = r.response;
        final now = DateTime.now().millisecondsSinceEpoch;
        switch (r.uri.path) {
          case '/api/payments/config':
            result.write(jsonEncode({'enabled': true, 'mode': 'test'}));
          case '/api/payments/session':
            result.write(jsonEncode({'token': token}));
          case '/api/payments/order':
            checks.add(authenticated);
            checks.add(jsonDecode(body)['batchId'] == id);
            result.write(
              jsonEncode({
                'orderId': 'order_1',
                'mode': 'test',
                'currency': 'INR',
                'amount': 420000,
                'keyId': 'rzp_test_qatest',
                'state': 'pending',
              }),
            );
          case '/api/payments/verify':
            checks.add(authenticated);
            final data = jsonDecode(body);
            paid =
                data['orderId'] == 'order_1' &&
                data['paymentId'] == 'pay_1' &&
                data['signature'] == 'dummy';
            result.write(jsonEncode({'state': paid ? 'paid' : 'pending'}));
          case '/api/materials':
            final access = paid && authenticated;
            result.write(
              jsonEncode({
                'materials': [],
                'now': now,
                'offlineUntil': now + 86400000,
                'access': [if (access) id],
                'unlocks': {if (access) id: '12345678901234567890123456789012'},
              }),
            );
          default:
            result.statusCode = 404;
        }
        await result.close();
      });
      const channel = MethodChannel('razorpay_flutter');
      tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(channel, (
        call,
      ) async {
        if (call.method != 'open') return null;
        checks.add(call.arguments['amount'] == 420000);
        checks.add(call.arguments['order_id'] == 'order_1');
        checks.add(!paid);
        return {
          'type': 0,
          'data': {
            'razorpay_order_id': 'order_1',
            'razorpay_payment_id': 'pay_1',
            'razorpay_signature': 'dummy',
          },
        };
      });
      SharedPreferences.setMockInitialValues({
        'paperone.student.fixture': jsonEncode({
          'serverUrl': url,
          'userEmail': 'buyer@example.com',
        }),
      });
      final app = AppState(
        session: StudentSession(
          id: 'fixture',
          email: 'buyer@example.com',
          name: 'Test Student',
          server: url,
          token: 'fixture',
        ),
      );
      await tester.pumpWidget(
        AppStateScope(
          state: app,
          child: SoftPaletteScope(
            palette: SoftPalette.dark,
            child: MaterialApp(
              theme: buildSoftTheme(SoftPalette.dark),
              home: Scaffold(
                body: Builder(
                  builder: (context) => Center(
                    child: TextButton(
                      onPressed: () => openCheckout(context, id),
                      child: const Text('Checkout'),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await app.pdfs.refresh();
      expect(app.isEnrolled(id), false);
      await tester.tap(find.text('Checkout'));
      await tester.pumpAndSettle();
      await tester.pump(const Duration(milliseconds: 500));
      await tester.enterText(find.byType(TextField), 'qa-password-test');
      final pay = find.text('Pay ₹4200 with Razorpay');
      await tester.ensureVisible(pay);
      await tester.pumpAndSettle();
      await tester.tap(pay);
      for (var i = 0; i < 30 && !app.isEnrolled(id); i++) {
        await tester.pump(const Duration(milliseconds: 200));
      }
      await tester.pumpAndSettle();
      expect(checks, List.filled(6, true));
      expect(paid, true);
      expect(app.isEnrolled(id), true);
      expect(app.isEnrolled('arjuna-neet'), false);
      expect(find.text('Batch checkout'), findsNothing);
      await tester.pumpWidget(const SizedBox());
      app.dispose();
    },
  );
}
