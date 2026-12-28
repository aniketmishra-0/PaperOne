import 'dart:convert';
import 'dart:math';
import 'package:crypto/crypto.dart';
import 'package:cryptography/cryptography.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// A portable, pseudonymous leaderboard identity. The private key stays on
/// the phone unless its owner explicitly exports a recovery code.
class RankingAccount {
  RankingAccount(String profile)
    : _key =
          'softprep.rank.${sha256.convert(utf8.encode(profile.trim().toLowerCase()))}';
  final String _key;
  static const _vault = FlutterSecureStorage();
  static final _ed = Ed25519();
  static final _pending = <String, Future<String>>{};
  Future<String> get code => _pending.putIfAbsent(
    _key,
    () => _read().whenComplete(() {
      _pending.remove(_key);
    }),
  );

  Future<String> _read() async {
    final current = await _vault.read(key: _key);
    if (current != null) return current;
    final random = Random.secure();
    final seed = List.generate(32, (_) => random.nextInt(256));
    final encoded = _encode(seed);
    await _vault.write(key: _key, value: encoded);
    return encoded;
  }

  String _encode(List<int> seed) =>
      'SP1-${base64Url.encode([...seed, ...sha256.convert(seed).bytes.take(4)])}';
  Future<bool> restore(String input) async {
    final value = input.trim();
    if (!value.startsWith('SP1-')) return false;
    try {
      final decoded = base64Url.decode(value.substring(4));
      if (decoded.length != 36 || _encode(decoded.sublist(0, 32)) != value) {
        return false;
      }
      await code;
      await _vault.write(key: _key, value: value);
      return true;
    } on FormatException {
      return false;
    }
  }

  Future<SimpleKeyPair> _pair() async => _ed.newKeyPairFromSeed(
    base64Url.decode((await code).substring(4)).sublist(0, 32),
  );
  Future<String> get label async => sha256
      .convert((await (await _pair()).extractPublicKey()).bytes)
      .toString()
      .substring(0, 10);
  Future<Map<String, dynamic>> signed(Map<String, dynamic> attempt) async {
    final pair = await _pair();
    final message = jsonEncode({
      'purpose': 'softprep-standings-v1',
      'issued': DateTime.now().millisecondsSinceEpoch,
      ...attempt,
    });
    final signature = await _ed.sign(utf8.encode(message), keyPair: pair);
    return {
      'participant': base64Encode((await pair.extractPublicKey()).bytes),
      'signature': base64Encode(signature.bytes),
      'message': message,
    };
  }
}
