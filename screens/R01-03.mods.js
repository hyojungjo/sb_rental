// 디지털존 프론트: 통합 견적·상담 > 상담 문의 (기존 일반 상담 폼 수정 없음 · 기획전 조건 텍스트 자동 채움)
MK.screen({
  changes: [
    { t: '03', c: '03-1', text: "<strong>상담 문의 UI/DB 수정 없음 · 조건 텍스트 자동 채움</strong><ul class=\"d-ul\"><li>문의 유형 라디오 신설, 전용 렌탈 옵션 패널, 맞춤 추천 팝업 UI는 개발하지 않고 <strong>기존 일반 상담 문의 페이지 그대로</strong> 접수받음 (운영 담당자 확인 후 애플사업팀 수동 전달)</li><li>기획전에서 <code>[상담하기]</code> 클릭 시 URL 파라미터로 전달된 <strong>희망 모델명(모델코드) · 약정 조건(반납형 24/36개월) · 도입 수량 · MDM 옵션</strong>이 기존 <strong>제목 · 상담 문의 내용</strong> 입력창에 자동 입력됨</li></ul>" },
    { t: '03', c: '03-2', text: "<strong>기존 사용자 정보 및 공통 약관동의 영역 유지</strong><ul class=\"d-ul\"><li>사용자 정보(소속/회사명, 이름, 휴대폰번호, 이메일) 및 기존 약관동의 영역은 변경 없이 그대로 사용</li></ul>" }
  ],
  apply() {
    const pre = MK.state.get('rental.prefill', null);
    const PLAN_NAMES = { r36: '반납형 36개월', r24: '반납형 24개월' };

    const titleEl = document.getElementById('fTitle');
    const contentEl = document.getElementById('fContent');

    if (pre && pre.partNo === 'CUSTOM_CTO') {
      const pLabel = PLAN_NAMES[pre.plan] || '반납형 36개월';
      const qty = pre.qty || 1;
      titleEl.value = `[Apple B2B 렌탈] 맞춤 사양(CTO) / ${pLabel} / ${qty}대 렌탈 문의`.slice(0, 60);
      contentEl.value = [
        '[Apple B2B 렌탈 희망 조건]',
        '• 희망 모델: 맞춤 사양(CTO) 및 다량 도입 별도 견적 문의',
        `• 약정 조건: ${pLabel}`,
        `• 도입 수량: ${qty}대`,
        `• MDM 옵션: ${(pre && pre.mdm) || 'MDM 포함 여부 상담 후 결정'}`,
        '• 추가 요청사항: (희망 사양, 도입 시기 등 추가 문의사항을 작성해 주세요)'
      ].join('\n');
    } else if (pre && pre.partNo) {
      const mName = pre.name || pre.partNo;
      const shortName = mName.split(':')[0].trim();
      const pLabel = PLAN_NAMES[pre.plan] || '반납형 36개월';
      const qty = pre.qty || 1;
      const unitTxt = pre.unitPrice ? ` (대당 월 ${Number(pre.unitPrice).toLocaleString()}원 / ${qty}대 월 ${Number(pre.unitPrice * qty).toLocaleString()}원, VAT 별도·AppleCare+ 포함)` : '';
      titleEl.value = `[Apple B2B 렌탈] ${shortName} / ${pLabel} / ${qty}대 렌탈 문의`.slice(0, 60);
      contentEl.value = [
        '[Apple B2B 렌탈 희망 조건]',
        `• 희망 모델: ${mName} (${pre.partNo})`,
        `• 약정 조건: ${pLabel}${unitTxt}`,
        `• 도입 수량: ${qty}대`,
        `• MDM 옵션: ${(pre && pre.mdm) || 'MDM 포함 여부 상담 후 결정'}`,
        '• 추가 요청사항: (희망 도입 시기, 추가 요청사항 등을 작성해 주세요)'
      ].join('\n');
    } else {
      titleEl.value = '[Apple B2B 렌탈] Mac mini (MHQM4KH/A) / 반납형 36개월 / 1대 렌탈 문의';
      contentEl.value = [
        '[Apple B2B 렌탈 희망 조건]',
        '• 희망 모델: Mac mini: Apple M6 chip with 12-core CPU and 12-core GPU, 24GB, 512GB SSD (MHQM4KH/A)',
        '• 약정 조건: 반납형 36개월 (월 54,000원 기준, VAT 별도·AppleCare+ 포함)',
        '• 도입 수량: 1대',
        `• MDM 옵션: ${(pre && pre.mdm) || 'MDM 포함 여부 상담 후 결정'}`,
        '• 추가 요청사항: (희망 도입 시기, 추가 요청사항 등을 작성해 주세요)'
      ].join('\n');
    }

    updateCount('fTitle', 'cntTitle', 60);
    updateCount('fContent', 'cntContent', 1000);

    MK.mark(document.getElementById('existingConsultFormSec'), 1, { pos: 'topleft' });
    MK.mark(document.getElementById('termsAgreementSection'), 2, { pos: 'topleft' });
  }
});