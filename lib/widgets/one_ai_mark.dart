import 'package:material_ui/material_ui.dart';
import '../theme/soft_theme.dart';
import 'neumorphic.dart';

class OneAiMark extends StatelessWidget {
  const OneAiMark({super.key, required this.size, this.raised = false});
  final double size;
  final bool raised;

  @override
  Widget build(BuildContext context) {
    final palette = SoftPalette.of(context);
    final image = ClipOval(
      child: Image.asset(
        'assets/brand/oneai.png',
        width: size,
        height: size,
        fit: BoxFit.cover,
        excludeFromSemantics: true,
        filterQuality: FilterQuality.medium,
      ),
    );
    final mark = DecoratedBox(
      position: DecorationPosition.foreground,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: Border.all(
          color: palette.isDark ? Colors.white30 : Colors.black12,
          width: 1,
        ),
      ),
      child: image,
    );
    if (!raised) return mark;
    return SoftSurface(
      width: size,
      height: size,
      isCircle: true,
      elevation: .8,
      padding: EdgeInsets.all(size * .075),
      child: mark,
    );
  }
}
