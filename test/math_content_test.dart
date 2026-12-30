import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:softprep/widgets/math_content.dart';

void main() {
  testWidgets('MathText renders inline and display LaTeX without throwing', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: Column(
            children: [
              MathText(r'Solve $x^2 + 5x + 6 = 0$'),
              MathText(r'$$\sqrt{\frac{15}{2}}\,\mathrm{cm}^{2}$$'),
              MathText(r'Fallback $\brokencommand{1$'),
              MathText('Heron: √[s(s − a)(s − b)(s − c)]'),
              MathText('Angles: △ABC ≅ △DEF and ∠A = ∠D, ∠F, ∠B = ∠E'),
              MathText('Physics: W = q · ΔV, λ = 12.27 / √V Å, 3 μF, [ML²T⁻¹], 25°C, ℏ, ∮, ∂, ∝, ⊥, ∥'),
              MathText('Chemistry: H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O, O₂²⁻, Fe³⁺, SO₄²⁻, ⇌, ↑, ↓, log₁₀(10⁻³)'),
              MathText('Prose unchanged: JEE · Main · 2026 Class 8-12 step-by-step A + B'),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byType(MathText), findsNWidgets(8));
    expect(tester.takeException(), isNull);
  });

  testWidgets('MathContentBlocks renders text, math, diagram and table blocks', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: MathContentBlocks(
            blocks: const [
              {'type': 'text', 'value': 'In triangle ABC,'},
              {'type': 'math', 'latex': r'\angle ACD = 120^{\circ}', 'display': false},
              {'type': 'diagram', 'url': '/uploads/diag.png', 'alt': 'Triangle diagram'},
              {
                'type': 'table',
                'headers': ['Side', 'Length'],
                'rows': [
                  ['QR', '4 cm'],
                  ['PR', '5 cm'],
                ],
              },
            ],
            imageBuilder: (_, url, alt) => Text('IMG:$alt'),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('IMG:Triangle diagram'), findsOneWidget);
    expect(find.text('4 cm'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
