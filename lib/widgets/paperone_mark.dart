import 'package:material_ui/material_ui.dart';

/// The app mark appears alongside the PaperOne wordmark.
class PaperOneMark extends StatelessWidget {
  const PaperOneMark({super.key, required this.size});
  final double size;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(size * .27);
    return DecoratedBox(
      position: DecorationPosition.foreground,
      decoration: BoxDecoration(
        borderRadius: radius,
        border: Border.all(color: const Color(0x30FFFFFF), width: .7),
      ),
      child: ClipRRect(
        borderRadius: radius,
        child: Image.asset(
          'assets/brand/paperone.png',
          width: size,
          height: size,
          fit: BoxFit.cover,
          filterQuality: FilterQuality.medium,
          excludeFromSemantics: true,
        ),
      ),
    );
  }
}
