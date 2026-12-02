/* 동선 수출 AI — 시드 데이터 (전부 예시값, S-25 가정값 포함) */
const SEED = {
accounts: [
 { id:"ceo",    pw:"1234", name:"오지훈",  role:"ceo",    label:"대표 · 총괄" },
 { id:"lee",    pw:"1234", name:"오동선",  role:"staff",  label:"이사 · 영업" },
 { id:"expert", pw:"1234", name:"권OO",   role:"expert", label:"외부 전문가 · 식품 표시" },
 { id:"mentor", pw:"1234", name:"권한솔",  role:"mentor", label:"멘토 · 더블유포지션" }
],
expertHours: { total:14, used:5.5 },

dict: [
 { ko:"쌀", en:"Rice", allergen:null },
 { ko:"미강(쌀 부산물)", en:"Rice bran", allergen:null },
 { ko:"현미유", en:"Rice bran oil", allergen:null },
 { ko:"설탕", en:"Sugar", allergen:null },
 { ko:"소금", en:"Salt", allergen:null },
 { ko:"밀", en:"Wheat", allergen:"Wheat" },
 { ko:"새우", en:"Shrimp", allergen:"Shrimp (Crustacean Shellfish)" },
 { ko:"김", en:"Roasted laver (seaweed)", allergen:null },
 { ko:"고춧가루", en:"Red pepper powder", allergen:null },
 { ko:"꿀", en:"Honey", allergen:null },
 { ko:"버터", en:"Butter", allergen:"Milk" },
 { ko:"흑미", en:"Black rice", allergen:null },
 { ko:"현미", en:"Brown rice", allergen:null },
 { ko:"물엿", en:"Rice syrup", allergen:null },
 { ko:"참깨", en:"Sesame", allergen:"Sesame" },
 { ko:"땅콩", en:"Peanut", allergen:"Peanuts" },
 { ko:"옥수수전분", en:"Corn starch", allergen:null }
],
forbidden: ["healthy","cure","cures","treat","treats","helps digestion","diet","weight loss","immune","면역","치료","다이어트"],

regs: [
 { id:1,  ctr:"US", title:"표시 위치 — 21 CFR 101.1·101.2", body:"Principal display panel: the part of a label most likely to be shown to the consumer at retail…", src:"미국 eCFR", rev:"2025-11", use:"라벨 배치" },
 { id:2,  ctr:"US", title:"제품명 표기 — 21 CFR 101.3", body:"The principal display panel shall bear a statement of the identity of the commodity: the common or usual name of the food…", src:"미국 eCFR", rev:"2025-06", use:"라벨 Product Name" },
 { id:3,  ctr:"US", title:"성분표 — 21 CFR 101.4", body:"Ingredients shall be listed by common or usual name in descending order of predominance by weight…", src:"미국 eCFR", rev:"2025-06", use:"라벨 Ingredients" },
 { id:4,  ctr:"US", title:"제조·유통자 — 21 CFR 101.5", body:"The label shall specify the name and place of business of the manufacturer, packer, or distributor…", src:"미국 eCFR", rev:"2024-12", use:"라벨 Manufacturer" },
 { id:5,  ctr:"US", title:"영양성분 — 21 CFR 101.9 (2016 서식)", body:"Nutrition information shall be provided for all products intended for human consumption… Calories shall be highlighted.", src:"미국 eCFR", rev:"2026-01", use:"라벨 Nutrition Facts" },
 { id:6,  ctr:"US", title:"내용량 — 21 CFR 101.105", body:"The declaration of net quantity shall appear in both metric (g) and U.S. customary (oz) units on the principal display panel…", src:"미국 eCFR", rev:"2025-03", use:"라벨 Net Wt" },
 { id:7,  ctr:"US", title:"글자 크기·명료성 — 21 CFR 101.15", body:"Words, statements and other information required shall appear prominently and conspicuously…", src:"미국 eCFR", rev:"2024-09", use:"라벨 검토" },
 { id:8,  ctr:"US", title:"알레르겐 표시 — FALCPA + FASTER Act", body:"Major food allergens: milk, eggs, fish, crustacean shellfish, tree nuts, peanuts, wheat, soybeans, and sesame. Declare with a 'Contains' statement…", src:"미국 FDA", rev:"2025-07", use:"라벨 Allergens" },
 { id:9,  ctr:"US", title:"수입식품 사전신고·시설 등록", body:"Prior Notice must be submitted to FDA before food is imported… Food facility registration is required.", src:"미국 FDA", rev:"2025-10", use:"바이어 Q&A" },
 { id:10, ctr:"VN", title:"상품 라벨 — 시행령 43/2017/ND-CP", body:"수입 상품에는 베트남어 보조라벨을 부착해야 하며, 그 의무는 수입자에게 있다. 원라벨의 필수 정보는 유지되어야 한다…", src:"베트남 정부 관보", rev:"2025-12", use:"라벨 · 수입자 안내" },
 { id:11, ctr:"VN", title:"43호 개정 — 시행령 111/2021/ND-CP", body:"원산지 표기와 수입자 정보 표기 요건을 개정… 날짜는 일/월/년(dd/mm/yyyy) 순으로 표기한다.", src:"베트남 정부 관보", rev:"2025-12", use:"라벨 날짜" },
 { id:12, ctr:"VN", title:"영양표시 — 통달 29/2023/TT-BYT", body:"가공식품의 영양성분 표시를 단계적으로 의무화… 에너지, 단백질, 탄수화물, 지방, 나트륨.", src:"베트남 보건부", rev:"2025-08", use:"라벨 영양" },
 { id:13, ctr:"VN", title:"수입식품 신고 절차", body:"수입 식품은 공고된 절차에 따라 자가적합선언 또는 등록을 거쳐야 한다…", src:"베트남 보건부·산업무역부", rev:"2025-05", use:"바이어 Q&A" },
 { id:14, ctr:"KR", title:"글로벌 식품법령·기준규격 정보시스템", body:"수출국별 식품 법령·기준규격 정보를 제공하는 공식 창구.", src:"식품안전정보원", rev:"상시", use:"수집 창구" },
 { id:15, ctr:"KR", title:"국가별 수출 정보 (미국·베트남)", body:"국가별 시장·통관·표시 요건 요약 정보.", src:"KATI (aT)", rev:"상시", use:"시장·규제 요약" },
 { id:16, ctr:"US", title:"원산지 표기 — Product of Korea", body:"Imported articles shall be marked with the English name of the country of origin…", src:"미국 CBP", rev:"2024-06", use:"라벨 원산지" }
],

templates: ["제품소개(1장)","상세페이지(B2B)","바이어 제안서","이메일","Q&A","라벨 표기"],

products: [
 { id:1, name:"쌀 튀김누룽지 스낵 오리지널", en:"Rice Nurungji Snack Original", type:"과자", sku:"DS-001", hs:"1904.10", pack:"봉지 60g", perCarton:20, fob:1.20,
   ing:[{ko:"쌀",pct:60},{ko:"현미유",pct:20},{ko:"미강(쌀 부산물)",pct:12},{ko:"설탕",pct:5},{ko:"소금",pct:3}],
   allergens:[], weight:60, keep:"Keep in a cool, dry place", life:12,
   nf:{cal:280,rows:[["Total Fat 11g","14%"],["Sodium 190mg","8%"],["Total Carbohydrate 42g","15%"],["Protein 4g",""]]} },
 { id:2, name:"쌀 튀김누룽지 스낵 김맛", en:"Rice Nurungji Snack Seaweed", type:"과자", sku:"DS-002", hs:"1904.10", pack:"봉지 60g", perCarton:20, fob:1.25,
   ing:[{ko:"쌀",pct:58},{ko:"현미유",pct:18},{ko:"미강(쌀 부산물)",pct:12},{ko:"김",pct:7},{ko:"설탕",pct:3},{ko:"소금",pct:2}],
   allergens:[], weight:60, keep:"Keep in a cool, dry place", life:12,
   nf:{cal:275,rows:[["Total Fat 10g","13%"],["Sodium 240mg","10%"],["Total Carbohydrate 41g","15%"],["Protein 5g",""]]} },
 { id:3, name:"쌀 튀김누룽지 스낵 매콤맛", en:"Rice Nurungji Snack Spicy", type:"과자", sku:"DS-003", hs:"1904.10", pack:"봉지 60g", perCarton:20, fob:1.25,
   ing:[{ko:"쌀",pct:56},{ko:"현미유",pct:18},{ko:"미강(쌀 부산물)",pct:12},{ko:"고춧가루",pct:9},{ko:"설탕",pct:3},{ko:"소금",pct:2}],
   allergens:[], weight:60, keep:"Keep in a cool, dry place", life:12,
   nf:{cal:278,rows:[["Total Fat 10g","13%"],["Sodium 310mg","13%"],["Total Carbohydrate 42g","15%"],["Protein 4g",""]]} },
 { id:4, name:"쌀 튀김누룽지 스낵 꿀버터맛", en:"Rice Nurungji Snack Honey Butter", type:"과자", sku:"DS-004", hs:"1904.10", pack:"봉지 60g", perCarton:20, fob:1.35,
   ing:[{ko:"쌀",pct:54},{ko:"현미유",pct:16},{ko:"미강(쌀 부산물)",pct:10},{ko:"꿀",pct:10},{ko:"버터",pct:8},{ko:"소금",pct:2}],
   allergens:["버터"], weight:60, keep:"Keep in a cool, dry place", life:10,
   nf:{cal:315,rows:[["Total Fat 14g","18%"],["Sodium 200mg","9%"],["Total Carbohydrate 44g","16%"],["Protein 4g",""]]} },
 { id:5, name:"누룽지 칩", en:"Nurungji Chips", type:"과자", sku:"DS-005", hs:"1904.10", pack:"봉지 45g", perCarton:24, fob:0.95,
   ing:[{ko:"쌀",pct:70},{ko:"현미유",pct:20},{ko:"미강(쌀 부산물)",pct:8},{ko:"소금",pct:2}],
   allergens:[], weight:45, keep:"Keep in a cool, dry place", life:12,
   nf:{cal:210,rows:[["Total Fat 8g","10%"],["Sodium 150mg","7%"],["Total Carbohydrate 32g","12%"],["Protein 3g",""]]} },
 { id:6, name:"흑미 누룽지 칩", en:"Black Rice Nurungji Chips", type:"과자", sku:"DS-006", hs:"1904.10", pack:"봉지 45g", perCarton:24, fob:1.05,
   ing:[{ko:"쌀",pct:50},{ko:"흑미",pct:25},{ko:"현미유",pct:17},{ko:"미강(쌀 부산물)",pct:6},{ko:"소금",pct:2}],
   allergens:[], weight:45, keep:"Keep in a cool, dry place", life:12,
   nf:{cal:205,rows:[["Total Fat 7g","9%"],["Sodium 150mg","7%"],["Total Carbohydrate 33g","12%"],["Protein 4g",""]]} },
 { id:7, name:"현미 쌀과자", en:"Brown Rice Crackers", type:"과자", sku:"DS-007", hs:"1904.10", pack:"봉지 80g", perCarton:16, fob:1.40,
   ing:[{ko:"현미",pct:60},{ko:"쌀",pct:25},{ko:"현미유",pct:10},{ko:"설탕",pct:3},{ko:"소금",pct:2}],
   allergens:[], weight:80, keep:"Keep in a cool, dry place", life:12,
   nf:{cal:360,rows:[["Total Fat 12g","15%"],["Sodium 210mg","9%"],["Total Carbohydrate 58g","21%"],["Protein 6g",""]]} },
 { id:8, name:"쌀강정 참깨", en:"Sesame Rice Gangjeong", type:"전통과자", sku:"DS-008", hs:"1904.10", pack:"상자 100g", perCarton:12, fob:2.10,
   ing:[{ko:"쌀",pct:55},{ko:"물엿",pct:25},{ko:"참깨",pct:15},{ko:"설탕",pct:5}],
   allergens:["참깨"], weight:100, keep:"Keep in a cool, dry place", life:9,
   nf:{cal:430,rows:[["Total Fat 15g","19%"],["Sodium 60mg","3%"],["Total Carbohydrate 70g","25%"],["Protein 7g",""]]} },
 { id:9, name:"쌀강정 땅콩", en:"Peanut Rice Gangjeong", type:"전통과자", sku:"DS-009", hs:"1904.10", pack:"상자 100g", perCarton:12, fob:2.20,
   ing:[{ko:"쌀",pct:50},{ko:"물엿",pct:25},{ko:"땅콩",pct:20},{ko:"설탕",pct:5}],
   allergens:["땅콩"], weight:100, keep:"Keep in a cool, dry place", life:9,
   nf:{cal:450,rows:[["Total Fat 18g","23%"],["Sodium 55mg","2%"],["Total Carbohydrate 65g","24%"],["Protein 10g",""]]} },
 { id:10, name:"쌀꽃새우튀김", en:"Rice Flower Shrimp Fritter", type:"냉동 HMR", sku:"DS-010", hs:"1605.29", pack:"파우치 300g", perCarton:10, fob:4.50,
   ing:[{ko:"쌀",pct:45},{ko:"새우",pct:30},{ko:"밀",pct:15},{ko:"현미유",pct:7},{ko:"소금",pct:3}],
   allergens:["새우","밀"], weight:300, keep:"Keep frozen at -18°C or below", life:18,
   nf:{cal:320,rows:[["Total Fat 14g","18%"],["Sodium 310mg","13%"],["Total Carbohydrate 38g","14%"],["Protein 9g",""]]} },
 { id:11, name:"미니 누룽지 (급식·대용량)", en:"Mini Nurungji Bulk", type:"B2B 대용량", sku:"DS-011", hs:"1904.10", pack:"벌크 1kg", perCarton:10, fob:6.80,
   ing:[{ko:"쌀",pct:85},{ko:"현미유",pct:13},{ko:"소금",pct:2}],
   allergens:[], weight:1000, keep:"Keep in a cool, dry place", life:12,
   nf:{cal:380,rows:[["Total Fat 9g","12%"],["Sodium 160mg","7%"],["Total Carbohydrate 68g","25%"],["Protein 7g",""]]} },
 { id:12, name:"숭늉용 누룽지 블록", en:"Nurungji Blocks for Scorched Rice Tea", type:"B2B 대용량", sku:"DS-012", hs:"1904.10", pack:"벌크 500g", perCarton:16, fob:3.60,
   ing:[{ko:"쌀",pct:98},{ko:"소금",pct:2}],
   allergens:[], weight:500, keep:"Keep in a cool, dry place", life:15,
   nf:{cal:350,rows:[["Total Fat 2g","3%"],["Sodium 120mg","5%"],["Total Carbohydrate 76g","28%"],["Protein 7g",""]]} }
],

factory: { carton:"20개입 · 350×250×300mm · 1.4kg", container20:"1,850카톤", moq:"500카톤", lead:"발주 확정 후 3주", incoterm:"FOB Busan",
  note:"※ 가정값(S-25) — 공장 실측 확보 시 교체" },

inquiries: [
 { id:1, from:"H마트 구매팀", text:"최소 주문 수량과 납기를 알려 주세요.", type:"가격·MOQ", date:"2026-11-20" },
 { id:2, from:"베트남 신규 바이어", text:"HACCP 인증서와 성분서를 보내 주실 수 있나요?", type:"인증·서류", date:"2026-11-18" }
]
};

/* "AI" 라벨 초안 생성 — 규정 매핑 기반 시뮬레이션. 근거 없으면 공란(S-21 규칙) */
function aiLabelDraft(product, ctr){
 const dict = {}; SEED.dict.forEach(d=>dict[d.ko]=d);
 const ingEn = product.ing.map(i=>{
   const e = dict[i.ko] ? dict[i.ko].en : null;
   return e ? e + " " + i.pct + "%" : null;
 });
 const unknownIng = ingEn.some(x=>x===null);
 const algEn = product.allergens.map(a=> dict[a] && dict[a].allergen ? dict[a].allergen : null).filter(Boolean);
 const oz = (product.weight*0.03527).toFixed(1);
 const fields = [
  { k:"Product Name", v:product.en, tag:"근거", regs:[2], from:"spec-ai" },
  { k:"Ingredients", v: unknownIng ? "" : ingEn.join(", "), tag:"규격서 값", regs:[3], from:"spec",
    missing: unknownIng ? "사전에 없는 성분이 있어요 — 사전 등록 후 다시 생성" : null },
  { k:"Allergens", v: algEn.length? "Contains " + algEn.join(", ") : "해당 없음", tag:"규격서 값", regs:[8], from:"spec" },
  { k:"Net Wt", v: oz + " oz (" + product.weight + " g)", tag:"근거", regs:[6], from:"ai" },
  { k:"Origin", v:"Product of Korea", tag:"근거", regs: ctr==="US"?[16]:[11], from:"ai" },
  { k:"Best Before", v:"", tag:"확인 필요", regs:[], from:"none",
    missing: ctr==="US" ? "주(州)별 권장 방식이 달라 근거를 못 찾았어요 — 전문가 확인" : "일/월/년 순 표기 — 서식 확정 전 전문가 확인" }
 ];
 if(ctr==="VN"){ fields.push({ k:"보조라벨(베트남어)", v:"수입자 부착 — 당사는 영문 원라벨과 성분·알레르겐 정보만 제공", tag:"근거", regs:[10], from:"ai" }); }
 return fields;
}

/* "AI" 영문 상세페이지 생성 — 블록 6종(문안틀 ②), AI 작문은 2블록만 */
function aiDetailPage(product){
 const f=SEED.factory;
 const oz=(product.weight*0.03527).toFixed(1);
 return [
  { k:"Overview", tag:"AI 작문", from:"ai",
    v:"Upcycled rice snack from Jinan, Korea — crispy "+product.en.toLowerCase()+" made on a 90% automated HACCP-certified line." },
  { k:"Spec", tag:"규격서 값", from:"spec",
    v:product.en+" · Net Wt "+oz+" oz ("+product.weight+" g) · Shelf life "+product.life+" months · "+product.keep },
  { k:"Packing & Container", tag:"공장 값", from:"fact", note:f.note,
    v:(product.pack?product.pack+" · ":"")+"Carton "+(product.perCarton||20)+" ea · FOB USD "+(product.fob||"-")+"/unit · 20ft "+f.container20 },
  { k:"Certifications", tag:"고정", from:"fix",
    v:"HACCP certified · Snack manufacturing patent · 8-country export record incl. H Mart (USA)" },
  { k:"MOQ & Lead time", tag:"고정", from:"fix",
    v:"MOQ "+f.moq+" · "+f.lead+" · "+f.incoterm },
  { k:"Our Story", tag:"AI 작문", from:"ai",
    v:"We turn rice by-products into snacks people love — less waste, same authentic taste of Korean nurungji." }
 ];
}

/* "AI" 제품소개(1장) — 문안틀 ① */
function aiIntro(p){
 const oz=(p.weight*0.03527).toFixed(1);
 return "PRODUCT INTRODUCTION — "+p.en+"\n\n"
 +"Upcycled rice snack from Jinan, Korea, made on a 90% automated HACCP-certified line.\n\n"
 +"- Net Wt: "+oz+" oz ("+p.weight+" g) · Shelf life "+p.life+" months\n"
 +"- Ingredients: "+p.ing.length+" items, rice-based ("+p.ing[0].pct+"% "+p.ing[0].ko+")\n"
 +"- Packing: "+(p.pack||"-")+" · Carton "+(p.perCarton||20)+" ea\n"
 +"- Certifications: HACCP · Snack manufacturing patent\n"
 +"- Export record: 8 countries incl. H Mart (USA)\n\n"
 +"We turn rice by-products into snacks people love — less waste, same authentic taste of Korean nurungji.";
}
/* "AI" 바이어 제안서 — 문안틀 ③ */
function aiProposal(p,buyer){
 const who = buyer==="리테일"?"retail chains":buyer==="급식"?"food service and institutional catering":"distributors";
 return "PARTNERSHIP PROPOSAL — Dongsun Food Co., Ltd.\n\n"
 +"For: "+who+"\n\n"
 +"1. The problem your shelf has — imported rice snacks with long ingredient lists.\n"
 +"2. Our answer — "+p.en+": clean label, upcycled Korean rice, HACCP line producing 3 tons daily.\n"
 +"3. Proven — exported to 8 countries, currently supplying H Mart (USA).\n"
 +"4. Terms — MOQ "+SEED.factory.moq+", lead time "+SEED.factory.lead+", "+SEED.factory.incoterm+", FOB USD "+(p.fob||"-")+"/unit.\n\n"
 +"Samples and full specifications are ready. We reply within 24 hours.";
}
/* "AI" 이메일 — 문안틀 ④ (상황별) */
function aiEmail(situation,p){
 if(situation==="첫 인사") return "Subject: Introducing "+p.en+" — Korean upcycled rice snack\n\nDear buyer,\n\nWe are Dongsun Food from Jinan, Korea — a HACCP-certified maker of rice snacks exported to 8 countries including H Mart (USA).\n\nMay we send you a sample of "+p.en+"? Full specifications are attached.\n\nBest regards,\nDongsun Food Export Team";
 if(situation==="샘플 안내") return "Subject: Your "+p.en+" samples are on the way\n\nDear buyer,\n\nThank you for your interest. Your samples ("+(p.pack||"standard pack")+") will be dispatched within 5 business days with full specification sheets.\n\nWe look forward to your feedback.\n\nBest regards,\nDongsun Food Export Team";
 return "Subject: Following up — "+p.en+"\n\nDear buyer,\n\nJust following up on our previous message about "+p.en+". Samples and documents are ready whenever you are — we reply within 24 hours.\n\nBest regards,\nDongsun Food Export Team";
}
/* 실제 AI 호출용 공통 규칙 (S-21) */
const AI_SYSTEM = "You write export-business documents in English for Dongsun Food, a Korean rice-snack maker (HACCP certified, 8-country export record, supplies H Mart USA). Rules you must never break: (1) never claim health, medical or functional benefits; (2) never state whether customs clearance will succeed; (3) use ONLY the product facts and trade terms given to you — never invent numbers, certifications or claims; (4) keep a professional, warm B2B tone; (5) output plain text only, no markdown.";

/* 수출 절차 체크리스트 — 일반 절차 안내(통관 보장 아님, 관세사·전문가와 확정) */
const EXPORT_STEPS = {
 US: [
  { t:"FDA 식품시설 등록 (Food Facility Registration)", d:"제조·보관 시설을 FDA에 등록해요. 짝수 해 10~12월마다 갱신", who:"공장(대표)" },
  { t:"미국 대리인(U.S. Agent) 지정", d:"해외 시설은 미국 안에 연락받을 대리인이 있어야 해요", who:"공장(대표)" },
  { t:"수입자 FSVP 서류 제공", d:"미국 수입자가 해외공급자 검증(FSVP)을 해요 — 규격서·HACCP 서류를 이 도구에서 만들어 보내요", who:"우리+수입자" },
  { t:"라벨 적합 확인 (FALCPA 9대 알레르겐·영양성분 FDA 형식)", d:"이 도구의 라벨 만들기 → 전문가 검수로 처리해요", who:"이 도구" },
  { t:"사전 통지 (Prior Notice)", d:"선적 전에 FDA에 전자 통지 — 보통 포워더·관세사가 처리해요", who:"관세사·포워더" },
  { t:"선적 서류 준비 (CI·PL·원산지증명)", d:"상업송장·패킹리스트 — 패킹 숫자는 제품 규격서 값에서", who:"우리+포워더" },
  { t:"통관·검사 대응", d:"결과는 FDA·세관이 판단해요 — 이 도구는 통관 여부를 미리 말하지 않아요", who:"관세사" }
 ],
 VN: [
  { t:"자가공시 준비 (시행령 43/2017)", d:"베트남은 수입자가 식품안전 자가공시를 해요 — 성분·규격 서류를 우리가 제공", who:"수입자+우리" },
  { t:"시험성적서 준비", d:"수입자가 요구하는 성분·미생물 시험 항목 확인 후 공인기관 시험", who:"공장(대표)" },
  { t:"라벨 적합 확인 (43/2017 · 보조라벨 · dd/mm/yyyy)", d:"베트남어 보조라벨 포함 — 이 도구의 라벨 만들기로 처리해요", who:"이 도구" },
  { t:"한-베 FTA 원산지증명(C/O) 준비", d:"관세 혜택을 받으려면 원산지증명 — 상공회의소·세관 발급", who:"우리+관세사" },
  { t:"선적 서류 준비 (CI·PL)", d:"상업송장·패킹리스트 — 거래 조건은 공장 저장값에서", who:"우리+포워더" },
  { t:"검역·통관 대응", d:"수입자·관세사가 진행 — 결과를 미리 보장하지 않아요", who:"수입자·관세사" }
 ]
};

/* "AI" 답장 생성 — 유형 분류 + 금지표현 차단 */
function aiReply(text){
 const t = text.toLowerCase();
 let type="기타", reply="", regs=[], blocked=[];
 if(/통관|관세|customs|승인되나|가능한가/.test(t)){
   return { type:"통관·라벨", blockedAll:true,
     reply:"통관 가능 여부는 AI가 답하지 않아요. '전문가 확인 후 회신드릴게요' 안내가 대신 발송되고, 전문가에게 전달됐어요.", regs:[9,13], blocked:[] };
 }
 if(/moq|수량|납기|리드|lead|주문/.test(t)){ type="가격·MOQ";
   reply="Dear buyer, thank you for your inquiry. Our MOQ is "+SEED.factory.moq+" and standard lead time is "+SEED.factory.lead+", as our automated line produces 3 tons daily. Terms: "+SEED.factory.incoterm+"."; regs=[]; }
 else if(/인증|haccp|성분서|서류|certificate/.test(t)){ type="인증·서류";
   reply="Please find attached our HACCP certificate and product specification sheet. All documents are issued in English."; regs=[]; }
 else if(/샘플|sample/.test(t)){ type="샘플";
   reply="We would be glad to send samples. Please share your shipping address; samples are dispatched within 5 business days."; regs=[]; }
 else { reply="Thank you for reaching out. We will review your request and get back to you within 24 hours."; }
 // 금지표현 차단 시뮬레이션
 SEED.forbidden.forEach(w=>{ if(t.includes(w)) blocked.push(w); });
 return { type, reply, regs, blocked, blockedAll:false };
}
