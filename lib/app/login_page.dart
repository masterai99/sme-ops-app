import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/auth/auth_provider.dart';
import '../core/auth/line_login.dart';
import '../core/data/api.dart';
import '../core/theme/app_theme.dart';

/// LINE 品牌色。唯一不走 [AppColors] 的顏色 —— 第三方登入按鈕用品牌色是慣例，
/// 使用者靠它一眼認出「這是 LINE 登入」。
const _lineGreen = Color(0xFF06C755);

/// 登入頁。
///
/// 走 LINE 原生登入取得 line_user_id，與現行 LIFF 使用**同一個** LINE Login
/// channel（見 [lineChannelId]），所以既有的員工綁定直接沿用，不必重綁。
class LoginPage extends ConsumerStatefulWidget {
  const LoginPage({super.key});

  @override
  ConsumerState<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends ConsumerState<LoginPage> {
  /// 不交給 setState —— 要在第一個 await 之前就擋掉連點
  bool _busy = false;
  String? _error;

  /// 給工程師看的原始錯誤，平常收起來
  String? _detail;

  Future<void> _lineSignIn() async {
    if (_busy) return;
    _busy = true;
    setState(() {
      _error = null;
      _detail = null;
    });

    try {
      final outcome = await const LineLogin().login();

      switch (outcome) {
        case LineLoginCancelled():
          return; // 使用者自己取消，不是錯誤，不跳紅字

        case LineLoginFailed(:final message, :final detail):
          if (mounted) {
            setState(() {
              _error = message;
              _detail = detail;
            });
          }

        case LineLoginOk(:final userId, :final displayName):
          await _bindToEmployee(userId, fallbackName: displayName);
      }
    } finally {
      _busy = false;
      if (mounted) setState(() {});
    }
  }

  /// LINE 認得這個人，不代表公司認得。要再向後端確認綁得到員工才算登入成功 ——
  /// 否則會存進一個查不到資料的身分，之後每一頁都空白卻說不出原因。
  Future<void> _bindToEmployee(String userId, {String? fallbackName}) async {
    try {
      final me = await Api(userId).me();
      if (me == null || me['id'] == null) {
        // LINE 那邊已經登入了但公司這邊沒這個人 → 把 LINE 也登出，
        // 否則下次再按會直接沿用同一個帳號，看起來像按了沒反應
        await const LineLogin().logout();
        if (!mounted) return;
        setState(() => _error = '這個 LINE 帳號尚未綁定員工資料。\n'
            '請先在 LINE 官方帳號完成綁定，或聯絡人資協助。');
        return;
      }
      await ref.read(authControllerProvider).signIn(
            lineUserId: userId,
            displayName: (me['name'] as String?) ?? fallbackName,
          );
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = '無法確認員工資料，請確認網路連線後再試';
        _detail = '$e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 32),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Icon(Icons.badge_outlined,
                    size: 56, color: AppColors.primary),
                const SizedBox(height: 20),
                const Text('SME Ops',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                        fontSize: 28,
                        fontWeight: FontWeight.bold,
                        color: AppColors.text)),
                const SizedBox(height: 6),
                const Text('員工行動工作站',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: AppColors.textSecondary)),
                const SizedBox(height: 40),
                SizedBox(
                  height: kTouchMin,
                  child: FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: _lineGreen,
                      foregroundColor: Colors.white,
                      disabledBackgroundColor: AppColors.borderStrong,
                    ),
                    onPressed: _busy ? null : _lineSignIn,
                    icon: _busy
                        ? const SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(
                                strokeWidth: 2, color: Colors.white))
                        : const Icon(Icons.chat_bubble_rounded, size: 22),
                    label: Text(_busy ? '登入中…' : '使用 LINE 登入',
                        style: const TextStyle(
                            fontSize: 18, fontWeight: FontWeight.w700)),
                  ),
                ),
                const SizedBox(height: 16),
                const Text(
                  '用你平常收公司通知的那個 LINE 帳號登入即可，不需要另外註冊。',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                      color: AppColors.textMuted, fontSize: 13, height: 1.5),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 24),
                  _ErrorBox(message: _error!, detail: _detail),
                ],
                // 模擬器通常沒裝 LINE，沒有這條就無法在開發機上驗證後端串接。
                // kDebugMode 在 release 會被編譯期移除，不會流到員工手上。
                if (kDebugMode) ...[
                  const SizedBox(height: 32),
                  const Divider(),
                  const SizedBox(height: 8),
                  _DebugManualSignIn(onSubmit: _bindToEmployee),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _ErrorBox extends StatefulWidget {
  const _ErrorBox({required this.message, this.detail});

  final String message;
  final String? detail;

  @override
  State<_ErrorBox> createState() => _ErrorBoxState();
}

class _ErrorBoxState extends State<_ErrorBox> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(Gap.md),
      decoration: BoxDecoration(
        color: AppColors.dangerSoft,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Icon(Icons.error_outline_rounded,
                color: AppColors.danger, size: 22),
            const SizedBox(width: Gap.sm),
            Expanded(
              child: Text(widget.message,
                  style: const TextStyle(
                      fontSize: 15, color: AppColors.text, height: 1.5)),
            ),
          ]),
          if (widget.detail != null) ...[
            const SizedBox(height: Gap.sm),
            GestureDetector(
              onTap: () => setState(() => _open = !_open),
              child: Text(_open ? '收合技術細節' : '顯示技術細節',
                  style: const TextStyle(
                      fontSize: 13,
                      color: AppColors.info,
                      decoration: TextDecoration.underline)),
            ),
            if (_open) ...[
              const SizedBox(height: Gap.xs),
              SelectableText(widget.detail!,
                  style: const TextStyle(
                      fontSize: 12, color: AppColors.textSecondary)),
            ],
          ],
        ],
      ),
    );
  }
}

/// 僅限 debug：手動輸入 LINE User ID。
///
/// 模擬器多半沒有 LINE App，沒有這條就沒辦法在開發機上驗證後端串接。
class _DebugManualSignIn extends StatefulWidget {
  const _DebugManualSignIn({required this.onSubmit});

  final Future<void> Function(String userId) onSubmit;

  @override
  State<_DebugManualSignIn> createState() => _DebugManualSignInState();
}

class _DebugManualSignInState extends State<_DebugManualSignIn> {
  final _ctrl = TextEditingController();

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  void _go() {
    final id = _ctrl.text.trim();
    if (id.isNotEmpty) widget.onSubmit(id);
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text('開發模式：手動輸入身分',
            style: TextStyle(fontSize: 12, color: AppColors.textMuted)),
        const SizedBox(height: Gap.sm),
        TextField(
          controller: _ctrl,
          autocorrect: false,
          enableSuggestions: false,
          decoration: const InputDecoration(
            labelText: 'LINE User ID',
            hintText: 'U 開頭 33 碼',
            prefixIcon: Icon(Icons.person_outline),
            isDense: true,
          ),
          onSubmitted: (_) => _go(),
        ),
        const SizedBox(height: Gap.sm),
        OutlinedButton(onPressed: _go, child: const Text('以此身分登入')),
      ],
    );
  }
}
