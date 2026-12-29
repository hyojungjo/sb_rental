// 디지털존 프론트: Apple B2B 렌탈 안내
MK.screen({
  changes: [
    { t: '01', c: '01-1', text: "<strong>상단 영역 및 바로가기 버튼</strong><ul class=\"d-ul\"><li>진입 경로: GNB &gt; 기획전 / 이벤트에서 해당 기획전 상세 페이지 진입 (로그인 무관 열람 · 사업자 회원 전용 안내 문구 표기)</li><li>버튼 구성: [1:1 기업 렌탈 상담 신청] 배치 (별도 전체 라인업 페이지 제외)</li></ul>" },
    { t: '01', c: '01-2', text: "<strong>B2B 렌탈 주력 추천 모델 3종 (소비자가 표기)</strong><ul class=\"d-ul\"><li>노출 기준: 최종 엑셀(<code>표준</code> 시트) <strong>노란색 표시 주력 3종</strong>(<code>MHQK4KH/A</code> · <code>Z1U4</code> · <code>Z1ML</code>) 노출</li><li>가격 표기: 엑셀 단가표 기준 <strong>소비자가(VAT 포함)</strong>만 기재</li><li>[상담하기]: 선택한 모델·수량(1대)·MDM 옵션을 담아 상담 문의 페이지로 이동</li></ul>" },
    { t: '01', c: '01-3', text: "<strong>B2B 렌탈 대상 모델 라인업 (지정 8종 노출)</strong><ul class=\"d-ul\"><li>화면 구성: 상품 카드 그리드(4열 × 2행, 총 8개 대상 모델)로 최종 엑셀(<code>표준</code> 시트) <strong>파란색 표시 주요 8종</strong>(<code>Z1S7</code> · <code>MHQN4KH/A</code> · <code>Z1U5</code> · <code>Z1L0</code> · <code>Z1LQ</code> · <code>Z1MZ</code> · <code>MDYJ4KH/A</code> · <code>MDWK4KH/A</code>) 직접 노출</li><li>가격 표기 및 연결: 엑셀 단가표 기준 <strong>소비자가(VAT 포함)</strong>만 기재하며, [상담 신청] 클릭 시 해당 모델 정보를 담아 상담 문의 페이지로 이동</li></ul>" },
    { t: '01', c: '01-4', text: "<strong>견적상담 랜딩 버튼</strong><ul class=\"d-ul\"><li>동작: 대상 모델 목록 외 사양 문의 시 클릭하여 맞춤 사양(CTO) 기본값을 담아 상담 문의 페이지로 이동 (Apple 렌탈 문의 자동 선택)</li></ul>" }
  ],
  apply() {
    MK.mark(document.querySelector('.hero-banner'), 1, { pos: 'topleft' });
    MK.mark(document.getElementById('flagshipGridWrap') || document.getElementById('flagshipGrid'), 2, { pos: 'topleft' });
    MK.mark(document.getElementById('opt2TargetsWrap'), 3, { pos: 'topleft' });
    MK.mark(document.querySelector('.btn-bottom-cta'), 4, { pos: 'topleft' });
    window.goToInquiryWithRental = function(partNo, planKey, qty, mdmOpt) {
      const pKey = planKey || 'r36';
      const prod = (typeof PRODUCTS !== 'undefined' && partNo) ? PRODUCTS.find(p => p.partNo === partNo) : null;
      const mdmVal = (typeof mdmOpt === 'string' && mdmOpt) ? mdmOpt : 'MDM 포함 여부 상담 후 결정';
      MK.state.set('rental.prefill', {
        partNo: partNo || '',
        name: prod ? prod.name : '',
        unitPrice: prod ? prod[pKey] : 0,
        plan: pKey,
        qty: qty || 1,
        mdm: mdmVal
      });
      MK.go('R01-03');
    };
  }
});
