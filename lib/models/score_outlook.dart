import 'dart:math';
import 'edtech_models.dart';

/// Same-paper forecast. Train only on results available at the selected date.
/// Rolling one-step errors avoid scoring a prediction against its own inputs.
class ScoreOutlook {
  const ScoreOutlook(
    this.count,
    this.expected,
    this.lower,
    this.upper,
    this.trend,
    this.error,
  );
  final int count;
  final double expected, lower, upper, trend;
  final double? error;

  static ScoreOutlook? forAttempt(
    Iterable<TestAttempt> history,
    TestAttempt current,
  ) {
    final comparable =
        history
            .where(
              (a) =>
                  a.testId == current.testId &&
                  a.accountId == current.accountId &&
                  a.mode == current.mode &&
                  a.negative == current.negative &&
                  a.timed == current.timed &&
                  a.sectionTimers == current.sectionTimers &&
                  a.totalMarks == current.totalMarks &&
                  !a.completedAt.isAfter(current.completedAt),
            )
            .toList()
          ..sort((a, b) => a.completedAt.compareTo(b.completedAt));
    if (comparable.length < 3 || current.totalMarks <= 0) return null;
    final scores = comparable.reversed
        .take(12)
        .map((a) => a.score)
        .toList()
        .reversed
        .toList();
    final maxScore = current.totalMarks;
    double predict(int end) {
      double level = scores.first;
      for (int i = 1; i < end; i++) {
        level = .45 * scores[i] + .55 * level;
      }
      final drift =
          (scores[end - 1] - scores[max(0, end - 4)]) / min(3, end - 1);
      return (level + .5 * drift).clamp(-maxScore, maxScore).toDouble();
    }

    final n = scores.length;
    final expected = predict(n);
    final errors = [for (int i = 3; i < n; i++) (predict(i) - scores[i]).abs()];
    final mae = errors.isEmpty
        ? null
        : errors.reduce((a, b) => a + b) / errors.length;
    final deviation = sqrt(
      scores.fold<double>(0, (sum, v) => sum + pow(v - expected, 2)) / (n - 1),
    );
    final spread = max(deviation, mae ?? 0);
    return ScoreOutlook(
      n,
      expected,
      max(-maxScore, expected - spread),
      min(maxScore, expected + spread),
      scores.last - scores[n - 3],
      mae,
    );
  }
}
