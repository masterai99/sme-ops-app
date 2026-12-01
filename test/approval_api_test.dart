import 'package:flutter_test/flutter_test.dart';
import 'package:sme_ops_app/core/data/approval_api.dart';

/// 這些對應值全部抄自後端實際定義：
///   liff_list_pending_approvals  的 16 個桶名
///   liff_approve_request         接受的 p_type
///   hr_chain_approve             接受的 p_table
/// 任何一個對不上，使用者會看到「單據類型錯誤」卻不知道為什麼。
void main() {
  group('桶名對應', () {
    test('走主清單的種類，桶名不可為空', () {
      const fromBuckets = [
        ApprovalKind.leave,
        ApprovalKind.overtime,
        ApprovalKind.trip,
        ApprovalKind.correction,
        ApprovalKind.expense,
        ApprovalKind.expenseRequest,
        ApprovalKind.expenseSettle,
        ApprovalKind.offRequest,
        ApprovalKind.resignation,
        ApprovalKind.loa,
        ApprovalKind.transfer,
        ApprovalKind.headcount,
        ApprovalKind.formSubmission,
        ApprovalKind.shiftSwapPeer,
        ApprovalKind.shiftSwapManager,
      ];
      for (final k in fromBuckets) {
        expect(k.bucket, isNotEmpty, reason: '${k.name} 少了桶名');
      }
    });

    test('獨立 RPC 的三種，桶名必須留空當標記', () {
      // 調撥走 liff_list_transfer_approvals，任務確認走
      // liff_list_my_task_confirmations，都不在主清單的桶裡。
      // 若誤填桶名，fetchPending 會去主清單撈，結果永遠是空的。
      expect(ApprovalKind.goodsTransferApply.bucket, '');
      expect(ApprovalKind.goodsTransferReceipt.bucket, '');
      expect(ApprovalKind.taskConfirmation.bucket, '');
    });

    test('桶名與後端一致', () {
      expect(ApprovalKind.leave.bucket, 'leaves');
      expect(ApprovalKind.overtime.bucket, 'overtimes');
      expect(ApprovalKind.loa.bucket, 'leave_of_absence_requests');
      expect(ApprovalKind.transfer.bucket, 'personnel_transfer_requests');
      expect(ApprovalKind.shiftSwapPeer.bucket, 'shift_swaps_for_peer');
    });
  });

  group('p_type 對應', () {
    test('只能是 liff_approve_request 接受的七種', () {
      const accepted = {
        'leave', 'overtime', 'trip', 'correction',
        'expense', 'expense_request', 'expense_settle',
      };
      for (final k in ApprovalKind.values) {
        if (k.rpcType == null) continue;
        expect(accepted, contains(k.rpcType),
            reason: '${k.name} 的 p_type「${k.rpcType}」後端不接受，會回 INVALID_TYPE');
      }
    });

    test('叫貨沒有自己的 p_type —— 這是最容易踩的一個', () {
      // 畫面上叫貨與費用是兩種單，但後端沒有 order_request／order_settle，
      // 叫貨與費用同表靠 doc_type 區分，簽核一律送 expense_request／expense_settle。
      final types = ApprovalKind.values.map((k) => k.rpcType).toSet();
      expect(types, isNot(contains('order_request')));
      expect(types, isNot(contains('order_settle')));
    });
  });

  group('p_table 對應', () {
    test('HR 異動四種與 hr_chain_approve 一致', () {
      expect(ApprovalKind.resignation.hrTable, 'resignation');
      expect(ApprovalKind.loa.hrTable, 'loa');
      expect(ApprovalKind.transfer.hrTable, 'transfer');
      expect(ApprovalKind.headcount.hrTable, 'headcount');
    });

    test('其餘種類不可有 p_table', () {
      for (final k in ApprovalKind.values) {
        if ({ApprovalKind.resignation, ApprovalKind.loa,
             ApprovalKind.transfer, ApprovalKind.headcount}.contains(k)) {
          continue;
        }
        expect(k.hrTable, isNull, reason: '${k.name} 不該走 hr_chain_approve');
      }
    });
  });

  group('簽核結果判讀', () {
    test('ok:true 才算成功', () {
      expect(ApprovalApi.outcomeFrom({'ok': true}), isA<DecisionOk>());
    });

    test('ok:false 是失敗 —— 這些 RPC 不丟例外', () {
      // 只用 try/catch 判斷的話，「不是輪到你簽」會被當成簽核成功，
      // 畫面顯示已核准但資料庫完全沒動，這是最危險的一種誤判。
      final o = ApprovalApi.outcomeFrom({'ok': false, 'error': 'NOT_YOUR_TURN'});
      expect(o, isA<DecisionFailed>());
      expect((o as DecisionFailed).message, '目前不是輪到你簽');
      expect(o.code, 'NOT_YOUR_TURN');
    });

    test('錯誤碼翻成看得懂的話', () {
      for (final e in const {
        'NOT_FOUND_OR_ALREADY_PROCESSED': '單據不存在或已被審過',
        'NO_CHAIN_ATTACHED': '此申請沒掛簽核鏈，請通知管理員設定',
        'INVALID_TYPE': '單據類型錯誤',
      }.entries) {
        final o =
            ApprovalApi.outcomeFrom({'ok': false, 'error': e.key})
                as DecisionFailed;
        expect(o.message, e.value);
      }
    });

    test('沒見過的錯誤碼仍要給得出訊息', () {
      final o = ApprovalApi.outcomeFrom({'ok': false, 'error': 'WAT'})
          as DecisionFailed;
      expect(o.message, contains('WAT'));
    });

    test('回應不是物件也不能當成功', () {
      expect(ApprovalApi.outcomeFrom('boom'), isA<DecisionFailed>());
      expect(ApprovalApi.outcomeFrom(null), isA<DecisionFailed>());
    });
  });

  group('退回原因', () {
    test('退回未填原因時，不應送出就先擋下', () async {
      const api = ApprovalApi('U_test');
      const item = PendingItem(
        kind: ApprovalKind.leave,
        id: 1,
        title: '測試',
        raw: {},
      );
      final r = await api.decide(item, approve: false, reason: '   ');
      expect(r, isA<DecisionFailed>());
      expect((r as DecisionFailed).code, 'REASON_REQUIRED');
    });
  });
}
